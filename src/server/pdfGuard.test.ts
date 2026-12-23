import { describe, expect, it } from "vitest";
import {
  createConcurrencyGate,
  createRateLimiter,
  isAllowedPdfRequest,
  isCrossSiteRequest,
  isTiptapDocument,
  parseHostList,
  sanitizeFileNamePart,
  shouldDisableChromeSandbox,
} from "./pdfGuard";

describe("isAllowedPdfRequest", () => {
  const allowed = parseHostList(
    "https://api.example.com/api/v1",
    "*.amazonaws.com, cdn.example.com",
  );
  const check = (url: string) => isAllowedPdfRequest(url, allowed);

  it("autorise le contenu intégré et les images d'hôtes déclarés", () => {
    expect(check("about:blank")).toBe(true);
    expect(check("data:image/png;base64,AAAA")).toBe(true);
    expect(check("https://api.example.com/media/x")).toBe(true);
    expect(check("https://bucket.s3.eu-west-3.amazonaws.com/a")).toBe(true);
    expect(check("https://cdn.example.com/a.png")).toBe(true);
  });

  it("refuse le réseau interne, les fichiers locaux et les hôtes inconnus", () => {
    expect(check("http://169.254.169.254/latest/meta-data")).toBe(false);
    expect(check("http://localhost:8000/admin")).toBe(false);
    expect(check("file:///etc/passwd")).toBe(false);
    expect(check("https://evil.example.org/a.png")).toBe(false);
    expect(check("https://amazonaws.com.evil.org/a")).toBe(false);
    expect(check("blob:https://x/1")).toBe(false);
    expect(check("not a url")).toBe(false);
  });
});

describe("sanitizeFileNamePart", () => {
  it("ne laisse passer aucun caractère dangereux pour un en-tête", () => {
    expect(sanitizeFileNamePart('abc-123"\r\nSet-Cookie: x')).toBe(
      "abc-123Set-Cookiex",
    );
    expect(sanitizeFileNamePart("../../etc")).toBe("etc");
    expect(sanitizeFileNamePart("???")).toBe("document");
  });
});

describe("isCrossSiteRequest", () => {
  it("refuse un appel d'un autre site", () => {
    expect(
      isCrossSiteRequest(new Headers({ "sec-fetch-site": "cross-site" })),
    ).toBe(true);
    expect(
      isCrossSiteRequest(new Headers({ "sec-fetch-site": "same-origin" })),
    ).toBe(false);
  });

  it("à défaut, compare l'origine à l'hôte", () => {
    expect(
      isCrossSiteRequest(
        new Headers({
          origin: "https://app.example.com",
          host: "app.example.com",
        }),
      ),
    ).toBe(false);
    expect(
      isCrossSiteRequest(
        new Headers({ origin: "https://evil.org", host: "app.example.com" }),
      ),
    ).toBe(true);
    expect(isCrossSiteRequest(new Headers({ host: "app.example.com" }))).toBe(
      false,
    );
  });
});

describe("createRateLimiter", () => {
  it("bloque au-delà du plafond puis libère à la fin de la fenêtre", () => {
    let now = 0;
    const limiter = createRateLimiter(2, 60_000, () => now);

    expect(limiter.check("u1").allowed).toBe(true);
    expect(limiter.check("u1").allowed).toBe(true);
    const blocked = limiter.check("u1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(60);
    expect(limiter.check("u2").allowed).toBe(true);

    now = 61_000;
    expect(limiter.check("u1").allowed).toBe(true);
  });
});

describe("createConcurrencyGate", () => {
  it("limite les rendus simultanés", () => {
    const gate = createConcurrencyGate(1);
    expect(gate.tryEnter()).toBe(true);
    expect(gate.tryEnter()).toBe(false);
    gate.leave();
    expect(gate.tryEnter()).toBe(true);
  });
});

describe("isTiptapDocument et sandbox", () => {
  it("n'accepte qu'un document Tiptap", () => {
    expect(isTiptapDocument({ type: "doc", content: [] })).toBe(true);
    expect(isTiptapDocument({ type: "doc" })).toBe(true);
    expect(isTiptapDocument({ type: "paragraph" })).toBe(false);
    expect(isTiptapDocument({ type: "doc", content: "x" })).toBe(false);
    expect(isTiptapDocument(null)).toBe(false);
  });

  it("ne désactive le sandbox de Chrome que si c'est inévitable", () => {
    expect(shouldDisableChromeSandbox(1000, undefined)).toBe(false);
    expect(shouldDisableChromeSandbox(undefined, undefined)).toBe(false);
    expect(shouldDisableChromeSandbox(0, undefined)).toBe(true);
    expect(shouldDisableChromeSandbox(1000, "true")).toBe(true);
  });
});
