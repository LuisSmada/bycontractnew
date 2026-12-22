import { describe, expect, it } from "vitest";
import {
  formatMoney,
  formatMoneyTotals,
  getCurrencyInfo,
  getCurrencySymbol,
  normalizeCurrency,
  sumByCurrency,
} from "./currency";

// Intl sépare les milliers et le symbole par des espaces insécables
const plain = (text: string) => text.replace(/\s/g, " ");

describe("normalizeCurrency", () => {
  it("garde une devise gérée et ramène le reste à l'euro", () => {
    expect(normalizeCurrency("gbp")).toBe("GBP");
    expect(normalizeCurrency("AUD")).toBe("AUD");
    expect(normalizeCurrency("chf")).toBe("CHF");
    expect(normalizeCurrency("JPY")).toBe("EUR");
    expect(normalizeCurrency(null)).toBe("EUR");
    expect(normalizeCurrency(undefined)).toBe("EUR");
  });
});

describe("vocabulaire de taxe par pays", () => {
  it("n'emploie « HT » qu'en France", () => {
    expect(getCurrencyInfo("EUR").tax.short).toBe("HT");
    expect(getCurrencyInfo("GBP").tax.short).toBe("hors TVA");
    expect(getCurrencyInfo("USD").tax.short).toBe("avant taxes");
    expect(getCurrencyInfo("CAD").tax.long).toContain("TPS");
    expect(getCurrencyInfo("AUD").tax.short).toBe("hors GST");
    expect(getCurrencyInfo("CHF").tax.short).toBe("hors TVA");
    expect(getCurrencyInfo("JPY").country).toBe("France");
  });
});

describe("formatMoney", () => {
  it("distingue les dollars et les livres par pays", () => {
    expect(plain(formatMoney(1500, "EUR"))).toBe("1 500,00 €");
    expect(plain(formatMoney(1500, "GBP"))).toBe("1 500,00 £");
    expect(plain(formatMoney(1500, "USD"))).toContain("$");
    expect(plain(formatMoney(1500, "CAD"))).toContain("CA");
    expect(plain(formatMoney(1500, "AUD"))).toContain("AU");
    expect(plain(formatMoney(1500, "CHF"))).toContain("CHF");
    expect(plain(formatMoney(1500, "EUR", 0))).toBe("1 500 €");
  });

  it("donne le symbole saisi devant le montant", () => {
    expect(getCurrencySymbol("EUR")).toBe("€");
    expect(getCurrencySymbol("GBP")).toBe("£");
    expect(getCurrencySymbol("USD")).toBe("$");
  });
});

describe("sumByCurrency", () => {
  it("additionne séparément chaque devise sans jamais les mélanger", () => {
    const totals = sumByCurrency([
      { amount: 1000, currency: "EUR" },
      { amount: 500 },
      { amount: 200, currency: "GBP" },
      { amount: 0, currency: "USD" },
    ]);

    expect(totals).toEqual([
      { currency: "EUR", amount: 1500 },
      { currency: "GBP", amount: 200 },
    ]);
  });

  it("affiche un total par devise, ou zéro en euros", () => {
    expect(
      plain(
        formatMoneyTotals(
          [
            { currency: "EUR", amount: 125000 },
            { currency: "GBP", amount: 8000 },
          ],
          0,
        ),
      ),
    ).toBe("125 000 € + 8 000 £");
    expect(plain(formatMoneyTotals([], 0))).toBe("0 €");
  });
});
