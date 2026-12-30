import {
  EContractStatus,
  EContractType,
  ETemplateStatus,
  IMainContactCompany,
  TAuthorInfos,
  UniqueID,
} from "../model/entities";

export interface PageResponse<T> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

// ------------------TEMPLATE------------------------//

export type TTemplateVariableType =
  "TEXT" | "LONG_TEXT" | "NUMBER" | "CURRENCY" | "DATE" | "BOOLEAN" | "SELECT";

// Utilisée dans le texte avec {{key}}. Une valeur par défaut est toujours du texte
// (nombre, date YYYY-MM-DD, "true" / "false" ou une des options).
export interface ITemplateVariable {
  key: string;
  label: string;
  type: TTemplateVariableType;
  required: boolean;
  defaultValue: string | null;
  description: string | null;
  // SELECT uniquement (1 à 50)
  options: string[] | null;
}

// USER: modèle personnel. GLOBAL: modèle créé par un SUPER_ADMIN, visible et
// utilisable par tous, modifiable seulement par un SUPER_ADMIN. Le scope ne se
// saisit pas: il est déduit du rôle de l'auteur.
export type TTemplateScope = "USER" | "GLOBAL";

export interface ICreateTemplateRequest {
  name: string;
  body: object;
  // Absent = DRAFT
  status?: ETemplateStatus;
  contractType?: EContractType | null;
  variables?: Partial<ITemplateVariable>[];
}

export interface ITemplateResponse {
  id: UniqueID;
  name: string;
  author: TAuthorInfos;
  status: ETemplateStatus;
  // Null: le modèle vaut pour tous les types
  contractType: EContractType | null;
  scope: TTemplateScope;
  // Vrai si l'utilisateur courant peut modifier ou supprimer le modèle
  editable?: boolean;
  variableCount: number;
  createdAt: string;
  modifiedAt: string;
}

export interface IFindTemplate extends ITemplateResponse {
  body: object;
  variables: ITemplateVariable[];
  // Utilisées dans le texte mais non définies
  undefinedVariables: string[];
  // Définies mais jamais utilisées
  unusedVariables: string[];
  // Ancien champ: le front passe par `variables`
  variablesDefinition: string;
}

// Les champs absents ne changent pas
export interface IUpdateTemplateRequest {
  name: string;
  status: ETemplateStatus;
  body: object;
  contractType: EContractType;
  // Remet le modèle sur « tous les types »
  clearContractType: boolean;
  // Présent: remplace toute la liste
  variables: Partial<ITemplateVariable>[];
}

// ------------------COMPANY------------------------//

export interface ICompany {
  id: UniqueID;
  name: string;
  siret: string;
  address: string;
  createdAt: string;
  modifiedAt: string;
  mainContact: IMainContactCompany;
}

export interface ICreateCompanyRequest {
  name: string;
  siret: string;
  address: string;
  mainContact: IMainContactCompany;
}

// ------------------CONTRACT------------------------//

interface IContractGeneric {
  autoRenew: boolean;
  contractType: EContractType;
  effectiveDate: string;
  // Fin de la période en cours (fin du contrat ou prochaine reconduction)
  expirationDate: string | null;
  // Préavis en jours à respecter avant expirationDate
  noticePeriodDays: number | null;
  id: UniqueID | null;
  name: string;
  value: string;
  // ISO 4217: EUR, GBP, USD, CAD ou AUD. Absente (ancien back) ou null = EUR.
  currency?: string | null;
  status: EContractStatus;
  idTemplate: string | null;
}

export interface ICreateContractRequest extends Omit<IContractGeneric, "id"> {
  idCompany: UniqueID | null;
  idParticularStakeholder: UniqueID | null;
  bodyJson: object;
  bodyText: string;
}

export interface IListContractResponse {
  id: UniqueID;
  name: string;
  status: EContractStatus;
  type: EContractType;
  author: TAuthorInfos;
  company: {
    id: string;
    name: string;
  } | null;
  particularStakeholder: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdAt: string;
  modifiedAt: string;
  archived: boolean;
  autoRenew: boolean;
  expirationDate: string | null;
  noticePeriodDays: number | null;
  idTemplate: string | null;
  value: number;
  currency?: string | null;
  // Statut de la dernière demande de signature du contrat (jamais celui d'une
  // lettre ou d'un avenant): null si rien n'a été envoyé. À lire seulement quand
  // le statut est AWAITING_SIGNATURE.
  signatureRequestStatus: ESignatureRequestStatus | null;
  // Date de notification d'une non-reconduction, et fin de contrat annoncée (null par défaut)
  nonRenewalNotifiedAt?: string | null;
  // Fin annoncée (future: résiliation programmée) et son motif
  terminationDate?: string | null;
  terminationReason?: string | null;
}

