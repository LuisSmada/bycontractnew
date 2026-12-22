import { formatMoney } from "@/src/helpers/currency";
import {
  TDeadlineApiType,
  TDeadlineApiUrgency,
} from "@/src/types/deadlineLetterTypes";

export const TYPE_LABELS: Record<TDeadlineApiType, string> = {
  EXPIRATION: "Expiration du contrat",
  RENEWAL: "Reconduction tacite",
  NOTICE_PERIOD: "Fin du préavis",
  CUSTOM: "Échéance personnalisée",
};

export const URGENCY_STYLES: Record<
  TDeadlineApiUrgency,
  { badge: string; text: string; action: string }
> = {
  OVERDUE: {
    badge: "bg-rose-100 text-rose-600 border-rose-200",
    text: "text-rose-600",
    action: "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20",
  },
  URGENT: {
    badge: "bg-amber-100 text-amber-700 border-amber-200",
    text: "text-amber-600",
    action: "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20",
  },
  UPCOMING: {
    badge: "bg-ui-separator/60 text-ui-textSubtle border-ui-separator",
    text: "text-ui-textSubtle",
    action:
      "bg-white border border-ui-separator text-ui-text/80 hover:bg-ui-bg",
  },
  LATER: {
    badge: "bg-ui-separator/60 text-ui-textSubtle border-ui-separator",
    text: "text-ui-textSubtle",
    action:
      "bg-white border border-ui-separator text-ui-text/80 hover:bg-ui-bg",
  },
};

// Échéance clôturée: pas d'urgence
export const CLOSED_STYLE = {
  badge: "bg-ui-separator/60 text-ui-textSubtle/80 border-ui-separator",
  text: "text-ui-textSubtle",
};

// "YYYY-MM-DD" interprété en heure locale pour éviter le décalage d'un jour
export const parseDueDate = (value: string): Date =>
  new Date(`${value}T00:00:00`);

export const formatLongDate = (date: Date): string =>
  date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

// Montant en jeu, sans centimes, dans la devise du contrat (euros si absente)
export const formatStake = (amount: number, currency?: string | null): string =>
  formatMoney(amount, currency, 0);

export const describeDaysLeft = (daysLeft: number | null): string => {
  if (daysLeft === null) {
    return "";
  }
  if (daysLeft < 0) {
    return `En retard de ${Math.abs(daysLeft)} jour(s)`;
  }
  if (daysLeft === 0) {
    return "Aujourd'hui";
  }
  return `Dans ${daysLeft} jour(s)`;
};
