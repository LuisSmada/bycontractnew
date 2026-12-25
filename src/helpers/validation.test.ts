import { describe, expect, it } from "vitest";
import {
  newPasswordSchema,
  validatePhone,
  validatePostalCode,
  validateSiret,
} from "./validation";

describe("validateSiret", () => {
  it("accepte un SIRET valide", () => {
    expect(validateSiret("73282932000074")).toBeNull();
  });

  it("refuse un SIRET trop court ou à clé de contrôle fausse", () => {
    expect(validateSiret("7328293200")).toContain("14 chiffres");
    expect(validateSiret("73282932000075")).toContain("pas valide");
  });
});

describe("validatePhone", () => {
  it("accepte un champ vide et un numéro usuel", () => {
    expect(validatePhone("")).toBeNull();
    expect(validatePhone("+33 6 12 34 56 78")).toBeNull();
  });

  it("refuse les lettres et les numéros trop courts", () => {
    expect(validatePhone("06 abc")).not.toBeNull();
    expect(validatePhone("0612")).not.toBeNull();
  });
});

describe("validatePostalCode", () => {
  it("applique le format du pays", () => {
    expect(validatePostalCode("75002", "FR")).toBeNull();
    expect(validatePostalCode("7500", "FR")).not.toBeNull();
    expect(validatePostalCode("SW1A 1AA", "GB")).toBeNull();
    expect(validatePostalCode("1000", "BE")).toBeNull();
    expect(validatePostalCode("12345-6789", "US")).toBeNull();
    expect(validatePostalCode("K1A 0B1", "CA")).toBeNull();
    expect(validatePostalCode("75002", "CH")).not.toBeNull();
  });
});

describe("newPasswordSchema", () => {
  it("exige 8 caractères, une lettre et un chiffre", () => {
    expect(newPasswordSchema.safeParse("abcdefg1").success).toBe(true);
    expect(newPasswordSchema.safeParse("abc1").success).toBe(false);
    expect(newPasswordSchema.safeParse("abcdefghij").success).toBe(false);
    expect(newPasswordSchema.safeParse("12345678").success).toBe(false);
  });
});
