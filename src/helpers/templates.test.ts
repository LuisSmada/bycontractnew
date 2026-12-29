import { describe, expect, it } from "vitest";
import { EUserRole } from "../model/entities";
import {
  canModifyTemplate,
  canSeeTemplateDates,
  isGlobalTemplate,
} from "./templates";

describe("canModifyTemplate", () => {
  it("suit le champ editable calculé par le back", () => {
    expect(canModifyTemplate({ editable: true, scope: "GLOBAL" })).toBe(true);
    expect(canModifyTemplate({ editable: false, scope: "GLOBAL" })).toBe(false);
  });

  it("sans editable, réserve un modèle global au SUPER_ADMIN", () => {
    expect(canModifyTemplate({ scope: "GLOBAL" }, EUserRole.USER)).toBe(false);
    expect(canModifyTemplate({ scope: "GLOBAL" }, EUserRole.SUPER_ADMIN)).toBe(
      true,
    );
    expect(canModifyTemplate({ scope: "USER" }, EUserRole.USER)).toBe(true);
  });

  it("autorise un modèle pas encore enregistré", () => {
    expect(canModifyTemplate({})).toBe(true);
  });
});

describe("isGlobalTemplate", () => {
  it("reconnaît un modèle global", () => {
    expect(isGlobalTemplate({ scope: "GLOBAL" })).toBe(true);
    expect(isGlobalTemplate({ scope: "USER" })).toBe(false);
    expect(isGlobalTemplate({})).toBe(false);
  });
});

describe("canSeeTemplateDates", () => {
  it("cache les dates d'un modèle BYCONTRACT aux utilisateurs", () => {
    expect(canSeeTemplateDates({ scope: "GLOBAL" }, false)).toBe(false);
    expect(canSeeTemplateDates({ scope: "GLOBAL" }, true)).toBe(true);
  });

  it("garde les dates des modèles personnels et non enregistrés", () => {
    expect(canSeeTemplateDates({ scope: "USER" }, false)).toBe(true);
    expect(canSeeTemplateDates({}, false)).toBe(true);
  });
});
