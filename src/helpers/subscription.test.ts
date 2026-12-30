import { describe, expect, it } from "vitest";
import { ESubscriptionStatus } from "../types/apiResponseType";
import { getSubscriptionLabel, isBillingComplete } from "./subscription";

describe("statuts renvoyés par le back", () => {
  it("reconnaît une résiliation programmée et un paiement à confirmer", () => {
    expect(
      getSubscriptionLabel("cancel_at_period_end" as ESubscriptionStatus).label,
    ).toBe("Résiliation programmée");
    expect(
      getSubscriptionLabel("incomplete" as ESubscriptionStatus).label,
    ).toBe("Paiement à confirmer");
  });
});

describe("isBillingComplete", () => {
  const billing = {
    name: "Acme",
    email: "a@acme.test",
    line1: "1 rue de la Paix",
    line2: null as unknown as string,
    city: "Paris",
    postalCode: "75002",
    country: "FR",
  };

  it("exige nom et adresse, le complément restant facultatif", () => {
    expect(isBillingComplete(billing)).toBe(true);
    expect(isBillingComplete({ ...billing, name: " " })).toBe(false);
    expect(isBillingComplete({ ...billing, line1: "" })).toBe(false);
    expect(isBillingComplete(undefined)).toBe(false);
  });
});

describe("getSubscriptionLabel", () => {
  it("n'affiche jamais « Expiré » pour une résiliation", () => {
    expect(
      getSubscriptionLabel(ESubscriptionStatus.CANCEL_AT_THE_END).label,
    ).toBe("Résiliation programmée");
    expect(getSubscriptionLabel(ESubscriptionStatus.CANCELED).label).toBe(
      "Résilié",
    );
  });
});
