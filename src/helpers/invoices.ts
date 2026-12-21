import { ISubscriptionInvoiceResponse } from "../types/apiResponseType";

export const INVOICES_PER_PAGE = 5;

// Les plus récentes d'abord, sans dépendre de l'ordre renvoyé par le back
export const sortInvoicesByDateDesc = (
  invoices: ISubscriptionInvoiceResponse[],
): ISubscriptionInvoiceResponse[] =>
  [...invoices].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

export const getTotalPages = (count: number, perPage: number): number =>
  Math.max(1, Math.ceil(count / perPage));

// Page demandée ramenée dans les bornes (ex: la liste a rétréci entre-temps)
export const clampPage = (page: number, totalPages: number): number =>
  Math.min(Math.max(1, page), totalPages);

export const getPageSlice = <T>(
  items: T[],
  page: number,
  perPage: number,
): T[] => items.slice((page - 1) * perPage, page * perPage);
