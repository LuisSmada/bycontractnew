import { describe, expect, it } from "vitest";
import { ESubscriptionStatus } from "../types/apiResponseType";
import {
  formatPlanPrice,
  formatSubscribedPrice,
  getSubscriptionLabel,
  isBillingComplete,
} from "./subscription";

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

describe("prix et périodicité", () => {
  const daily = {
    priceId: "price_d",
    name: "Test",
    amount: 1,
    currency: "EUR",
    interval: "day" as const,
    intervalCount: 1,
  };
  const monthly = {
    ...daily,
    priceId: "price_m",
    amount: 19.9,
    interval: "month" as const,
  };

  it("écrit la période en français", () => {
    expect(formatPlanPrice(daily)).toMatch(/HT \/ jour$/);
    expect(formatPlanPrice({ ...daily, intervalCount: 2 })).toMatch(
      /HT tous les 2 jours$/,
    );
    expect(formatPlanPrice(monthly)).toMatch(/HT \/ mois$/);
  });

  it("retrouve la période de l'offre souscrite, sans l'inventer", () => {
    expect(formatSubscribedPrice("1.0", "Test", [daily, monthly])).toMatch(
      /HT \/ jour$/,
    );
    expect(formatSubscribedPrice("5", "Test", [daily, monthly])).toMatch(/HT$/);
  });
});
