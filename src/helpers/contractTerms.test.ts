import { describe, expect, it } from "vitest";
import {
  getMissingRequiredFields,
  getNoticeDeadlineBeforeEffective,
  hasStoredValue,
  validateContractTerms,
} from "./contractTerms";
import { getContractFieldRules } from "./contractTypes";
import { EContractType } from "../model/entities";

describe("getNoticeDeadlineBeforeEffective", () => {
  const terms = {
    effectiveDate: "2026-12-30",
    expirationDate: "2027-01-02",
  };

  it("donne la date limite quand elle précède la prise d'effet", () => {
    expect(
      getNoticeDeadlineBeforeEffective({ ...terms, noticePeriodDays: 30 }),
    ).toBe("2026-12-03");
  });

  it("n'avertit pas pour un préavis qui tient dans la durée du contrat", () => {
    expect(
      getNoticeDeadlineBeforeEffective({ ...terms, noticePeriodDays: 3 }),
    ).toBeNull();
    expect(getNoticeDeadlineBeforeEffective(terms)).toBeNull();
  });
});

describe("validateContractTerms", () => {
  it("accepte un contrat cohérent ou un brouillon sans dates ni montant", () => {
    expect(
      validateContractTerms({
        name: "Contrat",
        effectiveDate: "2026-01-01",
        expirationDate: "2027-01-01",
        value: "1500.50",
        noticePeriodDays: 90,
      }),
    ).toEqual({});
    expect(validateContractTerms({ name: "Brouillon" })).toEqual({});
  });

  it("exige un nom", () => {
    expect(validateContractTerms({ name: "  " }).name).toBeDefined();
    expect(validateContractTerms({}).name).toBeDefined();
  });

  it("refuse une échéance antérieure à la date d'effet, même avec une heure", () => {
    expect(
      validateContractTerms({
        name: "x",
        effectiveDate: "2026-06-01T00:00:00",
        expirationDate: "2026-05-31",
      }).expirationDate,
    ).toBeDefined();
    expect(
      validateContractTerms({
        name: "x",
        effectiveDate: "2026-06-01",
        expirationDate: "2026-06-01",
      }),
    ).toEqual({});
  });

  it("refuse un montant négatif ou non numérique", () => {
    expect(
      validateContractTerms({ name: "x", value: "-5" }).value,
    ).toBeDefined();
    expect(
      validateContractTerms({ name: "x", value: "abc" }).value,
    ).toBeDefined();
    expect(validateContractTerms({ name: "x", value: "0" })).toEqual({});
    expect(validateContractTerms({ name: "x", value: "12,5" })).toEqual({});
  });

  it("borne le préavis", () => {
    expect(
      validateContractTerms({ name: "x", noticePeriodDays: -1 })
        .noticePeriodDays,
    ).toBeDefined();
    expect(
      validateContractTerms({ name: "x", noticePeriodDays: 4000 })
        .noticePeriodDays,
    ).toBeDefined();
    expect(validateContractTerms({ name: "x", noticePeriodDays: 0 })).toEqual(
      {},
    );
  });
});

describe("règles selon le type de contrat", () => {
  const nda = getContractFieldRules(EContractType.NDA);
  const cdd = getContractFieldRules(EContractType.CDD);

  it("ne contrôle pas un champ masqué", () => {
    expect(
      validateContractTerms({ name: "x", noticePeriodDays: 99999 }, nda),
    ).toEqual({});
    expect(
      validateContractTerms({ name: "x", noticePeriodDays: 99999 })
        .noticePeriodDays,
    ).toBeDefined();
  });

  it("liste les champs obligatoires encore vides, avec leur libellé", () => {
    expect(getMissingRequiredFields({ expirationDate: null }, cdd)).toEqual([
      "Date de fin du CDD",
    ]);
    expect(
      getMissingRequiredFields({ expirationDate: "2027-01-01" }, cdd),
    ).toEqual([]);
    expect(getMissingRequiredFields({}, nda)).toEqual([]);
  });

  it("repère une valeur conservée, sans compter zéro ni « non »", () => {
    expect(hasStoredValue("noticePeriodDays", { noticePeriodDays: 30 })).toBe(
      true,
    );
    expect(hasStoredValue("noticePeriodDays", { noticePeriodDays: 0 })).toBe(
      false,
    );
    expect(hasStoredValue("value", { value: "0.00" })).toBe(false);
    expect(hasStoredValue("value", { value: "1200" })).toBe(true);
    expect(hasStoredValue("autoRenew", { autoRenew: false })).toBe(false);
    expect(
      hasStoredValue("expirationDate", { expirationDate: "2027-01-01" }),
    ).toBe(true);
  });
});
