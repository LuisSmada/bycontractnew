import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type {
  ICompany,
  IFindContractResponse,
  IFindTemplate,
  IOnboardingTour,
  IParticularStakeholder,
} from "../types/apiResponseType";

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

// Résultat du contrôle de session côté serveur Next (voir src/server/session.ts)
export enum EServerSessionStatus {
  AUTHENTICATED = "authenticated",
  UNAUTHENTICATED = "unauthenticated",
  // Le back ne répond pas: on ne sait pas si la session est valide
  UNAVAILABLE = "unavailable",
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
  onboardingTour?: IOnboardingTour;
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

// Comportement d'un champ de modalités selon le type de contrat
export enum EContractFieldMode {
  HIDDEN = "HIDDEN",
  OPTIONAL = "OPTIONAL",
  REQUIRED = "REQUIRED",
}

export type TContractFieldKey =
  | "value"
  | "effectiveDate"
  | "expirationDate"
  | "noticePeriodDays"
  | "autoRenew";

export interface IContractFieldRule {
  mode: EContractFieldMode;
  // Remplace le libellé par défaut du champ
  label?: string;
}

export type TContractFieldRules = Record<TContractFieldKey, IContractFieldRule>;

// Réponse de GET /contracts/types
export interface IContractTypeInfo {
  code: EContractType;
  label: string;
  category: EContractCategory;
  typicallyRenewable: boolean;
  // Absent sur un ancien back: tout est alors facultatif
  fields?: Partial<TContractFieldRules>;
}

// Statut juridique d'un contrat. L'archivage est un booléen séparé (`archived`).
export enum EContractStatus {
  DRAFT = "DRAFT",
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
  // Contrats résiliés mais pas encore archivés (les contrats expirés sont archivés d'office)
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
  // Statut de la demande de signature (contrats AWAITING_SIGNATURE); null: rien n'a été envoyé
  signatureStatus: string | null;
  author: TAuthorInfos;
  createdAt: string;
  modifiedAt: string;
  // Modèle fourni par l'application (créé par un SUPER_ADMIN)
  isGlobal?: boolean;
  // Modèle modifiable par l'utilisateur courant (champ `editable` du back)
  isEditable?: boolean;
};

// ------------------TYPES PARTAGÉS DE L'INTERFACE (sans lien avec le back)------------------------//

export interface IDocumentRowAction {
  key: string;
  icon: LucideIcon;
  title: string;
  onClick: () => void;
  isNeutral?: boolean;
}

export interface IInspectDetail {
  label: string;
  value: ReactNode;
}

export interface IRowMenuItem {
  key: string;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  isDanger?: boolean;
}

export interface IDocumentFilters {
  // Utilisé uniquement pour les modèles: pour les contrats, le statut est déjà couvert par les onglets
  statuses: string[];
  types: string[];
  tiers: string[];
}

export interface ISignatureAction {
  label: string;
  disabled: boolean;
  // Explique pourquoi l'action est désactivée
  title?: string;
  onClick: () => void;
}

export type TCloseMode = "done" | "dismiss";

export interface IActivityItem {
  id: string;
  contractId: string;
  contractName: string;
  label: string;
  date: Date;
}

export type TDashboardTaskKind = "DEADLINE" | "SIGNATURE";

export interface IDashboardTaskItem {
  id: string;
  kind: TDashboardTaskKind;
  contractId: string;
  contractType: EContractType;
  title: string;
  alert: string;
  description: string;
  severity: "critical" | "warning" | "info";
  actionLabel: string;
  // Page où traiter la tâche (échéance ou contrat)
  href: string;
}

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

export type ImageAlignment = "left" | "center" | "right";

// ------------------DOCUMENT ÉDITÉ ET TIERS (types d'interface)------------------------//

export enum EDeadlineType {
  EXPIRATION = "EXPIRATION",
  RENEWAL = "RENEWAL",
  NOTICE_PERIOD = "NOTICE_PERIOD",
  CUSTOM = "CUSTOM",
}

export enum EDeadlineUrgency {
  OVERDUE = "OVERDUE",
  URGENT = "URGENT",
  UPCOMING = "UPCOMING",
  LATER = "LATER",
}

export type TContractEditorTemplate = IFindTemplate & {
  isTemplate: true;
};

export type TContractEditorContract = Omit<
  IFindContractResponse,
  "content" | "version"
> & {
  isTemplate: false;
  body: object;
};

export type TContractEditorDocument =
  TContractEditorTemplate | TContractEditorContract;

export type TStakeholder = ICompany | IParticularStakeholder;

// ------------------VISITE GUIDÉE------------------------//

export type TTourPlacement = "right" | "bottom" | "left" | "top" | "center";

export interface IGuidedTourStep {
  id: string;
  title: string;
  body: string;
  // Valeur de l'attribut data-tour de l'élément à mettre en avant; absent = carte centrée
  target?: string;
  // Page à ouvrir avant d'afficher l'étape
  path?: string;
  placement: TTourPlacement;
}

// ------------------SAISIE DE CARTE (STRIPE)------------------------//

// Suite donnée à une carte confirmée par Stripe
export type TCardOutcome =
  | { kind: "done" }
  // Message affiché sous le formulaire; la même carte peut être réessayée
  | { kind: "error"; message: string }
  // Le formulaire repart d'une nouvelle saisie
  | { kind: "restart"; message: string }
  // Session expirée: retour à la connexion
  | { kind: "login"; message: string };

// ------------------PAGINATION DE L'ÉDITEUR------------------------//

export interface IPageBlock {
  height: number;
  marginTop: number;
  marginBottom: number;
  isPageBreak: boolean;
}

export interface IPageLayout {
  // Avant le bloc `index` (ou sur le saut de page lui-même s'il est manuel),
  // `fill` est la place restée libre en bas de la page qui se termine
  breaks: { index: number; fill: number; manual: boolean }[];
  lastPageFill: number;
}
