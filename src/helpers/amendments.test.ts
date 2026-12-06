import { describe, expect, it } from "vitest";
import { buildAmendmentTermsRequest, EMPTY_AMENDMENT_FORM } from "./amendments";
import { isFutureDate } from "./generic";

describe("buildAmendmentTermsRequest", () => {
  it("n'envoie que les champs renseignés", () => {
    const { request, errors } = buildAmendmentTermsRequest({
      ...EMPTY_AMENDMENT_FORM,
      expirationDate: "2028-03-31",
      value: "15000",
      autoRenew: "false",
    });

    expect(errors).toEqual({});
    expect(request).toEqual({
      expirationDate: "2028-03-31",
      value: 15000,
      autoRenew: false,
    });
  });

  it("exige au moins une modification ou un résumé", () => {
    expect(
      buildAmendmentTermsRequest(EMPTY_AMENDMENT_FORM).errors._form,
    ).toBeDefined();
    expect(
      buildAmendmentTermsRequest({
        ...EMPTY_AMENDMENT_FORM,
        summary: "Prolongation",
      }).errors,
    ).toEqual({});
  });

  it("refuse un montant négatif, un préavis décimal et une reconduction incohérente", () => {
    const { errors } = buildAmendmentTermsRequest({
      ...EMPTY_AMENDMENT_FORM,
      value: "-5",
      noticePeriodDays: "2.5",
      autoRenew: "false",
      renewalPeriodMonths: "12",
    });

    expect(errors.value).toBeDefined();
    expect(errors.noticePeriodDays).toBeDefined();
    expect(errors.renewalPeriodMonths).toBeDefined();
  });

  it("refuse une date de fin antérieure à la date d'effet", () => {
    const { errors } = buildAmendmentTermsRequest({
      ...EMPTY_AMENDMENT_FORM,
      effectiveDate: "2027-01-01",
      expirationDate: "2026-12-31",
    });

    expect(errors.expirationDate).toBeDefined();
  });
});

describe("isFutureDate", () => {
  const today = new Date(2026, 11, 6);

  it("distingue une date d'effet future d'une date passée ou du jour", () => {
    expect(isFutureDate("2026-12-07", today)).toBe(true);
    expect(isFutureDate("2026-12-06", today)).toBe(false);
    expect(isFutureDate("2026-01-01", today)).toBe(false);
    expect(isFutureDate(null, today)).toBe(false);
  });
});
