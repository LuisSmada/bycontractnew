// Devises gérées: France, Royaume-Uni, États-Unis, Canada, Australie, Suisse.
// `tax` donne le vocabulaire du pays pour un montant hors taxe: « HT » n'existe
// qu'en France, ailleurs on parle de TVA (VAT), de GST ou de taxes de vente.
export const SUPPORTED_CURRENCIES = [
  {
    code: "EUR",
    label: "Euro",
    country: "France",
    tax: { short: "HT", long: "hors taxes, TVA exclue" },
  },
  {
    code: "GBP",
    label: "Livre sterling",
    country: "Royaume-Uni",
    tax: { short: "hors TVA", long: "hors TVA britannique (VAT)" },
  },
  {
    code: "USD",
    label: "Dollar américain",
    country: "États-Unis",
    tax: {
      short: "avant taxes",
      long: "avant taxes de vente (sales tax), variables selon l'État",
    },
  },
  {
    code: "CAD",
    label: "Dollar canadien",
    country: "Canada",
    tax: {
      short: "avant taxes",
      long: "avant taxes (TPS, TVH, TVP ou TVQ selon la province)",
    },
  },
  {
    code: "AUD",
    label: "Dollar australien",
    country: "Australie",
    tax: {
      short: "hors GST",
      long: "hors GST (taxe sur les produits et services)",
    },
  },
  {
    code: "CHF",
    label: "Franc suisse",
    country: "Suisse",
    tax: { short: "hors TVA", long: "hors TVA suisse" },
  },
] as const;

export type TCurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export const DEFAULT_CURRENCY: TCurrencyCode = "EUR";

export const isSupportedCurrency = (
  code: string | null | undefined,
): code is TCurrencyCode =>
  SUPPORTED_CURRENCIES.some((currency) => currency.code === code);

// Un contrat sans devise (ancien contrat, ou back qui ne la renvoie pas encore) est en euros
export const normalizeCurrency = (
  code: string | null | undefined,
): TCurrencyCode => {
  const upper = code?.toUpperCase();
  return isSupportedCurrency(upper) ? upper : DEFAULT_CURRENCY;
};

export const getCurrencyInfo = (code: string | null | undefined) =>
  SUPPORTED_CURRENCIES.find((c) => c.code === normalizeCurrency(code)) ??
  SUPPORTED_CURRENCIES[0];

// Format français: « 1 500,00 € », « 1 500,00 £ », « 1 500,00 $US », « 1 500,00 $CA »
export const formatMoney = (
  amount: number,
  currency: string | null | undefined,
  maximumFractionDigits?: number,
): string => {
  const code = normalizeCurrency(currency);
  const formatted = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: code,
    ...(maximumFractionDigits !== undefined ? { maximumFractionDigits } : {}),
  }).format(amount);
  // Le format français écrit « £GB »: le symbole seul est plus lisible
  return code === "GBP" ? formatted.replace("£GB", "£") : formatted;
};

export const getCurrencySymbol = (code: string | null | undefined): string =>
  new Intl.NumberFormat("en", {
    style: "currency",
    currency: normalizeCurrency(code),
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? normalizeCurrency(code);

export interface IStakeByCurrency {
  currency: string;
  overdue: number;
  urgent: number;
  upcoming: number;
  total: number;
}

// Totaux « en jeu » par devise. Un back sans ventilation (ancien) ne renvoie que
// des euros: on le présente comme tel.
export const getStakesByCurrency = (summary: {
  amountAtStake: Omit<IStakeByCurrency, "currency">;
  amountAtStakeByCurrency?: IStakeByCurrency[];
}): IStakeByCurrency[] =>
  summary.amountAtStakeByCurrency ?? [
    { currency: DEFAULT_CURRENCY, ...summary.amountAtStake },
  ];

// Somme de plusieurs catégories (ex: en retard + urgent), un montant par devise
export const sumStakes = (
  stakes: IStakeByCurrency[],
  keys: ("overdue" | "urgent" | "upcoming" | "total")[],
): IAmountByCurrency[] =>
  stakes
    .map((stake) => ({
      currency: stake.currency,
      amount: keys.reduce((sum, key) => sum + (stake[key] ?? 0), 0),
    }))
    .filter((entry) => entry.amount > 0);

export interface IAmountByCurrency {
  currency: string;
  amount: number;
}

// Des montants en devises différentes ne s'additionnent pas: un total par devise,
// dans l'ordre des devises gérées, sans les totaux nuls.
export const sumByCurrency = (
  items: { amount: number; currency?: string | null }[],
): IAmountByCurrency[] => {
  const totals = new Map<TCurrencyCode, number>();
  for (const item of items) {
    const currency = normalizeCurrency(item.currency);
    totals.set(currency, (totals.get(currency) ?? 0) + (item.amount || 0));
  }
  return SUPPORTED_CURRENCIES.map((c) => ({
    currency: c.code as string,
    amount: totals.get(c.code) ?? 0,
  })).filter((entry) => entry.amount !== 0);
};

// « 125 000 € + 8 000 £GB ». Sans montant: 0 dans la devise par défaut.
export const formatMoneyTotals = (
  totals: IAmountByCurrency[],
  maximumFractionDigits?: number,
): string =>
  totals.length === 0
    ? formatMoney(0, DEFAULT_CURRENCY, maximumFractionDigits)
    : totals
        .map((entry) =>
          formatMoney(entry.amount, entry.currency, maximumFractionDigits),
        )
        .join(" + ");
