import {
  EContractsListTabs,
  EContractStatus,
  ETemplateStatus,
  TDocumentStatus,
  TTableDocumentType,
} from "../model/entities";
import { isFutureDate } from "../helpers/generic";

export const traductContractStatus = (status: TDocumentStatus): string => {
  switch (status) {
    case EContractStatus.DRAFT:
      return "Brouillon";
    case EContractStatus.AWAITING_SIGNATURE:
      return "Prêt à être signé";
    case EContractStatus.SIGNED:
      return "Signé";
    case EContractStatus.ACTIVE:
      return "Actif";
    case EContractStatus.TERMINATED:
      return "Résilié";
    case EContractStatus.EXPIRED:
      return "Expiré";
    case ETemplateStatus.ARCHIVED:
      return "Archivé";
    default:
      return "Brouillon";
  }
};

// Un contrat signé (ou arrivé à terme) ne doit plus jamais être modifié.
export const isContractLocked = (status: TDocumentStatus): boolean =>
  status === EContractStatus.SIGNED ||
  status === EContractStatus.ACTIVE ||
  status === EContractStatus.EXPIRED ||
  status === EContractStatus.TERMINATED;

// Seul un document final (statut « Prêt à être signé ») peut être envoyé en signature
// électronique: un brouillon doit d'abord être enregistré comme version finale.
export const canBeSentForSignature = (status: TDocumentStatus): boolean =>
  status === EContractStatus.AWAITING_SIGNATURE;

// La suppression n'est possible que tant que le contrat n'a pas été signé
export const canBeDeleted = (status: TDocumentStatus): boolean =>
  status === EContractStatus.DRAFT ||
  status === EContractStatus.AWAITING_SIGNATURE;

export const isContractEnded = (status: TDocumentStatus): boolean =>
  status === EContractStatus.EXPIRED || status === EContractStatus.TERMINATED;

// Un contrat expiré ou résilié est archivé d'office (le back pose `archived`, le
// front ne dépend pas de cette valeur): il ne peut jamais être désarchivé.
// Seul un brouillon abandonné peut l'être.
export const isContractArchived = (
  status: TDocumentStatus,
  archived: boolean,
): boolean => archived || isContractEnded(status);

export const canBeUnarchived = (
  status: TDocumentStatus,
  archived: boolean,
): boolean => archived && !isContractEnded(status);

// Fin programmée: le contrat reste en vigueur jusqu'à la date de fin annoncée,
// puis le back le résilie (le lendemain de cette date).
export const isTerminationScheduled = (
  status: TDocumentStatus,
  terminationDate: string | null | undefined,
  today: Date = new Date(),
): boolean =>
  (status === EContractStatus.SIGNED || status === EContractStatus.ACTIVE) &&
  isFutureDate(terminationDate, today);

// Le statut AWAITING_SIGNATURE couvre deux situations: le document est prêt
// (rien n'est parti) ou il a été envoyé en signature. Seule la demande de
// signature permet de les distinguer. `signatureStatus` vaut PENDING,
// DECLINED, EXPIRED, CANCELED, COMPLETED ou null (jamais envoyé).
export const getAwaitingSignatureBadge = (
  signatureStatus?: string | null,
): { label: string; color: string; isSent: boolean } => {
  switch (signatureStatus) {
    case "PENDING":
      return {
        label: "En attente de signature",
        color: "bg-amber-100 text-amber-700",
        isSent: true,
      };
    case "DECLINED":
      return {
        label: "Signature refusée",
        color: "bg-rose-100 text-rose-700",
        isSent: true,
      };
    case "EXPIRED":
      return {
        label: "Demande expirée",
        color: "bg-ui-separator text-ui-text/80",
        isSent: true,
      };
    // Transitoire: le contrat passe alors à SIGNED ou ACTIVE au prochain rechargement
    case "COMPLETED":
      return {
        label: "Signature terminée",
        color: "bg-emerald-100 text-emerald-700",
        isSent: true,
      };
    // null (jamais envoyé) ou CANCELED: le document est de nouveau prêt
    default:
      return {
        label: "Prêt à être signé",
        color: "bg-teal-100 text-teal-700",
        isSent: false,
      };
  }
};

export const sanitizeDocumentStatus = (
  status: TDocumentStatus,
  archived = false,
): { tabClass: EContractsListTabs; color: string } => {
  if (archived || status === ETemplateStatus.ARCHIVED) {
    return {
      tabClass: EContractsListTabs.ARCHIVED,
      color: "bg-ui-separator text-ui-text/80",
    };
  }

  switch (status) {
    case EContractStatus.AWAITING_SIGNATURE:
      return {
        tabClass: EContractsListTabs.AWAITING_SIGNATURE,
        color: getAwaitingSignatureBadge().color,
      };
    case EContractStatus.ACTIVE:
      return {
        tabClass: EContractsListTabs.ACTIVE,
        color: "bg-emerald-100 text-emerald-700",
      };
    case EContractStatus.SIGNED:
      return {
        tabClass: EContractsListTabs.ACTIVE,
        color: "bg-blue-100 text-blue-700",
      };
    case EContractStatus.TERMINATED:
    case EContractStatus.EXPIRED:
      return {
        tabClass: EContractsListTabs.ENDED,
        color: "bg-ui-separator text-ui-text/80",
      };
    case EContractStatus.DRAFT:
    default:
      return {
        tabClass: EContractsListTabs.DRAFT,
        color: "bg-ui-brand/10 text-ui-brandHover",
      };
  }
};

// "Tous" exclut les archivés; "À surveiller" est calculé à partir des échéances.
export const matchesDocumentTab = (
  document: TTableDocumentType,
  tab: EContractsListTabs | string,
): boolean => {
  switch (tab) {
    case EContractsListTabs.ALL:
      return document.class !== EContractsListTabs.ARCHIVED;
    case EContractsListTabs.RISK:
      return document.isAtRisk;
    default:
      return document.class === tab;
  }
};

// Seul un contrat signé ou actif, non archivé, peut être résilié. Un brouillon ou
// un contrat en attente de signature se supprime; un contrat expiré ou résilié
// est terminé pour de bon.
export const canBeTerminated = (
  status: TDocumentStatus,
  archived: boolean,
): boolean =>
  !archived &&
  (status === EContractStatus.SIGNED || status === EContractStatus.ACTIVE);

// Explication à donner quand la résiliation n'est pas possible (null: elle l'est,
// ou il n'y a rien à dire)
export const getTerminationNote = (
  status: TDocumentStatus,
  archived: boolean,
): string | null => {
  switch (status) {
    case EContractStatus.DRAFT:
      return "Ce contrat est un brouillon : il ne peut pas être résilié. Pour l'abandonner, supprimez-le depuis la liste des contrats.";
    case EContractStatus.AWAITING_SIGNATURE:
      return "Ce contrat n'est pas encore signé : il ne peut pas être résilié. Pour l'abandonner, annulez l'éventuelle demande de signature puis supprimez-le depuis la liste des contrats.";
    case EContractStatus.TERMINATED:
      return "Ce contrat est résilié et archivé. Cette décision est définitive : il ne peut plus être modifié, réactivé ni désarchivé.";
    case EContractStatus.EXPIRED:
      return "Ce contrat est expiré et archivé. Il ne peut plus être modifié, réactivé ni désarchivé.";
    default:
      return archived
        ? "Ce contrat est archivé : il ne peut plus être résilié."
        : null;
  }
};
