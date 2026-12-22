import { ISignatureRequestResponse } from "./apiResponseType";

// ------------------AVENANTS------------------------//

// SIGNED = signé mais pas encore en vigueur (date d'effet future, ou contrat non
// modifiable); APPLIED = conditions appliquées au contrat. Tout autre statut est
// traité comme figé.
export type TAmendmentStatus =
  "DRAFT" | "AWAITING_SIGNATURE" | "SIGNED" | "APPLIED" | (string & {});

export type TAmendmentField =
  | "expirationDate"
  | "value"
  | "noticePeriodDays"
  | "autoRenew"
  | "renewalPeriodMonths"
  | (string & {});

export interface IAmendmentChange {
  field: TAmendmentField;
  label: string;
  before: string | number | boolean | null;
  after: string | number | boolean | null;
}

// Conditions proposées: un champ absent ou null = inchangé
export interface IAmendmentTermsRequest {
  summary?: string | null;
  // YYYY-MM-DD
  effectiveDate?: string | null;
  expirationDate?: string | null;
  value?: number | null;
  noticePeriodDays?: number | null;
  autoRenew?: boolean | null;
  renewalPeriodMonths?: number | null;
}

export interface ICreateAmendmentRequest extends IAmendmentTermsRequest {
  title?: string;
  // Échéance à laquelle répond l'avenant (ouverte, du même contrat)
  deadlineId?: string;
}

// Brouillon seulement. Sans bodyJson ni bodyText, le texte est régénéré;
// avec l'un des deux, le texte fourni est conservé tel quel.
export interface IUpdateAmendmentRequest extends IAmendmentTermsRequest {
  title?: string;
  bodyJson?: object;
  bodyText?: string;
}

export interface IAmendmentResponse {
  id: string;
  contractId: string;
  contractName: string;
  number: number;
  status: TAmendmentStatus;
  title: string;
  summary: string | null;
  effectiveDate: string | null;
  // Brouillon: différence avec l'état actuel du contrat. Appliqué: changements réellement appliqués.
  changes: IAmendmentChange[];
  bodyJson: object;
  bodyText: string;
  hasSignedPdf: boolean;
  signedAt: string | null;
  appliedAt: string | null;
  signature: ISignatureRequestResponse | null;
  // Échéance liée, ou null
  deadlineId: string | null;
  warnings: string[];
  // Mention légale à afficher avec l'avenant (modèle indicatif)
  disclaimer?: string;
  createdAt: string;
  modifiedAt: string;
}

export interface IUploadSignedAmendmentRequest {
  id: string;
  file: File;
  // YYYY-MM-DD, jamais dans le futur
  signedAt?: string;
}

export interface IContractVersionTerms {
  expirationDate: string | null;
  value: number | null;
  // Devise du contrat (un avenant ne la change pas)
  currency?: string | null;
  noticePeriodDays: number | null;
  autoRenew: boolean | null;
  renewalPeriodMonths: number | null;
}

export interface IContractVersion {
  // 0 = contrat initial, puis numéro de l'avenant
  version: number;
  label: string;
  amendmentId: string | null;
  effectiveDate: string | null;
  appliedAt: string | null;
  current: boolean;
  terms: IContractVersionTerms;
  // Vide pour la version 0
  changes: IAmendmentChange[];
}
