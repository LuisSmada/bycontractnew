import { describe, expect, it } from "vitest";
import { computePageLayout } from "./pageLayout";

const block = (height: number) => ({
  height,
  marginTop: 0,
  marginBottom: 0,
  isPageBreak: false,
});
const pageBreak = { ...block(0), isPageBreak: true };

describe("computePageLayout", () => {
  it("passe à la page suivante quand un bloc ne tient plus", () => {
    const layout = computePageLayout([block(60), block(30), block(20)], 100);
    expect(layout.breaks).toEqual([{ index: 2, fill: 10, manual: false }]);
    expect(layout.lastPageFill).toBe(80);
  });

  it("complète la page en cours au saut de page", () => {
    const layout = computePageLayout([block(30), pageBreak, block(20)], 100);
    expect(layout.breaks).toEqual([{ index: 1, fill: 70, manual: true }]);
    expect(layout.lastPageFill).toBe(80);
  });

  it("ne crée pas de page vide pour un saut placé après une page pleine", () => {
    const layout = computePageLayout([block(100), pageBreak, block(20)], 100);
    expect(layout.breaks).toEqual([{ index: 1, fill: 0, manual: true }]);
  });

  it("compte les marges entre blocs, pas en haut de page", () => {
    const spaced = { ...block(40), marginTop: 30, marginBottom: 10 };
    expect(computePageLayout([spaced, spaced], 100).breaks).toHaveLength(1);
  });
});
