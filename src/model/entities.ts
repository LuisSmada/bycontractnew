export interface IGlobalState {
  appliState: IApplicationState;
}

export interface IApplicationState {
  currentUser: IUser;
  language: string;
  activeTab: IDashboardTabsListType;
  currentPath: string;
  selectedTemplateId: string | null;
}

export interface ILanguageApplication {
  language: TLanguageApplication;
}

export type TLanguageApplication = "en" | "fr";

export type UniqueID = string;

export type TAuthorInfos = Pick<IUser, "id" | "firstName" | "lastName">;

export interface IDashboardTabsListType {
  path: string;
  title: string;
}

export enum EUserRole {
  USER = "USER",
  ADMIN = "ADMIN",
  SUPER_ADMIN = "SUPER_ADMIN",
}

export interface IUser {
  id: UniqueID;
  firstName: string;
  lastName: string;
  email: string;
  createdAt?: string;
  modifiedAt: string;
  role?: EUserRole;
  // Renvoyés par GET /auth/me: faux = les CGU ont changé depuis la dernière acceptation
  termsUpToDate?: boolean;
  currentTermsVersion?: string;
}

export interface IMainContactCompany {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
}

export enum EContractType {
  SERVICE = "SERVICE",
  MAINTENANCE = "MAINTENANCE",
  SUBSCRIPTION = "SUBSCRIPTION",
  TELECOM = "TELECOM",
  INSURANCE = "INSURANCE",
  RENTAL = "RENTAL",
  LEASING = "LEASING",
  SUPPLIER = "SUPPLIER",
  NDA = "NDA",
  FREELANCE_SUBCONTRACT = "FREELANCE_SUBCONTRACT",
  BAIL = "BAIL",
  BAIL_COMMERCIAL = "BAIL_COMMERCIAL",
  BAIL_PROFESSIONNEL = "BAIL_PROFESSIONNEL",
  CDI = "CDI",
  CDD = "CDD",
  AVENANT = "AVENANT",
  OTHER = "OTHER",
}

export enum EContractCategory {
  CLIENTS = "CLIENTS",
  SUPPLIERS = "SUPPLIERS",
  PARTNERS = "PARTNERS",
  REAL_ESTATE = "REAL_ESTATE",
  EMPLOYMENT = "EMPLOYMENT",
  OTHER = "OTHER",
}

// Réponse de GET /contracts/types
export interface IContractTypeInfo {
  code: EContractType;
  label: string;
  category: EContractCategory;
  typicallyRenewable: boolean;
}

// Statut juridique d'un contrat. L'archivage est un booléen séparé (`archived`).
export enum EContractStatus {
  DRAFT = "DRAFT",
  IN_REVIEW = "IN_REVIEW",
  AWAITING_SIGNATURE = "AWAITING_SIGNATURE",
  SIGNED = "SIGNED",
  ACTIVE = "ACTIVE",
  EXPIRED = "EXPIRED",
  TERMINATED = "TERMINATED",
}

export enum ETemplateStatus {
  DRAFT = "DRAFT",
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

export type TDocumentStatus = EContractStatus | ETemplateStatus;

export enum EContractsListTabs {
  ALL = "ALL",
  ACTIVE = "ACTIVE",
  AWAITING_SIGNATURE = "AWAITING_SIGNATURE",
  RISK = "RISK",
  TEMPLATE = "TEMPLATE",
  DRAFT = "DRAFT",
  // Contrats arrivés à terme ou résiliés mais pas encore archivés
  ENDED = "ENDED",
  ARCHIVED = "ARCHIVED",
}

export enum ETemplateListTabs {
  ALL = "ALL",
  ACTIVE = "ACTIVE",
  DRAFT = "DRAFT",
  ARCHIVED = "ARCHIVED",
}

export type TContractEditorSidebarMode = "contract" | "template";

export type TToastType = "success" | "info" | "warning" | "error";

export type TTableDocumentType = {
  id: string;
  name: string;
  type: string;
  tier: string;
  status: TDocumentStatus;
  archived: boolean;
  // Une échéance (expiration, préavis) est dépassée ou à moins de 30 jours
  isAtRisk: boolean;
  class: EContractsListTabs;
  date: string;
  color: string;
  // Statut de la demande de signature (contrats AWAITING_SIGNATURE). Absent:
  // le tableau va le chercher; null: aucune demande envoyée.
  signatureStatus?: string | null;
  author: TAuthorInfos;
  createdAt: string;
  modifiedAt: string;
  // Modèle fourni par l'application (créé par un SUPER_ADMIN)
  isGlobal?: boolean;
  // Modèle modifiable par l'utilisateur courant (champ `editable` du back)
  isEditable?: boolean;
};
