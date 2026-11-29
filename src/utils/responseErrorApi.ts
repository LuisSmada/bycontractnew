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

const resolveErrorMessage = (e: unknown): string => {
  const error = e as FetchBaseQueryError;
  const serverMessage = getApiErrorMessage(e);

  switch (error?.status) {
    case 400:
    case 422:
      return serverMessage
        ? `Données invalides : ${serverMessage}`
        : "Des informations sont manquantes ou invalides. Veuillez vérifier les champs.";
    case 401:
      return "Votre session a expiré. Veuillez vous reconnecter.";
    case 402:
      return "Votre abonnement ne permet plus cette action. Abonnez-vous pour continuer à créer et modifier.";
    case 403:
      return "Vous n'avez pas les droits nécessaires pour cette action.";
    case 404:
      return "Élément introuvable. Il a peut-être été supprimé.";
    case 409:
      return serverMessage ?? "Cette action est impossible dans l'état actuel.";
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
