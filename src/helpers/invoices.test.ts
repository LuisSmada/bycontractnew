import { describe, expect, it } from "vitest";
import { ISubscriptionInvoiceResponse } from "../types/apiResponseType";
import {
  clampPage,
  getPageSlice,
  getTotalPages,
  sortInvoicesByDateDesc,
} from "./invoices";

const invoice = (id: string, date: string) =>
  ({ id, date }) as ISubscriptionInvoiceResponse;

describe("sortInvoicesByDateDesc", () => {
  it("place les plus récentes en premier sans modifier la liste d'origine", () => {
    const source = [
      invoice("a", "2026-01-10"),
      invoice("c", "2026-03-10"),
      invoice("b", "2026-02-10"),
    ];
    expect(sortInvoicesByDateDesc(source).map((i) => i.id)).toEqual([
      "c",
      "b",
      "a",
    ]);
    expect(source.map((i) => i.id)).toEqual(["a", "c", "b"]);
  });
});

describe("pagination des factures", () => {
  const items = Array.from({ length: 12 }, (_, i) => i + 1);

  it("découpe par pages de 5", () => {
    expect(getTotalPages(12, 5)).toBe(3);
    expect(getTotalPages(0, 5)).toBe(1);
    expect(getPageSlice(items, 1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageSlice(items, 3, 5)).toEqual([11, 12]);
  });

  it("ramène une page hors bornes dans la plage valide", () => {
    expect(clampPage(5, 3)).toBe(3);
    expect(clampPage(0, 3)).toBe(1);
  });
});
