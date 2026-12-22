import { EContractStatus } from "../model/entities";
import { ISigner, ISignatureRequestResponse } from "./apiResponseType";

// ------------------ÉCHÉANCES (API)------------------------//

export type TDeadlineApiType =
  "EXPIRATION" | "RENEWAL" | "NOTICE_PERIOD" | "CUSTOM";

export type TDeadlineApiUrgency = "OVERDUE" | "URGENT" | "UPCOMING" | "LATER";

export type TDeadlineStatus = "OPEN" | "DONE" | "DISMISSED";

// Posés par l'utilisateur: NOT_RENEWED, RENEGOTIATED, RENEWED, TERMINATED, OTHER (DONE)
// et NOT_APPLICABLE, OTHER (DISMISSED). AUTO_RENEWED et CONTRACT_ENDED sont
// réservés au système; NOT_APPLICABLE peut aussi être posé par le système.
export type TDeadlineOutcome =
  | "NOT_RENEWED"
  | "RENEGOTIATED"
  | "RENEWED"
  | "TERMINATED"
  | "OTHER"
  | "NOT_APPLICABLE"
  | "AUTO_RENEWED"
  | "CONTRACT_ENDED";

// Suit le dernier document lié à l'échéance (lettre ou avenant)
export type TDeadlineWorkflowState =
  | "TO_HANDLE"
  | "LETTER_DRAFT"
  | "LETTER_AWAITING_SIGNATURE"
  | "LETTER_SIGNED"
  // Lettre envoyée mais échéance restée ouverte: l'envoi est hors délai
  | "LETTER_SENT"
  | "AMENDMENT_DRAFT"
  | "AMENDMENT_AWAITING_SIGNATURE"
  | "AMENDMENT_SIGNED"
  | "CLOSED";

export interface IDeadlineResponse {
  id: string;
  contractId: string;
  contractName: string;
  contractStatus: EContractStatus;
  party: { type: "COMPANY" | "INDIVIDUAL"; id: string; name: string } | null;
  title: string;
  type: TDeadlineApiType;
  source: "SYSTEM" | "USER";
  // YYYY-MM-DD
  dueDate: string;
  reminderDate: string | null;
  status: TDeadlineStatus;
  outcome: TDeadlineOutcome | null;
  outcomeNote: string | null;
  completedAt: string | null;
  // Null si l'échéance est ouverte ou clôturée par le système
  completedBy: { id: string; firstName: string; lastName: string } | null;
  workflowState: TDeadlineWorkflowState;
  letter: { id: string; status: string; kind: string } | null;
  amendment: { id: string; status: string } | null;
  assignee: { id: string; firstName: string; lastName: string } | null;
  // Null si l'échéance n'est plus ouverte
  daysLeft: number | null;
  urgency: TDeadlineApiUrgency | null;
  // Devise du contrat (absente = EUR)
  currency?: string | null;
  // Valeur du contrat, dans sa devise
  contractValue: number | null;
  // Valeur du contrat pour une échéance ouverte RENEWAL ou NOTICE_PERIOD, sinon null
  amountAtStake: number | null;
  createdAt: string;
  modifiedAt: string;
}

export interface IAmountAtStake {
  overdue: number;
  urgent: number;
  upcoming: number;
  total: number;
}

export interface IAmountAtStakeByCurrency extends IAmountAtStake {
  currency: string;
}

export interface IDeadlineSummaryResponse {
  overdue: number;
  urgent: number;
  upcoming: number;
  totalOpen: number;
  next: IDeadlineResponse | null;
  // Anciens totaux (euros seulement, ou toutes devises confondues sur un vieux back)
  amountAtStake: IAmountAtStake;
  // Un total par devise: à préférer quand il est présent
  amountAtStakeByCurrency?: IAmountAtStakeByCurrency[];
}

// ------------------CALENDRIER------------------------//

export interface ICalendarFeedStatus {
  enabled: boolean;
}

// L'URL n'est renvoyée qu'à la création: un nouvel appel invalide l'ancienne
export interface ICalendarFeedCreated {
  enabled: true;
  url: string;
  webcalUrl: string;
}

// ------------------LETTRES------------------------//

export enum ELetterKind {
  NON_RENEWAL = "NON_RENEWAL",
  TERMINATION = "TERMINATION",
}

export enum ELetterStatus {
  DRAFT = "DRAFT",
  AWAITING_SIGNATURE = "AWAITING_SIGNATURE",
  SIGNED = "SIGNED",
  // Envoi confirmé par l'utilisateur (date et mode)
  SENT = "SENT",
}

export enum ESendingMethod {
  REGISTERED_LETTER = "REGISTERED_LETTER",
  REGISTERED_EMAIL = "REGISTERED_EMAIL",
  EMAIL = "EMAIL",
  HAND_DELIVERED = "HAND_DELIVERED",
}

// Seul `kind` est obligatoire
export interface ICreateLetterRequest {
  kind: ELetterKind;
  letterDate?: string;
  // Résiliation uniquement
  terminationDate?: string;
  senderName?: string;
  senderAddress?: string;
  recipientAddress?: string;
  place?: string;
  sendingMethod?: ESendingMethod;
  // Résiliation uniquement
  reason?: string;
  // Échéance à laquelle répond la lettre (ouverte, du même contrat)
  deadlineId?: string;
}

// Modifiable tant que la lettre est en brouillon
export interface IUpdateLetterRequest {
  title: string;
  bodyJson: object;
  bodyText: string;
}

// Cosignataires facultatifs (4 au plus): l'utilisateur signe toujours
export interface ISendLetterSignatureRequest {
  signers?: ISigner[];
}

export interface ILetterResponse {
  id: string;
  contractId: string;
  contractName: string;
  kind: ELetterKind;
  status: ELetterStatus;
  title: string;
  bodyJson: object;
  bodyText: string;
  letterDate: string | null;
  noticeDeadline: string | null;
  daysUntilNoticeDeadline: number | null;
  endDate: string | null;
  // À afficher avant l'envoi
  warnings: string[];
  // À afficher toujours
  disclaimer: string;
  hasSignedPdf: boolean;
  signature: ISignatureRequestResponse | null;
  // Échéance liée, ou null
  deadlineId: string | null;
  // Renseignés une fois l'envoi confirmé (POST /letters/{id}/sent), sinon null
  sentAt: string | null;
  sentMethod: ESendingMethod | null;
  createdAt: string;
  modifiedAt: string;
}

// POST /letters/{id}/sent
export interface IMarkLetterSentRequest {
  // YYYY-MM-DD, pas dans le futur
  sentAt: string;
  sentMethod: ESendingMethod;
}

// Les champs absents ne changent pas. title et dueDate ne sont modifiables que
// sur une échéance personnalisée (400 sur une échéance système).
export interface IUpdateDeadlineRequest {
  status?: TDeadlineStatus;
  outcome?: TDeadlineOutcome;
  outcomeNote?: string;
  title?: string;
  dueDate?: string;
  reminderDate?: string;
  assigneeId?: string;
}

// Filtres de GET /deadlines (défaut: OPEN)
export interface IDeadlinesQuery {
  // Liste séparée par des virgules, ou ALL
  status?: string;
  type?: TDeadlineApiType;
  urgency?: TDeadlineApiUrgency;
  contractId?: string;
}
