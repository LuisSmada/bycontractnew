import { describe, expect, it } from "vitest";
import { buildLoginUrl, getSafeRedirectPath } from "./redirect";

describe("getSafeRedirectPath", () => {
  it("accepte un chemin interne de l'application", () => {
    expect(getSafeRedirectPath("/fr/deadlines/abc?action=letter")).toBe(
      "/fr/deadlines/abc?action=letter",
    );
  });

  it("refuse les liens externes et les chemins douteux", () => {
    expect(getSafeRedirectPath("https://evil.example")).toBeNull();
    expect(getSafeRedirectPath("//evil.example/fr/x")).toBeNull();
    expect(getSafeRedirectPath("/fr/\\evil.example")).toBeNull();
    expect(getSafeRedirectPath("/dashboard")).toBeNull();
    expect(getSafeRedirectPath(null)).toBeNull();
  });
});

describe("buildLoginUrl", () => {
  it("encode la page de retour, sinon renvoie la connexion simple", () => {
    expect(buildLoginUrl("/fr/deadlines/abc?action=done")).toBe(
      "/fr/login?next=%2Ffr%2Fdeadlines%2Fabc%3Faction%3Ddone",
    );
    expect(buildLoginUrl("https://evil.example")).toBe("/fr/login");
  });
});