// Les deux champs sont facultatifs. Sans date (ou date passée / du jour): résiliation immédiate.
// Date future: la fin est seulement programmée. Motif: 500 caractères au plus.
export interface ITerminateContractRequest {
  terminationDate?: string;
  reason?: string;
}

export interface IGetContractsParams {
  page?: number;
  size?: number;
  sort?: string;
}

export interface IFindContractResponse extends IContractGeneric {
  author: TAuthorInfos;
  company: TCompanyInfos | null;
  particularStakeholder: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  content: {
    bodyJson: object;
    plaintext: string;
    // Clé S3 (pas une URL): pour télécharger, utiliser GET /contracts/{id}/signature-url
    signedPdfUrl: string;
    modifiedAt: string;
  };
  createdAt: string;
  modifiedAt: string;
  archived: boolean;
  version: number;
  // Avenants appliqués, et avenant en cours (null s'il n'y en a pas)
  amendmentCount?: number;
  openAmendmentId?: string | null;
  // Statut de la dernière demande de signature du contrat (null: jamais envoyé)
  signatureRequestStatus: ESignatureRequestStatus | null;
  // Date de notification d'une non-reconduction, et fin de contrat annoncée (null par défaut)
  nonRenewalNotifiedAt?: string | null;
  // Fin annoncée (future: résiliation programmée) et son motif
  terminationDate?: string | null;
  terminationReason?: string | null;
}

export interface IUpdateContractRequest {
  name: string;
  currency: string;
  idCompany: string;
  bodyText: string;
  bodyJson: object;
  effectiveDate: string;
  expirationDate: string | null;
  noticePeriodDays: number | null;
  contractType: EContractType;
  status: EContractStatus;
  archived: boolean;
  value: string;
  autoRenew: boolean;
}

export interface IUploadSignedContractRequest {
  id: string;
  file: File;
  // Date réelle de signature (YYYY-MM-DD, au plus aujourd'hui). Absente = aujourd'hui.
  signedAt?: string;
}

// ------------------SIGNATURE (DocuSeal) ------------------------//

export enum ESignatureRequestStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  DECLINED = "DECLINED",
  EXPIRED = "EXPIRED",
  CANCELED = "CANCELED",
}

export enum ESignerStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  DECLINED = "DECLINED",
}

export interface ISigner {
  name: string;
  email: string;
}

// Corps facultatif: absent, le cocontractant du contrat signe.
export interface ISendSignatureRequestBody {
  signers?: ISigner[];
  signAsAuthor?: boolean;
}

export interface ISignerStatusResponse extends ISigner {
  status: ESignerStatus;
  completedAt: string | null;
}

export interface ISignatureRequestResponse {
  id: string;
  idContract: string;
  status: ESignatureRequestStatus;
  signers: ISignerStatusResponse[];
  createdAt: string;
  expiresAt: string | null;
  completedAt: string | null;
  documentHash: string | null;
  signedDocumentHash: string | null;
  // Lien valable 15 minutes: à demander au clic, ne jamais le stocker
  auditLogUrl: string | null;
  declineReason: string | null;
}

// Format de toutes les erreurs du back
export interface IApiErrorBody {
  status: number;
  error: string;
  message?: string;
  // Code métier éventuel (ex: PAYMENT_FAILED, SUBSCRIPTION_READ_ONLY)
  code?: string;
  timestamp: string;
}

//****************** */

export type TCompanyInfos = Pick<
  ICompany,
  "id" | "name" | "mainContact" | "siret"
>;

// ------------------PARTICULAR STAKEHOLDER ------------------------//

export interface ICreateParticularStakeholderRequest extends IMainContactCompany {
  address: string | null;
}
export interface IParticularStakeholder extends IMainContactCompany {
  id: string;
  address: string | null;
  createdAt: string;
  modifiedAt: string;
}

