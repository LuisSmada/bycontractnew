import { describe, expect, it } from "vitest";
import { getPageItems } from "./pagination";

describe("getPageItems", () => {
  it("affiche toutes les pages quand il y en a peu", () => {
    expect(getPageItems(2, 4)).toEqual([1, 2, 3, 4]);
  });

  it("remplace les trous par des points de suspension", () => {
    expect(getPageItems(1, 12)).toEqual([1, 2, "...", 12]);
    expect(getPageItems(6, 12)).toEqual([1, "...", 5, 6, 7, "...", 12]);
    expect(getPageItems(12, 12)).toEqual([1, "...", 11, 12]);
  });
});
