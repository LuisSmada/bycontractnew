import {
  ESubscriptionStatus,
  IFacturationInformations,
} from "../types/apiResponseType";

interface ISubscriptionLabel {
  label: string;
  tone: "success" | "warning" | "danger";
}

// L'adresse de facturation est exigée par le back avant tout abonnement
export const isBillingComplete = (
  billing: IFacturationInformations | undefined,
): boolean =>
  !!billing &&
  [
    billing.name,
    billing.line1,
    billing.city,
    billing.postalCode,
    billing.country,
  ].every((value) => !!value?.trim());

export const SUBSCRIPTION_LABELS: Record<
  ESubscriptionStatus,
  ISubscriptionLabel
> = {
  [ESubscriptionStatus.ACTIVE]: { label: "Actif", tone: "success" },
  [ESubscriptionStatus.TRIALING]: { label: "Essai gratuit", tone: "warning" },
  [ESubscriptionStatus.CANCEL_AT_THE_END]: {
    label: "Résiliation programmée",
    tone: "warning",
  },
  [ESubscriptionStatus.INCOMPLETE]: {
    label: "Paiement à confirmer",
    tone: "warning",
  },
  [ESubscriptionStatus.CANCELED]: { label: "Résilié", tone: "danger" },
  [ESubscriptionStatus.PAST_DUE]: {
    label: "Paiement en échec",
    tone: "danger",
  },
  [ESubscriptionStatus.INACTIVE]: { label: "Sans abonnement", tone: "danger" },
};

// Statut inconnu (nouveau statut côté back): présenté comme sans abonnement
export const getSubscriptionLabel = (
  status: ESubscriptionStatus,
): ISubscriptionLabel =>
  SUBSCRIPTION_LABELS[status] ??
  SUBSCRIPTION_LABELS[ESubscriptionStatus.INACTIVE];