// ------------------USER ------------------------//
export interface IUserDetails {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  // Rappels d'échéance par email (vrai par défaut)
  emailNotifications: boolean;
}

export interface IUpdateUserRequest {
  emailNotifications: boolean;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface IChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

// GET et PATCH /users/me/notification-preferences
export interface INotificationPreferences {
  emailNotifications: boolean;
  // Résumé du lundi (retards, urgences, 30 prochains jours)
  weeklyDigest: boolean;
  // Jours avant l'échéance (0 = le jour J): 90, 60, 30, 14, 7, 3, 1 ou 0
  reminderOffsetsDays: number[];
}

// ------------------VISITE GUIDÉE (GET /auth/me et PUT /users/me/onboarding-tour)------------------------//
export enum EOnboardingTourStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  SKIPPED = "SKIPPED",
}

export interface IOnboardingTour {
  status: EOnboardingTourStatus;
  // Date ISO sans fuseau, null tant que le statut est PENDING
  completedAt: string | null;
  // Dernière étape affichée (1 à 6), null si rien n'a été envoyé
  lastStep: number | null;
}

export interface IUpdateOnboardingTourRequest {
  status: EOnboardingTourStatus.COMPLETED | EOnboardingTourStatus.SKIPPED;
  // Absent = l'ancienne étape est effacée
  lastStep?: number;
}

// ------------------SUBSCRIPTION ------------------------//
export interface ISetupIntentResponse {
  clientSecret: string;
}

export interface ISetDefaultPaymentMethodRequest {
  paymentMethodId: string;
}

export enum ESubscriptionStatus {
  ACTIVE = "active",
  TRIALING = "trialing",
  CANCELED = "canceled",
  PAST_DUE = "past_due",
  INACTIVE = "inactive",
  CANCEL_AT_THE_END = "cancel_at_period_end",
  // Premier paiement en attente d'authentification (3D Secure)
  INCOMPLETE = "incomplete",
}

export interface ISubscriptionStatusResponse {
  status: ESubscriptionStatus;
  trialEndDate: string | null;
  cardBrand: string;
  cardLast4: string;
  planName: string;
  planPrice: string;
  currentPeriodEnd: string;
  // Calculé par le back: l'écriture est refusée (403 SUBSCRIPTION_READ_ONLY) quand c'est vrai
  readOnly: boolean;
}

// GET /subscriptions/plans: offres proposées dans l'application
export interface ISubscriptionPlan {
  priceId: string;
  name: string;
  // Montant hors taxes, en unités (19.90), pour une période
  amount: number;
  currency: string;
  // day et week: offres de test
  interval: "day" | "week" | "month" | "year";
  // Nombre d'intervalles entre deux prélèvements (absent = 1)
  intervalCount?: number;
  description?: string | null;
}

// POST /subscriptions: abonnement créé avec la carte confirmée dans l'application
export interface ICreateSubscriptionRequest {
  priceId: string;
  paymentMethodId: string;
}

export interface ICreateSubscriptionResponse extends ISubscriptionStatusResponse {
  // Présent quand la banque exige une authentification (3D Secure) du premier paiement
  paymentClientSecret?: string | null;
}

export enum EInvoiceStatus {
  PAID = "paid",
  OPEN = "open",
  VOID = "void",
  UNCOLLETIBLE = "uncollectible",
  DRAFT = "draft",
}

export interface ISubscriptionInvoiceResponse {
  id: string;
  number: string;
  date: string;
  amount: number;
  currency: string;
  status: EInvoiceStatus;
  invoicePdfUrl: string | null;
  hostedInvoiceUrl: string | null;
}

export interface IFacturationInformations {
  name: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  country: string;
}

// ------------------MEDIA  ------------------------//

export interface IUploadMediaResponse {
  s3Key: string;
  url?: string;
  // Ancien nom du champ
  key?: string;
}

// ------------------TIERS------------------------//

// ------------------SUPPORT------------------------//

export type TSupportCategory = "QUESTION" | "BUG" | "BILLING" | "FEATURE";

export interface ISupportMessageRequest {
  category: TSupportCategory;
  // 2 000 caractères au plus (après suppression des espaces)
  message: string;
  // Chemin seulement: le back retire de toute façon les paramètres et le fragment
  pagePath?: string;
}

export interface ISupportMessageResponse {
  id: string;
  receivedAt: string;
}
