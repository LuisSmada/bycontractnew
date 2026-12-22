import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { toast } from "sonner";
import { TOASTSTYLES } from "./toastsCSSUtils";
import { IApiErrorBody } from "../types/apiResponseType";

// Le back répond toujours {status, error, message, timestamp}
export const getApiErrorMessage = (e: unknown): string | undefined => {
  const data = (e as FetchBaseQueryError | undefined)?.data as
    Partial<IApiErrorBody> | undefined;
  const message = data?.message?.trim();
  return message ? message : undefined;
};

export const getApiErrorCode = (e: unknown): string | undefined => {
  const data = (e as FetchBaseQueryError | undefined)?.data as
    Partial<IApiErrorBody> | undefined;
  return data?.code;
};

// Trop de requêtes: Retry-After (secondes) est transmis par le client API
export const getRateLimitMessage = (e: unknown): string | null => {
  if ((e as FetchBaseQueryError | undefined)?.status !== 429) {
    return null;
  }
  const retryAfter = (e as { retryAfter?: number }).retryAfter;
  return retryAfter && retryAfter > 0
    ? `Trop de tentatives. Réessayez dans ${retryAfter} seconde(s).`
    : "Trop de tentatives. Réessayez dans quelques instants.";
};

const SUBSCRIPTION_MESSAGE =
  "Votre abonnement ne permet plus cette action. Abonnez-vous pour continuer à créer et modifier.";

// Écriture refusée parce que l'abonnement est inactif: 402, ou 403 portant le
// code SUBSCRIPTION_READ_ONLY (lettres, avenants, envoi en signature).
export const isSubscriptionRequiredError = (
  status: unknown,
  data: unknown,
): boolean => {
  if (status === 402) {
    return true;
  }
  if (status !== 403 || !data) {
    return false;
  }
  try {
    return JSON.stringify(data).includes("SUBSCRIPTION_READ_ONLY");
  } catch {
    return false;
  }
};

const resolveErrorMessage = (e: unknown): string => {
  const error = e as FetchBaseQueryError;
  const serverMessage = getApiErrorMessage(e);

  if (isSubscriptionRequiredError(error?.status, error?.data)) {
    return SUBSCRIPTION_MESSAGE;
  }

  switch (error?.status) {
    case 400:
    case 422:
      // Le serveur reste l'autorité: son message est affiché tel quel
      return (
        serverMessage ??
        "Des informations sont manquantes ou invalides. Veuillez vérifier les champs."
      );
    case 401:
      return "Votre session a expiré. Veuillez vous reconnecter.";
    case 402:
      return SUBSCRIPTION_MESSAGE;
    case 403:
      return "Vous n'avez pas les droits nécessaires pour cette action.";
    case 404:
      return "Élément introuvable. Il a peut-être été supprimé.";
    case 409:
      return serverMessage ?? "Cette action est impossible dans l'état actuel.";
    case 429:
      return getRateLimitMessage(e) ?? "Trop de tentatives.";
    case 502:
      return "Un service tiers est momentanément indisponible. Réessayez dans quelques instants.";
    default:
      return "Une erreur est survenue lors de la connexion au serveur.";
  }
};

export const responseErrorApi = (e: unknown) => {
  toast.error(resolveErrorMessage(e), {
    position: "top-right",
    style: TOASTSTYLES.ERROR,
  });
};
