import { TAmendmentStatus } from "@/src/types/amendmentTypes";
import { formatMoney } from "@/src/helpers/currency";

export const AMENDMENT_STATUS_LABELS: Record<
  string,
  { label: string; className: string }
> = {
  DRAFT: { label: "Brouillon", className: "bg-ui-brand/10 text-ui-brandHover" },
  AWAITING_SIGNATURE: {
    label: "En attente de signature",
    className: "bg-amber-100 text-amber-700",
  },
  SIGNED: {
    label: "Signé, pas encore en vigueur",
    className: "bg-sky-100 text-sky-700",
  },
  APPLIED: {
    label: "En vigueur",
    className: "bg-emerald-100 text-emerald-700",
  },
};

// Un statut inconnu du front s'affiche tel quel
export const getAmendmentStatusLabel = (
  status: TAmendmentStatus,
): { label: string; className: string } =>
  AMENDMENT_STATUS_LABELS[status] ?? {
    label: status,
    className: "bg-ui-separator text-ui-text/80",
  };

// `field` et `currency` servent à afficher un montant avec sa devise
export const formatChangeValue = (
  value: string | number | boolean | null,
  field?: string,
  currency?: string | null,
): string => {
  if (value === null || value === "") {
    return "Non défini";
  }
  if (field === "value" && Number.isFinite(Number(value))) {
    return formatMoney(Number(value), currency);
  }
  if (typeof value === "boolean") {
    return value ? "Oui" : "Non";
  }
  return String(value);
};
