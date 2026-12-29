import {
  EContractCategory,
  EContractFieldMode,
  EContractType,
  IContractTypeInfo,
  TContractFieldKey,
  TContractFieldRules,
} from "../model/entities";

export const CATEGORY_LABELS: Record<EContractCategory, string> = {
  [EContractCategory.CLIENTS]: "Clients",
  [EContractCategory.SUPPLIERS]: "Fournisseurs",
  [EContractCategory.PARTNERS]: "Partenaires",
  [EContractCategory.REAL_ESTATE]: "Immobilier",
  [EContractCategory.EMPLOYMENT]: "Travail",
  [EContractCategory.OTHER]: "Autre",
};

const CATEGORY_ORDER = Object.values(EContractCategory);

const type = (
  code: EContractType,
  label: string,
  category: EContractCategory,
  typicallyRenewable: boolean,
): IContractTypeInfo => ({ code, label, category, typicallyRenewable });

// Liste de secours, utilisée tant que GET /contracts/types n'a pas répondu
// (ou s'il échoue). Le back reste la source de référence: `typicallyRenewable`
// n'est donc renseigné ici que pour les types connus avec certitude.
export const FALLBACK_CONTRACT_TYPES: IContractTypeInfo[] = [
  type(
    EContractType.SERVICE,
    "Prestation de services",
    EContractCategory.CLIENTS,
    true,
  ),
  type(
    EContractType.MAINTENANCE,
    "Maintenance",
    EContractCategory.CLIENTS,
    false,
  ),
  type(
    EContractType.SUBSCRIPTION,
    "Abonnement",
    EContractCategory.SUPPLIERS,
    false,
  ),
  type(
    EContractType.TELECOM,
    "Télécommunications",
    EContractCategory.SUPPLIERS,
    false,
  ),
  type(
    EContractType.INSURANCE,
    "Assurance",
    EContractCategory.SUPPLIERS,
    false,
  ),
  type(EContractType.RENTAL, "Location", EContractCategory.SUPPLIERS, false),
  type(EContractType.LEASING, "Leasing", EContractCategory.SUPPLIERS, false),
  type(
    EContractType.SUPPLIER,
    "Contrat fournisseur",
    EContractCategory.SUPPLIERS,
    false,
  ),
  type(
    EContractType.NDA,
    "Accord de confidentialité (NDA)",
    EContractCategory.PARTNERS,
    false,
  ),
  type(
    EContractType.FREELANCE_SUBCONTRACT,
    "Freelance / sous-traitance",
    EContractCategory.PARTNERS,
    false,
  ),
  type(EContractType.BAIL, "Bail", EContractCategory.REAL_ESTATE, false),
  type(
    EContractType.BAIL_COMMERCIAL,
    "Bail commercial",
    EContractCategory.REAL_ESTATE,
    false,
  ),
  type(
    EContractType.BAIL_PROFESSIONNEL,
    "Bail professionnel",
    EContractCategory.REAL_ESTATE,
    false,
  ),
  type(
    EContractType.CDI,
    "Contrat de travail (CDI)",
    EContractCategory.EMPLOYMENT,
    false,
  ),
  type(
    EContractType.CDD,
    "Contrat de travail (CDD)",
    EContractCategory.EMPLOYMENT,
    false,
  ),
  type(
    EContractType.AVENANT,
    "Avenant au contrat de travail",
    EContractCategory.EMPLOYMENT,
    false,
  ),
  type(EContractType.OTHER, "Autre", EContractCategory.OTHER, false),
];

// Regroupe par catégorie (dans l'ordre de l'enum), en conservant l'ordre du back
export const sortByCategory = (
  types: IContractTypeInfo[],
): IContractTypeInfo[] =>
  [...types].sort(
    (a, b) =>
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
  );

// Libellé lisible d'un code; un code inconnu du front est affiché tel quel
export const getContractTypeLabel = (
  code: string,
  types: IContractTypeInfo[] = FALLBACK_CONTRACT_TYPES,
): string => types.find((t) => t.code === code)?.label ?? code;

export const FIELD_KEYS: TContractFieldKey[] = [
  "value",
  "effectiveDate",
  "expirationDate",
  "noticePeriodDays",
  "autoRenew",
];

export const DEFAULT_FIELD_LABELS: Record<TContractFieldKey, string> = {
  value: "Valeur du contrat",
  effectiveDate: "Date d'effet",
  expirationDate: "Échéance",
  noticePeriodDays: "Préavis",
  autoRenew: "Tacite reconduction",
};

const { HIDDEN, REQUIRED } = EContractFieldMode;

const SALARY_FIELDS = {
  value: {
    mode: EContractFieldMode.OPTIONAL,
    label: "Rémunération annuelle brute",
  },
  effectiveDate: {
    mode: EContractFieldMode.OPTIONAL,
    label: "Date d'embauche",
  },
};

// Règles de secours, utilisées tant que GET /contracts/types ne renvoie pas
// `fields`. Le back reste la référence; sans règle, tout est facultatif.
const FALLBACK_FIELD_RULES: Partial<
  Record<EContractType, Partial<TContractFieldRules>>
> = {
  [EContractType.LEASING]: { autoRenew: { mode: HIDDEN } },
  [EContractType.NDA]: {
    value: { mode: HIDDEN },
    expirationDate: {
      mode: EContractFieldMode.OPTIONAL,
      label: "Fin de la confidentialité",
    },
    noticePeriodDays: { mode: HIDDEN },
    autoRenew: { mode: HIDDEN },
  },
  [EContractType.BAIL]: {
    value: { mode: EContractFieldMode.OPTIONAL, label: "Loyer" },
  },
  [EContractType.BAIL_COMMERCIAL]: {
    value: { mode: EContractFieldMode.OPTIONAL, label: "Loyer" },
  },
  [EContractType.BAIL_PROFESSIONNEL]: {
    value: { mode: EContractFieldMode.OPTIONAL, label: "Loyer" },
  },
  [EContractType.CDI]: {
    ...SALARY_FIELDS,
    expirationDate: { mode: HIDDEN },
    autoRenew: { mode: HIDDEN },
  },
  [EContractType.CDD]: {
    ...SALARY_FIELDS,
    expirationDate: { mode: REQUIRED, label: "Date de fin du CDD" },
    noticePeriodDays: { mode: HIDDEN },
    autoRenew: { mode: HIDDEN },
  },
  [EContractType.AVENANT]: {
    noticePeriodDays: { mode: HIDDEN },
    autoRenew: { mode: HIDDEN },
  },
};

// Les cinq champs sont toujours définis; un champ non précisé est facultatif
const completeRules = (
  rules: Partial<TContractFieldRules> | undefined,
): TContractFieldRules => {
  const result = {} as TContractFieldRules;
  FIELD_KEYS.forEach((key) => {
    result[key] = rules?.[key] ?? { mode: EContractFieldMode.OPTIONAL };
  });
  return result;
};

export const getContractFieldRules = (
  code: EContractType | null | undefined,
  types: IContractTypeInfo[] = FALLBACK_CONTRACT_TYPES,
): TContractFieldRules => {
  if (!code) {
    return completeRules(undefined);
  }
  const info = types.find((t) => t.code === code);
  return completeRules(info?.fields ?? FALLBACK_FIELD_RULES[code]);
};

export const getFieldLabel = (
  rules: TContractFieldRules,
  key: TContractFieldKey,
): string => rules[key].label ?? DEFAULT_FIELD_LABELS[key];
