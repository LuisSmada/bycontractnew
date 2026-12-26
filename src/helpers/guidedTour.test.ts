import { beforeEach, describe, expect, it } from "vitest";
import {
  computeCardPosition,
  isTourCompleted,
  markTourCompleted,
} from "./guidedTour";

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
