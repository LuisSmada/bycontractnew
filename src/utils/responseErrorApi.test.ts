import { describe, expect, it } from "vitest";
import { isSubscriptionRequiredError } from "./responseErrorApi";

describe("isSubscriptionRequiredError", () => {
  it("reconnaît un 402 et un 403 portant SUBSCRIPTION_READ_ONLY", () => {
    expect(isSubscriptionRequiredError(402, null)).toBe(true);
    expect(
      isSubscriptionRequiredError(403, {
        status: 403,
        error: "SUBSCRIPTION_READ_ONLY",
        message: "Abonnement inactif",
      }),
    ).toBe(true);
  });

  it("ne confond pas avec un 403 ordinaire", () => {
    expect(isSubscriptionRequiredError(403, { message: "Accès refusé" })).toBe(
      false,
    );
    expect(isSubscriptionRequiredError(409, "SUBSCRIPTION_READ_ONLY")).toBe(
      false,
    );
  });
});
