import {
  EContractCategory,
  EContractType,
  IContractTypeInfo,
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
  type(EContractType.AVENANT, "Avenant", EContractCategory.EMPLOYMENT, false),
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
