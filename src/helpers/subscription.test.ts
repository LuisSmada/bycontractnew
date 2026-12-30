import { describe, expect, it } from "vitest";
import { ESubscriptionStatus } from "../types/apiResponseType";
import {
  getEffectiveSubscriptionStatus,
  getSubscriptionLabel,
} from "./subscription";

const NOW = new Date("2026-12-30T10:00:00");

describe("getEffectiveSubscriptionStatus", () => {
  it("présente un abonnement résilié encore payé comme une résiliation programmée", () => {
    expect(
      getEffectiveSubscriptionStatus(
        {
          status: ESubscriptionStatus.CANCELED,
          currentPeriodEnd: "2027-01-15T00:00:00",
          readOnly: false,
        },
        NOW,
      ),
    ).toBe(ESubscriptionStatus.CANCEL_AT_THE_END);
  });

  it("garde le statut résilié une fois la période terminée ou en lecture seule", () => {
    expect(
      getEffectiveSubscriptionStatus(
        {
          status: ESubscriptionStatus.CANCELED,
          currentPeriodEnd: "2026-12-01T00:00:00",
        },
        NOW,
      ),
    ).toBe(ESubscriptionStatus.CANCELED);
    expect(
      getEffectiveSubscriptionStatus(
        {
          status: ESubscriptionStatus.CANCELED,
          currentPeriodEnd: "2027-01-15T00:00:00",
          readOnly: true,
        },
        NOW,
      ),
    ).toBe(ESubscriptionStatus.CANCELED);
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
