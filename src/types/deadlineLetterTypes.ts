import { EContractStatus } from "../model/entities";
import { ISigner, ISignatureRequestResponse } from "./apiResponseType";

// ------------------ÉCHÉANCES (API)------------------------//

export type TDeadlineApiType =
  "EXPIRATION" | "RENEWAL" | "NOTICE_PERIOD" | "CUSTOM";

export type TDeadlineApiUrgency = "OVERDUE" | "URGENT" | "UPCOMING" | "LATER";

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
  status: "OPEN" | "DONE" | "DISMISSED";
  completedAt: string | null;
  assignee: { id: string; firstName: string; lastName: string } | null;
  // Null si l'échéance n'est plus ouverte
  daysLeft: number | null;
  urgency: TDeadlineApiUrgency | null;
  // Valeur du contrat en euros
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

export interface IDeadlineSummaryResponse {
  overdue: number;
  urgent: number;
  upcoming: number;
  totalOpen: number;
  next: IDeadlineResponse | null;
  amountAtStake: IAmountAtStake;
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
  createdAt: string;
  modifiedAt: string;
}
