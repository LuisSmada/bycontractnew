import { formatMoney } from "./currency";
import {
  ITemplateVariable,
  TTemplateVariableType,
} from "../types/apiResponseType";

export const MAX_TEMPLATE_VARIABLES = 100;
export const MAX_VARIABLE_KEY_LENGTH = 60;
export const MAX_VARIABLE_OPTIONS = 50;

// Une lettre, puis des lettres, chiffres, "_" ou "."
const KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_.]*$/;

export const VARIABLE_TYPE_LABELS: Record<TTemplateVariableType, string> = {
  TEXT: "Texte court",
  LONG_TEXT: "Texte long",
  NUMBER: "Nombre",
  CURRENCY: "Montant",
  DATE: "Date",
  BOOLEAN: "Oui / Non",
  SELECT: "Liste de choix",
};

export const VARIABLE_TYPES = Object.keys(
  VARIABLE_TYPE_LABELS,
) as TTemplateVariableType[];

export const EMPTY_VARIABLE: ITemplateVariable = {
  key: "",
  label: "",
  type: "TEXT",
  required: false,
  defaultValue: null,
  description: null,
  options: null,
};

// Normalise une variable reçue du back (champs absents ou null)
export const normalizeVariable = (
  variable: Partial<ITemplateVariable>,
): ITemplateVariable => ({
  key: variable.key ?? "",
  label: variable.label ?? "",
  type: variable.type ?? "TEXT",
  required: variable.required ?? false,
  defaultValue: variable.defaultValue ?? null,
  description: variable.description ?? null,
  options: variable.type === "SELECT" ? (variable.options ?? []) : null,
});

const isValidIsoDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const validateDefaultValue = (variable: ITemplateVariable): string | null => {
  const value = variable.defaultValue?.trim();
  if (!value) {
    return null;
  }

  switch (variable.type) {
    case "NUMBER":
    case "CURRENCY":
      return Number.isFinite(Number(value.replace(",", ".")))
        ? null
        : "La valeur par défaut doit être un nombre.";
    case "DATE":
      return isValidIsoDate(value)
        ? null
        : "La valeur par défaut doit être une date valide.";
    case "BOOLEAN":
      return value === "true" || value === "false"
        ? null
        : "La valeur par défaut doit être Oui ou Non.";
    case "SELECT":
      return variable.options?.includes(value)
        ? null
        : "La valeur par défaut doit être l'une des options.";
    default:
      return null;
  }
};

// Retourne les erreurs par champ; `others` = les autres variables du modèle
export const validateVariable = (
  variable: ITemplateVariable,
  others: ITemplateVariable[],
): Record<string, string> => {
  const errors: Record<string, string> = {};
  const key = variable.key.trim();

  if (!key) {
    errors.key = "La clé est requise.";
  } else if (key.length > MAX_VARIABLE_KEY_LENGTH) {
    errors.key = `La clé ne doit pas dépasser ${MAX_VARIABLE_KEY_LENGTH} caractères.`;
  } else if (!KEY_PATTERN.test(key)) {
    errors.key =
      "La clé commence par une lettre et ne contient que des lettres, chiffres, « _ » ou « . ».";
  } else if (others.some((o) => o.key.toLowerCase() === key.toLowerCase())) {
    errors.key = "Cette clé existe déjà dans le modèle.";
  }

  if (variable.type === "SELECT") {
    const options = variable.options ?? [];
    if (options.length === 0) {
      errors.options = "Ajoutez au moins une option.";
    } else if (options.length > MAX_VARIABLE_OPTIONS) {
      errors.options = `Une liste ne peut pas avoir plus de ${MAX_VARIABLE_OPTIONS} options.`;
    } else if (options.some((o) => !o.trim())) {
      errors.options = "Les options ne peuvent pas être vides.";
    } else if (new Set(options.map((o) => o.trim())).size !== options.length) {
      errors.options = "Les options doivent être distinctes.";
    }
  }

  const defaultError = validateDefaultValue(variable);
  if (defaultError) {
    errors.defaultValue = defaultError;
  }

  return errors;
};

// Corps envoyé au back: champs vides omis, options pour SELECT uniquement
export const toVariableRequest = (
  variable: ITemplateVariable,
): Partial<ITemplateVariable> => {
  const request: Partial<ITemplateVariable> = {
    key: variable.key.trim(),
    type: variable.type,
    required: variable.required,
  };
  if (variable.label.trim()) {
    request.label = variable.label.trim();
  }
  if (variable.defaultValue?.trim()) {
    request.defaultValue = variable.defaultValue.trim();
  }
  if (variable.description?.trim()) {
    request.description = variable.description.trim();
  }
  if (variable.type === "SELECT") {
    request.options = (variable.options ?? []).map((o) => o.trim());
  }
  return request;
};

