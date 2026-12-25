import * as z from "zod";

export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_ADDRESS_LENGTH = 255;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const emailSchema = z
  .string()
  .trim()
  .min(1, "L'adresse email est requise.")
  .max(
    MAX_EMAIL_LENGTH,
    `L'adresse email ne doit pas dépasser ${MAX_EMAIL_LENGTH} caractères.`,
  )
  .pipe(z.email("Adresse email invalide (exemple : nom@entreprise.fr)."));

export const nameSchema = (label: "prénom" | "nom") =>
  z
    .string()
    .trim()
    .min(2, `Le ${label} doit contenir au moins 2 caractères.`)
    .max(
      MAX_NAME_LENGTH,
      `Le ${label} ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.`,
    );

export const newPasswordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`,
  )
  .max(
    PASSWORD_MAX_LENGTH,
    `Le mot de passe ne doit pas dépasser ${PASSWORD_MAX_LENGTH} caractères.`,
  )
  .regex(/[A-Za-z]/, "Le mot de passe doit contenir au moins une lettre.")
  .regex(/\d/, "Le mot de passe doit contenir au moins un chiffre.");

// Contrôle de Luhn: valable pour un SIRET (14 chiffres) comme pour un SIREN
const passesLuhn = (digits: string): boolean => {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }
  return sum % 10 === 0;
};

// Retourne un message d'erreur, ou null si le SIRET est valide
export const validateSiret = (siret: string): string | null => {
  if (!/^\d{14}$/.test(siret)) {
    return `Le SIRET doit contenir exactement 14 chiffres (${siret.length}/14).`;
  }
  // Les établissements de La Poste (SIREN 356000000) ne respectent pas Luhn sur 14 chiffres
  const isPostOffice = siret.startsWith("356000000");
  if (!isPostOffice && !passesLuhn(siret)) {
    return "Ce numéro SIRET n'est pas valide. Vérifiez votre saisie.";
  }
  return null;
};

// Champ facultatif: vide accepté; sinon 9 à 15 chiffres, "+" initial et séparateurs usuels permis
export const validatePhone = (phone: string): string | null => {
  const value = phone.trim();
  if (value === "") {
    return null;
  }
  if (!/^\+?[\d\s().-]+$/.test(value)) {
    return "Le téléphone ne doit contenir que des chiffres, espaces, points ou tirets.";
  }
  const digitsCount = value.replace(/\D/g, "").length;
  if (digitsCount < 9 || digitsCount > 15) {
    return "Numéro de téléphone invalide (9 à 15 chiffres).";
  }
  return null;
};

const POSTAL_CODE_RULES: Record<string, RegExp> = {
  FR: /^\d{5}$/,
  ES: /^\d{5}$/,
  BE: /^\d{4}$/,
  CH: /^\d{4}$/,
  LU: /^\d{4}$/,
  US: /^\d{5}(-\d{4})?$/,
  CA: /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/,
  GB: /^[A-Za-z]{1,2}\d[A-Za-z\d]? ?\d[A-Za-z]{2}$/,
};

export const validatePostalCode = (
  postalCode: string,
  country: string,
): string | null => {
  const value = postalCode.trim();
  if (value === "") {
    return "Le code postal est requis.";
  }
  const rule = POSTAL_CODE_RULES[country];
  if (rule && !rule.test(value)) {
    return `Le code postal n'est pas valide pour le pays ${country}.`;
  }
  if (value.length > 12) {
    return "Code postal invalide.";
  }
  return null;
};
