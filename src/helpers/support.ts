import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { getApiErrorMessage } from "../utils/responseErrorApi";

export const SUPPORT_EMAIL = "contact@inbycontract.com";

// Valeurs attendues par POST /support/messages
export const SUPPORT_CATEGORIES = [
  { value: "QUESTION", label: "Une question" },
  { value: "BUG", label: "Un problème technique" },
  { value: "BILLING", label: "Abonnement et facturation" },
  { value: "FEATURE", label: "Une suggestion" },
] as const;

export type TSupportCategory = (typeof SUPPORT_CATEGORIES)[number]["value"];

// Limite du back: 2 000 caractères. 1 500 ici, car au-delà certains clients mail
// tronquent ou refusent le lien mailto de repli.
export const MAX_SUPPORT_MESSAGE_LENGTH = 1500;

export interface ISupportMessageRequest {
  category: TSupportCategory;
  message: string;
  // Chemin seulement: le back retire de toute façon les paramètres et le fragment
  pagePath?: string;
}

export interface ISupportMessageResponse {
  id: string;
  receivedAt: string;
}

export type TSupportErrorKind =
  "invalid" | "login" | "rate_limited" | "unavailable";

const formatWait = (seconds: number): string => {
  if (seconds >= 120) {
    return `${Math.ceil(seconds / 60)} minutes`;
  }
  return `${seconds} seconde${seconds > 1 ? "s" : ""}`;
};

// Erreurs de POST /support/messages. "unavailable" (5xx, réseau): on propose le repli mailto.
export const resolveSupportError = (
  e: unknown,
): { kind: TSupportErrorKind; message: string } => {
  const status = (e as FetchBaseQueryError | undefined)?.status;

  if (status === 400) {
    return {
      kind: "invalid",
      message:
        getApiErrorMessage(e) ??
        "Votre message n'a pas pu être envoyé. Vérifiez son contenu.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      kind: "login",
      message: "Votre session a expiré. Veuillez vous reconnecter.",
    };
  }
  if (status === 429) {
    const retryAfter = (e as { retryAfter?: number }).retryAfter;
    return {
      kind: "rate_limited",
      message:
        retryAfter && retryAfter > 0
          ? `Vous avez envoyé trop de messages. Réessayez dans ${formatWait(retryAfter)}.`
          : "Vous avez envoyé trop de messages. Réessayez un peu plus tard.",
    };
  }
  return {
    kind: "unavailable",
    message:
      "L'envoi direct est momentanément indisponible. Vous pouvez envoyer votre message depuis votre messagerie.",
  };
};

interface ISupportMailInput {
  category: TSupportCategory;
  message: string;
  userName: string;
  userEmail: string;
  // Page où se trouvait l'utilisateur (chemin seulement, sans paramètres)
  pagePath: string;
}

// Seules des informations utiles au support et non sensibles sont jointes:
// jamais de contenu de contrat ni de nom de tiers.
export const buildSupportMailto = ({
  category,
  message,
  userName,
  userEmail,
  pagePath,
}: ISupportMailInput): string => {
  const label =
    SUPPORT_CATEGORIES.find((c) => c.value === category)?.label ?? "Contact";
  const subject = `[BYCONTRACT] ${label}`;
  const body = [
    message.trim().slice(0, MAX_SUPPORT_MESSAGE_LENGTH),
    "",
    "---",
    "Informations jointes pour faciliter le traitement :",
    `Compte : ${userName} (${userEmail})`,
    `Page : ${pagePath}`,
  ].join("\r\n");

  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
