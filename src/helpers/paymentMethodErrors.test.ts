import { describe, expect, it } from "vitest";
import { resolvePaymentMethodError } from "./paymentMethodErrors";

describe("resolvePaymentMethodError", () => {
  it("affiche le message de la banque et repart d'un nouveau formulaire", () => {
    const result = resolvePaymentMethodError({
      status: 400,
      data: { code: "PAYMENT_FAILED", message: "Paiement refusé." },
    });
    expect(result).toEqual({ message: "Paiement refusé.", restart: true });
  });

  it("repart d'un nouveau formulaire pour une carte rejetée ou non rattachée", () => {
    expect(
      resolvePaymentMethodError({ status: 400, data: { message: "Invalide" } }),
    ).toEqual({ message: "Invalide", restart: true });
    expect(
      resolvePaymentMethodError({
        status: 403,
        data: { code: "PAYMENT_METHOD_NOT_OWNED" },
      }),
    ).toMatchObject({ restart: true });
    expect(resolvePaymentMethodError({ status: 409 }).restart).toBe(true);
  });

  it("reconnecte l'utilisateur sur un 403 sans code", () => {
    expect(resolvePaymentMethodError({ status: 403 })).toMatchObject({
      restart: false,
      requiresLogin: true,
    });
  });

  it("permet de rappeler le PUT quand Stripe est indisponible", () => {
    expect(resolvePaymentMethodError({ status: 502 }).restart).toBe(false);
  });
});
