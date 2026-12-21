export const SUPPORT_EMAIL = "contact@inbycontract.com";

export const SUPPORT_CATEGORIES = [
  { value: "question", label: "Une question" },
  { value: "bug", label: "Un problème technique" },
  { value: "billing", label: "Abonnement et facturation" },
  { value: "feature", label: "Une suggestion" },
] as const;

export type TSupportCategory = (typeof SUPPORT_CATEGORIES)[number]["value"];

// Au-delà, certains clients mail tronquent ou refusent le lien mailto
export const MAX_SUPPORT_MESSAGE_LENGTH = 1500;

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
