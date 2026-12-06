import {
  IAmendmentResponse,
  IAmendmentTermsRequest,
} from "../types/amendmentTypes";

export const MAX_AMENDMENT_SUMMARY_LENGTH = 2000;

// Date YYYY-MM-DD strictement postérieure à aujourd'hui (jour local)
export const isFutureDate = (
  date: string | null | undefined,
  today: Date = new Date(),
): boolean => {
  if (!date) {
    return false;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  const todayText = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  return date > todayText;
};

export interface IAmendmentTermsForm {
  summary: string;
  effectiveDate: string;
  expirationDate: string;
  value: string;
  noticePeriodDays: string;
  // "" = inchangé
  autoRenew: "" | "true" | "false";
  renewalPeriodMonths: string;
}

export const EMPTY_AMENDMENT_FORM: IAmendmentTermsForm = {
  summary: "",
  effectiveDate: "",
  expirationDate: "",
  value: "",
  noticePeriodDays: "",
  autoRenew: "",
  renewalPeriodMonths: "",
};

const toText = (value: string | number | boolean | null | undefined): string =>
  value === null || value === undefined ? "" : String(value);

// Reprend les conditions déjà proposées par l'avenant (champ vide = inchangé)
export const amendmentToForm = (
  amendment: IAmendmentResponse,
): IAmendmentTermsForm => {
  const after = (field: string) =>
    amendment.changes.find((c) => c.field === field)?.after;
  const autoRenew = after("autoRenew");

  return {
    summary: amendment.summary ?? "",
    effectiveDate: amendment.effectiveDate ?? "",
    expirationDate: toText(after("expirationDate")),
    value: toText(after("value")),
    noticePeriodDays: toText(after("noticePeriodDays")),
    autoRenew:
      autoRenew === true || autoRenew === "true"
        ? "true"
        : autoRenew === false || autoRenew === "false"
          ? "false"
          : "",
    renewalPeriodMonths: toText(after("renewalPeriodMonths")),
  };
};

const parseInteger = (text: string): number | null => {
  const value = text.trim();
  return /^\d+$/.test(value) ? Number(value) : null;
};

// Seuls les champs renseignés sont envoyés: absent = inchangé côté back
export const buildAmendmentTermsRequest = (
  form: IAmendmentTermsForm,
): { request: IAmendmentTermsRequest; errors: Record<string, string> } => {
  const request: IAmendmentTermsRequest = {};
  const errors: Record<string, string> = {};

  const summary = form.summary.trim();
  if (summary) {
    if (summary.length > MAX_AMENDMENT_SUMMARY_LENGTH) {
      errors.summary = `Le résumé ne doit pas dépasser ${MAX_AMENDMENT_SUMMARY_LENGTH} caractères.`;
    }
    request.summary = summary;
  }

  if (form.effectiveDate) {
    request.effectiveDate = form.effectiveDate;
  }

  if (form.expirationDate) {
    request.expirationDate = form.expirationDate;
    if (form.effectiveDate && form.expirationDate < form.effectiveDate) {
      errors.expirationDate =
        "La nouvelle date de fin doit être postérieure à la date d'effet.";
    }
  }

  const valueText = form.value.trim().replace(",", ".");
  if (valueText) {
    const value = Number(valueText);
    if (!Number.isFinite(value) || value < 0) {
      errors.value = "Le montant doit être un nombre positif ou nul.";
    } else {
      request.value = value;
    }
  }

  if (form.noticePeriodDays.trim()) {
    const days = parseInteger(form.noticePeriodDays);
    if (days === null || days > 3650) {
      errors.noticePeriodDays =
        "Le préavis doit être un nombre entier de jours (0 à 3650).";
    } else {
      request.noticePeriodDays = days;
    }
  }

  if (form.autoRenew) {
    request.autoRenew = form.autoRenew === "true";
  }

  if (form.renewalPeriodMonths.trim()) {
    const months = parseInteger(form.renewalPeriodMonths);
    if (months === null || months < 1 || months > 120) {
      errors.renewalPeriodMonths =
        "La période de reconduction doit être un nombre entier de mois (1 à 120).";
    } else if (form.autoRenew === "false") {
      errors.renewalPeriodMonths =
        "Une période de reconduction n'a de sens qu'avec la reconduction tacite.";
    } else {
      request.renewalPeriodMonths = months;
    }
  }

  const hasTermsChange =
    request.expirationDate !== undefined ||
    request.value !== undefined ||
    request.noticePeriodDays !== undefined ||
    request.autoRenew !== undefined ||
    request.renewalPeriodMonths !== undefined;

  if (!hasTermsChange && !request.summary && Object.keys(errors).length === 0) {
    errors._form =
      "Renseignez au moins une modification (date de fin, montant, préavis, reconduction) ou un résumé.";
  }

  return { request, errors };
};
