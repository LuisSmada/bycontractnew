import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { TCardOutcome } from "../model/entities";
import {
  getApiErrorCode,
  getApiErrorMessage,
} from "@/src/utils/responseErrorApi";

export const PAYMENT_FAILED_CODE = "PAYMENT_FAILED";
export const PAYMENT_METHOD_NOT_OWNED_CODE = "PAYMENT_METHOD_NOT_OWNED";

interface IPaymentMethodError {
  message: string;
  // true: le SetupIntent est inutilisable, il faut repartir d'un nouveau formulaire.
  // false: la carte est confirmée côté Stripe, on peut rappeler le PUT telle quelle.
  restart: boolean;
  // Session absente: il faut reconnecter l'utilisateur
  requiresLogin?: boolean;
}

// Erreurs de PUT /subscriptions/payment-method
export const resolvePaymentMethodError = (e: unknown): IPaymentMethodError => {
  const status = (e as FetchBaseQueryError | undefined)?.status;
  const serverMessage = getApiErrorMessage(e);

  if (status === 400 && getApiErrorCode(e) === PAYMENT_FAILED_CODE) {
    return {
      message:
        serverMessage ??
        "Le paiement a été refusé par la banque. Vérifiez votre carte ou essayez-en une autre.",
      restart: true,
    };
  }

  switch (status) {
    case 400:
      return {
        message:
          serverMessage ??
          "Cette carte n'a pas pu être enregistrée. Essayez-en une autre.",
        restart: true,
      };
    case 403:
      // Sans code: pas de cookie de session valide
      if (getApiErrorCode(e) === PAYMENT_METHOD_NOT_OWNED_CODE) {
        return {
          message:
            "Cette carte n'est pas rattachée à votre compte. Saisissez à nouveau votre carte.",
          restart: true,
        };
      }
      return {
        message: "Votre session a expiré. Veuillez vous reconnecter.",
        restart: false,
        requiresLogin: true,
      };
    case 409:
      return {
        message:
          serverMessage ??
          "Aucun profil de facturation n'est associé à ce compte. Saisissez à nouveau votre carte.",
        restart: true,
      };
    default:
      return {
        message:
          "Votre carte est validée mais le service de paiement est momentanément indisponible. Réessayez dans un instant.",
        restart: false,
      };
  }
};

// Suite à donner au formulaire de carte après une erreur du back
export const toCardOutcome = (e: unknown): TCardOutcome => {
  const { message, restart, requiresLogin } = resolvePaymentMethodError(e);
  if (requiresLogin) {
    return { kind: "login", message };
  }
  return restart ? { kind: "restart", message } : { kind: "error", message };
};
