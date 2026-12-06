import { EContractStatus } from "../model/entities";
import {
  IDeadlineResponse,
  TDeadlineOutcome,
  TDeadlineStatus,
  TDeadlineWorkflowState,
} from "../types/deadlineLetterTypes";

export const OUTCOME_LABELS: Record<TDeadlineOutcome, string> = {
  NOT_RENEWED: "Non reconduit",
  RENEGOTIATED: "Renégocié",
  RENEWED: "Reconduit",
  TERMINATED: "Résilié",
  OTHER: "Autre",
  NOT_APPLICABLE: "Sans objet",
  AUTO_RENEWED: "Reconduit tacitement (préavis non traité)",
  CONTRACT_ENDED: "Contrat terminé",
};

export interface IOutcomeChoice {
  value: TDeadlineOutcome;
  label: string;
  hint: string;
}

// Résultats qu'un utilisateur peut poser (les autres sont réservés au système)
export const DONE_OUTCOME_CHOICES: IOutcomeChoice[] = [
  {
    value: "NOT_RENEWED",
    label: "Non reconduit",
    hint: "Le contrat ne sera pas reconduit (lettre envoyée, accord du tiers...).",
  },
  {
    value: "RENEGOTIATED",
    label: "Renégocié",
    hint: "Les conditions ont été renégociées (avenant signé).",
  },
  {
    value: "RENEWED",
    label: "Reconduit",
    hint: "Vous avez choisi de laisser le contrat se reconduire.",
  },
  {
    value: "TERMINATED",
    label: "Résilié",
    hint: "Le contrat est résilié (lettre de résiliation).",
  },
  { value: "OTHER", label: "Autre", hint: "Traitée d'une autre façon." },
];

export const DISMISS_OUTCOME_CHOICES: IOutcomeChoice[] = [
  {
    value: "NOT_APPLICABLE",
    label: "Sans objet",
    hint: "Cette échéance ne vous concerne pas.",
  },
  { value: "OTHER", label: "Autre", hint: "Ignorée pour une autre raison." },
];

export const WORKFLOW_BADGES: Record<
  TDeadlineWorkflowState,
  { label: string; className: string }
> = {
  TO_HANDLE: { label: "À traiter", className: "bg-rose-50 text-rose-700" },
  LETTER_DRAFT: {
    label: "Lettre en brouillon",
    className: "bg-ui-brand/10 text-ui-brandHover",
  },
  LETTER_AWAITING_SIGNATURE: {
    label: "Lettre en attente de signature",
    className: "bg-amber-100 text-amber-700",
  },
  LETTER_SIGNED: {
    label: "Lettre signée : à envoyer",
    className: "bg-emerald-100 text-emerald-700",
  },
  LETTER_SENT: {
    label: "Lettre envoyée hors délai",
    className: "bg-amber-100 text-amber-700",
  },
  AMENDMENT_DRAFT: {
    label: "Avenant en brouillon",
    className: "bg-ui-brand/10 text-ui-brandHover",
  },
  AMENDMENT_AWAITING_SIGNATURE: {
    label: "Avenant en attente de signature",
    className: "bg-amber-100 text-amber-700",
  },
  AMENDMENT_SIGNED: {
    label: "Avenant signé",
    className: "bg-emerald-100 text-emerald-700",
  },
  CLOSED: {
    label: "Clôturée",
    className: "bg-ui-separator text-ui-text/80",
  },
};

export const isOpen = (deadline: { status: TDeadlineStatus }): boolean =>
  deadline.status === "OPEN";

// Clôturée par le système: aucune modification ni réouverture possible
export const isSystemClosed = (
  deadline: Pick<IDeadlineResponse, "status" | "completedBy">,
): boolean => deadline.status !== "OPEN" && deadline.completedBy === null;

// Seule une clôture manuelle peut être rouverte
export const canReopen = (
  deadline: Pick<IDeadlineResponse, "status" | "completedBy">,
): boolean => deadline.status !== "OPEN" && deadline.completedBy !== null;

// Lettre et avenant se préparent pour une reconduction ou un préavis d'un
// contrat signé ou actif, tant que rien n'a été engagé.
export const canPrepareDocuments = (
  deadline: Pick<
    IDeadlineResponse,
    "status" | "type" | "contractStatus" | "workflowState"
  >,
): boolean =>
  deadline.status === "OPEN" &&
  deadline.workflowState === "TO_HANDLE" &&
  (deadline.type === "RENEWAL" || deadline.type === "NOTICE_PERIOD") &&
  (deadline.contractStatus === EContractStatus.SIGNED ||
    deadline.contractStatus === EContractStatus.ACTIVE);

// Résultat proposé par défaut à la clôture, d'après le document signé
export const suggestOutcome = (
  deadline: Pick<IDeadlineResponse, "workflowState" | "letter">,
): TDeadlineOutcome => {
  if (deadline.workflowState === "AMENDMENT_SIGNED") {
    return "RENEGOTIATED";
  }
  if (
    (deadline.workflowState === "LETTER_SIGNED" ||
      deadline.workflowState === "LETTER_SENT") &&
    deadline.letter?.kind === "TERMINATION"
  ) {
    return "TERMINATED";
  }
  return "NOT_RENEWED";
};

// Lettre signée: la prochaine étape est de confirmer son envoi
export const canConfirmLetterSent = (
  deadline: Pick<IDeadlineResponse, "status" | "workflowState" | "letter">,
): boolean =>
  deadline.status === "OPEN" &&
  deadline.workflowState === "LETTER_SIGNED" &&
  deadline.letter !== null;

// Lettre envoyée mais échéance restée ouverte (envoi hors délai): clôture manuelle
export const isLateSentLetter = (
  deadline: Pick<IDeadlineResponse, "status" | "workflowState">,
): boolean =>
  deadline.status === "OPEN" && deadline.workflowState === "LETTER_SENT";

// Document en cours à ouvrir depuis la ligne
export const getLinkedDocument = (
  deadline: Pick<IDeadlineResponse, "status" | "letter" | "amendment">,
): { href: string; label: string } | null => {
  if (deadline.status !== "OPEN") {
    return null;
  }
  if (deadline.amendment) {
    return {
      href: `/fr/amendments/${deadline.amendment.id}`,
      label: "Ouvrir l'avenant",
    };
  }
  if (deadline.letter) {
    return {
      href: `/fr/letters/${deadline.letter.id}`,
      label: "Ouvrir la lettre",
    };
  }
  return null;
};
