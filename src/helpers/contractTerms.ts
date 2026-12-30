import {
  EContractFieldMode,
  TContractFieldKey,
  TContractFieldRules,
} from "../model/entities";
import { FIELD_KEYS, getFieldLabel } from "./contractTypes";

interface IContractTermsInput {
  name?: string | null;
  effectiveDate?: string | null;
  expirationDate?: string | null;
  // Saisi en texte dans le formulaire
  value?: string | number | null;
  noticePeriodDays?: number | null;
  autoRenew?: boolean | null;
}

export const MAX_NOTICE_PERIOD_DAYS = 3650;

// Les dates peuvent arriver avec une heure: seule la partie YYYY-MM-DD compte
const toDateOnly = (value: string | null | undefined): string =>
  value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";

// Erreurs par champ d'un contrat. Un champ vide n'est pas une erreur (brouillon),
// seule une incohérence l'est. Un champ masqué pour le type du contrat n'est pas contrôlé.
export const validateContractTerms = (
  terms: IContractTermsInput,
  rules?: TContractFieldRules,
): Record<string, string> => {
  const errors: Record<string, string> = {};
  const isHidden = (key: TContractFieldKey) =>
    rules?.[key].mode === EContractFieldMode.HIDDEN;

  if (!terms.name?.trim()) {
    errors.name = "Donnez un nom au document avant de l'enregistrer.";
  }

  const effective = toDateOnly(terms.effectiveDate);
  const expiration = toDateOnly(terms.expirationDate);
  if (
    !isHidden("effectiveDate") &&
    !isHidden("expirationDate") &&
    effective &&
    expiration &&
    expiration < effective
  ) {
    errors.expirationDate =
      "L'échéance doit être postérieure ou égale à la date d'effet.";
  }

  const rawValue = String(terms.value ?? "").trim();
  if (rawValue && !isHidden("value")) {
    const amount = Number(rawValue.replace(",", "."));
    if (!Number.isFinite(amount) || amount < 0) {
      errors.value = "Le montant doit être un nombre positif ou nul.";
    }
  }

  if (
    !isHidden("noticePeriodDays") &&
    terms.noticePeriodDays !== null &&
    terms.noticePeriodDays !== undefined &&
    (!Number.isInteger(terms.noticePeriodDays) ||
      terms.noticePeriodDays < 0 ||
      terms.noticePeriodDays > MAX_NOTICE_PERIOD_DAYS)
  ) {
    errors.noticePeriodDays = `Le préavis doit être un nombre entier de jours (0 à ${MAX_NOTICE_PERIOD_DAYS}).`;
  }

  return errors;
};

// Date limite de préavis (YYYY-MM-DD) quand elle tombe avant la prise d'effet,
// sinon null. Simple avertissement: un contrat signé tard reste enregistrable.
export const getNoticeDeadlineBeforeEffective = (
  terms: IContractTermsInput,
): string | null => {
  const effective = toDateOnly(terms.effectiveDate);
  const expiration = toDateOnly(terms.expirationDate);
  const notice = terms.noticePeriodDays ?? 0;
  if (
    !effective ||
    !expiration ||
    expiration < effective ||
    !Number.isInteger(notice) ||
    notice <= 0 ||
    notice > MAX_NOTICE_PERIOD_DAYS
  ) {
    return null;
  }

  const deadline = new Date(expiration);
  deadline.setUTCDate(deadline.getUTCDate() - notice);
  const limit = deadline.toISOString().slice(0, 10);
  return limit < effective ? limit : null;
};

const isFilled = (
  key: TContractFieldKey,
  terms: IContractTermsInput,
): boolean => {
  switch (key) {
    case "value":
      return String(terms.value ?? "").trim() !== "";
    case "effectiveDate":
      return toDateOnly(terms.effectiveDate) !== "";
    case "expirationDate":
      return toDateOnly(terms.expirationDate) !== "";
    case "noticePeriodDays":
      return (
        terms.noticePeriodDays !== null && terms.noticePeriodDays !== undefined
      );
    case "autoRenew":
      return terms.autoRenew !== null && terms.autoRenew !== undefined;
  }
};

// Libellés des champs obligatoires pour ce type de contrat et encore vides.
// Exigés à l'envoi en signature, pas à l'enregistrement d'un brouillon.
export const getMissingRequiredFields = (
  terms: IContractTermsInput,
  rules: TContractFieldRules,
): string[] =>
  FIELD_KEYS.filter(
    (key) =>
      rules[key].mode === EContractFieldMode.REQUIRED && !isFilled(key, terms),
  ).map((key) => getFieldLabel(rules, key));

// Valeur conservée dans un champ désormais masqué (contrat créé avant les règles
// par type): elle reste visible, en lecture seule. Zéro et « non » ne comptent pas.
export const hasStoredValue = (
  key: TContractFieldKey,
  terms: IContractTermsInput,
): boolean => {
  switch (key) {
    case "value":
      return Number(String(terms.value ?? "").replace(",", ".")) > 0;
    case "noticePeriodDays":
      return (terms.noticePeriodDays ?? 0) > 0;
    case "autoRenew":
      return terms.autoRenew === true;
    default:
      return isFilled(key, terms);
  }
};
