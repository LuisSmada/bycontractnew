import { describe, expect, it } from "vitest";
import { canModifyTemplate, isGlobalTemplate } from "./templates";

describe("canModifyTemplate", () => {
  it("suit le champ editable calculé par le back", () => {
    expect(canModifyTemplate({ editable: true })).toBe(true);
    expect(canModifyTemplate({ editable: false })).toBe(false);
  });

  it("autorise un modèle pas encore enregistré", () => {
    expect(canModifyTemplate({})).toBe(true);
  });
});

describe("isGlobalTemplate", () => {
  it("reconnaît un modèle partagé", () => {
    expect(isGlobalTemplate({ shared: true })).toBe(true);
    expect(isGlobalTemplate({ shared: false })).toBe(false);
    expect(isGlobalTemplate({})).toBe(false);
  });
});
