import {
  ELetterKind,
  ELetterStatus,
  ESendingMethod,
} from "@/src/types/deadlineLetterTypes";

export const LETTER_KIND_LABELS: Record<ELetterKind, string> = {
  [ELetterKind.NON_RENEWAL]: "Non-reconduction",
  [ELetterKind.TERMINATION]: "Résiliation",
};

export const SENDING_METHOD_LABELS: Record<ESendingMethod, string> = {
  [ESendingMethod.REGISTERED_LETTER]: "Lettre recommandée",
  [ESendingMethod.REGISTERED_EMAIL]: "Recommandé électronique",
  [ESendingMethod.EMAIL]: "Email",
  [ESendingMethod.HAND_DELIVERED]: "Remise en main propre",
};

export const LETTER_STATUS_LABELS: Record<
  ELetterStatus,
  { label: string; className: string }
> = {
  [ELetterStatus.DRAFT]: {
    label: "Brouillon",
    className: "bg-ui-brand/10 text-ui-brandHover",
  },
  [ELetterStatus.AWAITING_SIGNATURE]: {
    label: "En attente de signature",
    className: "bg-amber-100 text-amber-700",
  },
  [ELetterStatus.SIGNED]: {
    label: "Signée",
    className: "bg-emerald-100 text-emerald-700",
  },
  [ELetterStatus.SENT]: {
    label: "Envoyée",
    className: "bg-teal-100 text-teal-700",
  },
};
