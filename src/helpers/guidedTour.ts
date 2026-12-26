import { IGuidedTourStep, TTourPlacement } from "../model/entities";
import { EOnboardingTourStatus } from "../types/apiResponseType";

interface IBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ISize {
  width: number;
  height: number;
}

export const TOUR_ORIGIN_PATH = "/fr/dashboard";

export const TOUR_STEPS: IGuidedTourStep[] = [
  {
    id: "welcome",
    title: "Bienvenue sur BYCONTRACT",
    body: "Une visite d'une minute pour découvrir l'essentiel : créer un contrat, le sauvegarder et suivre ses échéances. Vous pouvez la quitter à tout moment.",
    placement: "center",
  },
  {
    id: "create",
    title: "Créer un contrat",
    body: "Cliquez sur « Nouveau » : partez d'un document vierge ou d'un modèle déjà prêt.",
    target: "create-document",
    path: "/fr/contracts",
    placement: "bottom",
  },
  {
    id: "templates",
    title: "Vos modèles",
    body: "Gardez vos contrats types ici. Les champs variables se remplissent en quelques secondes à chaque nouveau contrat.",
    target: "sidebar-templates",
    path: "/fr/templates",
    placement: "right",
  },
  {
    id: "save",
    title: "Rédiger et sauvegarder",
    body: "Donnez un titre à votre document, rédigez-le, puis sauvegardez. Le bouton s'active dès que vous modifiez le contenu.",
    target: "editor-save",
    path: "/fr/contracts/new/contract",
    placement: "bottom",
  },
  {
    id: "deadlines",
    title: "Ne ratez plus une échéance",
    body: "Les expirations, préavis et renouvellements de vos contrats sont suivis ici, avec des rappels par e-mail.",
    target: "sidebar-delay",
    path: "/fr/deadlines",
    placement: "right",
  },
  {
    id: "restart",
    title: "C'est à vous",
    body: "Vous pouvez relancer cette visite à tout moment depuis ce bouton. Le bouton « Aide » juste en dessous vous met en relation avec le support.",
    target: "sidebar-tour",
    placement: "right",
  },
];

const storageKey = (userId: string): string =>
  `bycontract.guidedTour.v1.${userId}`;

export const isTourCompleted = (userId: string): boolean => {
  try {
    return window.localStorage.getItem(storageKey(userId)) === "done";
  } catch {
    // Stockage indisponible (navigation privée): on ne relance pas la visite à chaque page
    return true;
  }
};

export const markTourCompleted = (userId: string): void => {
  try {
    window.localStorage.setItem(storageKey(userId), "done");
  } catch {
    // Sans stockage, la visite restera disponible via le bouton Visite
  }
};

// Le statut du compte fait foi; le suivi local évite de relancer la visite si l'enregistrement a échoué
export const shouldAutoStartTour = (
  status: EOnboardingTourStatus | undefined,
  userId: string,
): boolean =>
  (status === undefined || status === EOnboardingTourStatus.PENDING) &&
  !isTourCompleted(userId);

// Une visite relancée à la main ne doit pas écraser un statut déjà enregistré
export const shouldReportTourResult = (
  current: EOnboardingTourStatus | undefined,
  result: EOnboardingTourStatus.COMPLETED | EOnboardingTourStatus.SKIPPED,
): boolean =>
  current === undefined ||
  current === EOnboardingTourStatus.PENDING ||
  (current === EOnboardingTourStatus.SKIPPED &&
    result === EOnboardingTourStatus.COMPLETED);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

// Position de la carte à côté de l'élément ciblé, ramenée dans la fenêtre
export const computeCardPosition = (
  target: IBox | null,
  card: ISize,
  viewport: ISize,
  placement: TTourPlacement,
  gap = 14,
  margin = 12,
): { top: number; left: number } => {
  if (!target || placement === "center") {
    return {
      top: Math.max(margin, (viewport.height - card.height) / 2),
      left: Math.max(margin, (viewport.width - card.width) / 2),
    };
  }

  const centeredLeft = target.left + target.width / 2 - card.width / 2;
  const centeredTop = target.top + target.height / 2 - card.height / 2;

  let top: number;
  let left: number;
  switch (placement) {
    case "right":
      top = centeredTop;
      left = target.left + target.width + gap;
      break;
    case "left":
      top = centeredTop;
      left = target.left - card.width - gap;
      break;
    case "top":
      top = target.top - card.height - gap;
      left = centeredLeft;
      break;
    default:
      top = target.top + target.height + gap;
      left = centeredLeft;
  }

  return {
    top: clamp(top, margin, viewport.height - card.height - margin),
    left: clamp(left, margin, viewport.width - card.width - margin),
  };
};
