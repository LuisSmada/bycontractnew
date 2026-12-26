import { beforeEach, describe, expect, it } from "vitest";
import {
  computeCardPosition,
  isTourCompleted,
  markTourCompleted,
  shouldAutoStartTour,
  shouldReportTourResult,
} from "./guidedTour";
import { EOnboardingTourStatus } from "../types/apiResponseType";

const card = { width: 300, height: 160 };
const viewport = { width: 1200, height: 800 };

describe("computeCardPosition", () => {
  it("centre la carte sans cible", () => {
    expect(computeCardPosition(null, card, viewport, "bottom")).toEqual({
      top: 320,
      left: 450,
    });
  });

  it("place la carte à droite de la cible", () => {
    const target = { top: 200, left: 10, width: 60, height: 60 };
    const { left, top } = computeCardPosition(target, card, viewport, "right");
    expect(left).toBe(84);
    expect(top).toBe(150);
  });

  it("garde la carte dans la fenêtre", () => {
    const target = { top: 780, left: 1180, width: 40, height: 20 };
    const { left, top } = computeCardPosition(target, card, viewport, "bottom");
    expect(left).toBe(1200 - 300 - 12);
    expect(top).toBe(800 - 160 - 12);
  });
});

describe("suivi de la visite", () => {
  beforeEach(() => window.localStorage.clear());

  it("mémorise la fin de la visite par utilisateur", () => {
    expect(isTourCompleted("u1")).toBe(false);
    markTourCompleted("u1");
    expect(isTourCompleted("u1")).toBe(true);
    expect(isTourCompleted("u2")).toBe(false);
  });
});

describe("statut de la visite côté compte", () => {
  beforeEach(() => window.localStorage.clear());

  it("ne démarre que pour un compte en attente", () => {
    expect(shouldAutoStartTour(EOnboardingTourStatus.PENDING, "u1")).toBe(true);
    expect(shouldAutoStartTour(EOnboardingTourStatus.COMPLETED, "u1")).toBe(
      false,
    );
    expect(shouldAutoStartTour(EOnboardingTourStatus.SKIPPED, "u1")).toBe(
      false,
    );
  });

  it("ne relance pas la visite si l'enregistrement a échoué", () => {
    markTourCompleted("u1");
    expect(shouldAutoStartTour(EOnboardingTourStatus.PENDING, "u1")).toBe(
      false,
    );
  });

  it("n'écrase pas un statut déjà enregistré par une visite relancée", () => {
    const { COMPLETED, SKIPPED, PENDING } = EOnboardingTourStatus;
    expect(shouldReportTourResult(PENDING, SKIPPED)).toBe(true);
    expect(shouldReportTourResult(SKIPPED, COMPLETED)).toBe(true);
    expect(shouldReportTourResult(COMPLETED, SKIPPED)).toBe(false);
    expect(shouldReportTourResult(COMPLETED, COMPLETED)).toBe(false);
  });
});
