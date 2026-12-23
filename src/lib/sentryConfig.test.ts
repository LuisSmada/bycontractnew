import { describe, expect, it } from "vitest";
import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";
import {
  buildSentryOptions,
  normalizeApiPath,
  scrubBreadcrumb,
  scrubEvent,
} from "./sentryConfig";

describe("scrubEvent", () => {
  it("retire cookies, en-têtes, corps de requête et paramètres d'URL", () => {
    const event = {
      type: undefined,
      request: {
        url: "https://app.example.com/fr/deadlines/42?action=done&token=secret",
        cookies: { jwt: "abc" },
        headers: { Authorization: "Bearer x", Cookie: "jwt=abc" },
        data: { bodyJson: "texte du contrat" },
        query_string: "token=secret",
      },
      user: { id: "u1", email: "a@b.fr", ip_address: "1.2.3.4" },
    } as unknown as ErrorEvent;

    const result = scrubEvent(event);

    expect(result.request).toEqual({
      url: "https://app.example.com/fr/deadlines/42",
    });
    expect(result.user).toEqual({ id: "u1" });
  });

  it("n'invente pas d'utilisateur quand il n'y a pas d'identifiant", () => {
    const event = { type: undefined, user: { email: "a@b.fr" } } as ErrorEvent;
    expect(scrubEvent(event).user).toBeUndefined();
  });
});

describe("scrubBreadcrumb", () => {
  it("écarte la console et nettoie les URL des appels réseau", () => {
    expect(scrubBreadcrumb({ category: "console", message: "x" })).toBeNull();

    const result = scrubBreadcrumb({
      category: "fetch",
      data: {
        url: "https://api.example.com/contracts?name=Acme&x=1",
        status_code: 200,
      },
    } as Breadcrumb);
    expect(result?.data?.url).toBe("https://api.example.com/contracts");
    expect(result?.data?.status_code).toBe(200);
  });
});

describe("normalizeApiPath", () => {
  it("regroupe les routes en remplaçant les identifiants", () => {
    expect(
      normalizeApiPath(
        "/contracts/3f2a1b4c-1111-2222-3333-444455556666/terminate?x=1",
      ),
    ).toBe("/contracts/:id/terminate");
    expect(normalizeApiPath("/deadlines/12345/complete")).toBe(
      "/deadlines/:id/complete",
    );
    expect(normalizeApiPath("/auth/me")).toBe("/auth/me");
  });
});

describe("buildSentryOptions", () => {
  it("ne transmet pas de données personnelles et borne le taux de trace", () => {
    const options = buildSentryOptions({
      dsn: "https://k@o1.ingest.de.sentry.io/1",
      tracesSampleRate: "5",
    });
    expect(options.sendDefaultPii).toBe(false);
    expect(options.tracesSampleRate).toBe(0);
    expect(options.environment).toBe("production");
    expect(
      buildSentryOptions({ dsn: "d", tracesSampleRate: "0.1" })
        .tracesSampleRate,
    ).toBe(0.1);
  });
});
