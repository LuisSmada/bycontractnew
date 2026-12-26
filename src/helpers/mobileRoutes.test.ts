import { describe, expect, it } from "vitest";
import { isMobileFriendlyPath } from "./mobileRoutes";

describe("isMobileFriendlyPath", () => {
  it("autorise la liste et le détail des échéances", () => {
    expect(isMobileFriendlyPath("/fr/deadlines")).toBe(true);
    expect(isMobileFriendlyPath("/fr/deadlines/abc-123")).toBe(true);
  });

  it("garde le reste de l'application pour les grands écrans", () => {
    expect(isMobileFriendlyPath("/fr/dashboard")).toBe(false);
    expect(isMobileFriendlyPath("/fr/contracts/contract/1")).toBe(false);
    expect(isMobileFriendlyPath("/fr/deadlines-archive")).toBe(false);
  });
});
