import { describe, expect, it } from "vitest";
import {
  getApiErrorMessage,
  isSubscriptionRequiredError,
} from "./responseErrorApi";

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

describe("getApiErrorMessage", () => {
  it("renvoie le message du serveur, prêt à afficher", () => {
    expect(
      getApiErrorMessage({
        status: 400,
        data: { message: "La date d'échéance doit suivre la date d'effet." },
      }),
    ).toBe("La date d'échéance doit suivre la date d'effet.");
    expect(getApiErrorMessage({ status: 400, data: { message: "  " } })).toBe(
      undefined,
    );
  });
});
