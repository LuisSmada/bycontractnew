import { describe, expect, it } from "vitest";
import { validateContractTerms } from "./contractTerms";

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
