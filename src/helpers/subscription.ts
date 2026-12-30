import { ESubscriptionStatus } from "../types/apiResponseType";

interface ISubscriptionSnapshot {
  status: ESubscriptionStatus;
  currentPeriodEnd?: string | null;
  readOnly?: boolean;
}

interface ISubscriptionLabel {
  label: string;
  tone: "success" | "warning" | "danger";
}

// Un abonnement résilié dont la période payée court encore donne toujours accès:
// on l'affiche comme une résiliation programmée, pas comme un accès expiré.
export const getEffectiveSubscriptionStatus = (
  subscription: ISubscriptionSnapshot,
  now: Date = new Date(),
): ESubscriptionStatus => {
  const periodEnd = subscription.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).getTime()
    : Number.NaN;
  if (
    subscription.status === ESubscriptionStatus.CANCELED &&
    subscription.readOnly !== true &&
    periodEnd > now.getTime()
  ) {
    return ESubscriptionStatus.CANCEL_AT_THE_END;
  }
  return subscription.status;
};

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
