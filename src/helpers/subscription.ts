import {
  ESubscriptionStatus,
  IFacturationInformations,
  ISubscriptionPlan,
} from "../types/apiResponseType";
import { formatMoney, getCurrencyInfo } from "./currency";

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

const INTERVALS: Record<
  ISubscriptionPlan["interval"],
  { one: string; many: string }
> = {
  day: { one: "jour", many: "tous les # jours" },
  week: { one: "semaine", many: "toutes les # semaines" },
  month: { one: "mois", many: "tous les # mois" },
  year: { one: "an", many: "tous les # ans" },
};

// « 19,90 € HT / mois », « 1,00 € HT tous les 2 jours »
export const formatPlanPrice = (plan: ISubscriptionPlan): string => {
  const price = `${formatMoney(plan.amount, plan.currency)} ${getCurrencyInfo(plan.currency).tax.short}`;
  const interval = INTERVALS[plan.interval];
  if (!interval) {
    return price;
  }
  const count = plan.intervalCount ?? 1;
  return count > 1
    ? `${price} ${interval.many.replace("#", String(count))}`
    : `${price} / ${interval.one}`;
};

// Le statut ne donne pas la périodicité: on la retrouve dans les offres. Sans
// correspondance certaine, le prix est affiché seul plutôt qu'avec une période fausse.
export const formatSubscribedPrice = (
  planPrice: string | number,
  planName: string,
  plans: ISubscriptionPlan[] = [],
): string => {
  const amount = Number(planPrice);
  let matches = plans.filter((p) => Math.abs(p.amount - amount) < 0.001);
  if (matches.length > 1) {
    matches = matches.filter((p) => p.name === planName);
  }
  return matches.length === 1
    ? formatPlanPrice(matches[0])
    : `${formatMoney(amount, "EUR")} HT`;
};
