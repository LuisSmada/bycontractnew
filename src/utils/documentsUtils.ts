import {
  EContractsListTabs,
  EContractStatus,
  ETemplateStatus,
  TDocumentStatus,
  TTableDocumentType,
} from "../model/entities";

export const traductContractStatus = (status: TDocumentStatus): string => {
  switch (status) {
    case EContractStatus.DRAFT:
      return "Brouillon";
    case EContractStatus.IN_REVIEW:
      return "En relecture";
    case EContractStatus.AWAITING_SIGNATURE:
      return "À signer";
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

// Seuls ces statuts permettent d'envoyer le contrat en signature électronique
export const canBeSentForSignature = (status: TDocumentStatus): boolean =>
  status === EContractStatus.DRAFT ||
  status === EContractStatus.IN_REVIEW ||
  status === EContractStatus.AWAITING_SIGNATURE;

// La suppression n'est possible que tant que le contrat n'a pas été signé
export const canBeDeleted = (status: TDocumentStatus): boolean =>
  canBeSentForSignature(status);

export const isContractEnded = (status: TDocumentStatus): boolean =>
  status === EContractStatus.EXPIRED || status === EContractStatus.TERMINATED;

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
    case EContractStatus.IN_REVIEW:
      return {
        tabClass: EContractsListTabs.DRAFT,
        color: "bg-violet-100 text-violet-700",
      };
    case EContractStatus.AWAITING_SIGNATURE:
      return {
        tabClass: EContractsListTabs.AWAITING_SIGNATURE,
        color: "bg-amber-100 text-amber-700",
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
