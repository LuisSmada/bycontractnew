export interface IContractTermsInput {
  name?: string | null;
  effectiveDate?: string | null;
  expirationDate?: string | null;
  // Saisi en texte dans le formulaire
  value?: string | number | null;
  noticePeriodDays?: number | null;
}

export const MAX_NOTICE_PERIOD_DAYS = 3650;

// Les dates peuvent arriver avec une heure: seule la partie YYYY-MM-DD compte
const toDateOnly = (value: string | null | undefined): string =>
  value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";

// Erreurs par champ d'un contrat. Un champ vide n'est pas une erreur (brouillon),
// seule une incohérence l'est.
export const validateContractTerms = (
  terms: IContractTermsInput,
): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!terms.name?.trim()) {
    errors.name = "Donnez un nom au document avant de l'enregistrer.";
  }

  const effective = toDateOnly(terms.effectiveDate);
  const expiration = toDateOnly(terms.expirationDate);
  if (effective && expiration && expiration < effective) {
    errors.expirationDate =
      "L'échéance doit être postérieure ou égale à la date d'effet.";
  }

  const rawValue = String(terms.value ?? "").trim();
  if (rawValue) {
    const amount = Number(rawValue.replace(",", "."));
    if (!Number.isFinite(amount) || amount < 0) {
      errors.value = "Le montant doit être un nombre positif ou nul.";
    }
  }

  if (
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