// Texte brut d'un document Tiptap (les fragments d'un même paragraphe sont
// recollés: une variable partiellement en gras reste détectée)
export const docToPlainText = (node: unknown): string => {
  if (!node || typeof node !== "object") {
    return "";
  }
  const { type, text, content } = node as {
    type?: string;
    text?: string;
    content?: unknown[];
  };
  if (type === "text") {
    return text ?? "";
  }
  const inner = Array.isArray(content) ? content.map(docToPlainText) : [];
  return type === "doc" ? inner.join("\n") : `${inner.join("")}\n`;
};

// Clés utilisées dans le texte avec {{key}}
export const extractUsedKeys = (text: string): string[] => {
  const keys = new Set<string>();
  for (const match of text.matchAll(
    /\{\{\s*([A-Za-z][A-Za-z0-9_.]*)\s*\}\}/g,
  )) {
    keys.add(match[1]);
  }
  return Array.from(keys);
};

// Contrôle croisé (casse ignorée, comme l'unicité des clés)
export const crossCheckVariables = (
  variables: ITemplateVariable[],
  text: string,
): { undefinedVariables: string[]; unusedVariables: string[] } => {
  const used = extractUsedKeys(text);
  const usedLower = new Set(used.map((k) => k.toLowerCase()));
  const definedLower = new Set(variables.map((v) => v.key.toLowerCase()));

  return {
    undefinedVariables: used.filter((k) => !definedLower.has(k.toLowerCase())),
    unusedVariables: variables
      .map((v) => v.key)
      .filter((k) => k && !usedLower.has(k.toLowerCase())),
  };
};

// Identifiant technique proposé à partir du nom du champ ("Nom du client" -> "nom_du_client")
export const slugifyKey = (label: string): string => {
  const slug = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, MAX_VARIABLE_KEY_LENGTH);

  return slug && !/^[a-z]/.test(slug)
    ? `champ_${slug}`.slice(0, MAX_VARIABLE_KEY_LENGTH)
    : slug;
};

// Valeurs proposées au départ du formulaire de création d'un contrat
export const initialVariableValues = (
  variables: ITemplateVariable[],
): Record<string, string> =>
  Object.fromEntries(variables.map((v) => [v.key, v.defaultValue ?? ""]));

// Erreur éventuelle d'une valeur saisie à la création d'un contrat
export const validateVariableValue = (
  variable: ITemplateVariable,
  rawValue: string,
): string | null => {
  const value = rawValue.trim();
  if (!value) {
    return variable.required ? "Ce champ est obligatoire." : null;
  }

  switch (variable.type) {
    case "NUMBER":
    case "CURRENCY":
      return Number.isFinite(Number(value.replace(",", ".")))
        ? null
        : "Saisissez un nombre.";
    case "DATE":
      return isValidIsoDate(value) ? null : "Saisissez une date valide.";
    case "SELECT":
      return variable.options?.includes(value)
        ? null
        : "Choisissez l'une des propositions.";
    default:
      return null;
  }
};

// Texte inséré dans le contrat à la place du repère
// `currency`: devise choisie pour un montant (euros par défaut)
export const formatVariableValue = (
  variable: ITemplateVariable,
  rawValue: string,
  currency?: string | null,
): string => {
  const value = rawValue.trim();

  switch (variable.type) {
    case "DATE": {
      const [year, month, day] = value.split("-");
      return `${day}/${month}/${year}`;
    }
    case "CURRENCY":
      return formatMoney(Number(value.replace(",", ".")), currency);
    case "BOOLEAN":
      return value === "true" ? "Oui" : "Non";
    default:
      return value;
  }
};

const PLACEHOLDER_PATTERN = /\{\{\s*([A-Za-z][A-Za-z0-9_.]*)\s*\}\}/g;

// Remplace les repères {{clé}} du texte Tiptap par les valeurs saisies (casse
// ignorée). Un champ laissé vide garde son repère: il reste visible à compléter.
// Un repère coupé par une mise en forme (ex: moitié en gras) n'est pas remplacé.
export const applyVariableValues = <T>(
  node: T,
  variables: ITemplateVariable[],
  values: Record<string, string>,
  // Devise choisie par champ de type montant, indexée par clé
  currencies: Record<string, string> = {},
): T => {
  const byKey = new Map<string, string>();
  for (const variable of variables) {
    const raw = values[variable.key] ?? "";
    if (raw.trim()) {
      byKey.set(
        variable.key.toLowerCase(),
        formatVariableValue(variable, raw, currencies[variable.key]),
      );
    }
  }

  const walk = (current: unknown): unknown => {
    if (!current || typeof current !== "object") {
      return current;
    }
    const record = current as Record<string, unknown>;
    const next: Record<string, unknown> = { ...record };

    if (record.type === "text" && typeof record.text === "string") {
      next.text = record.text.replace(
        PLACEHOLDER_PATTERN,
        (match, key: string) => byKey.get(key.toLowerCase()) ?? match,
      );
    }
    if (Array.isArray(record.content)) {
      next.content = record.content.map(walk);
    }
    return next;
  };

  return walk(node) as T;
};
