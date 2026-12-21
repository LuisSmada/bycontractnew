"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Receipt,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  EInvoiceStatus,
  ISubscriptionInvoiceResponse,
} from "@/src/types/apiResponseType";
import { useGetInvoicesQuery } from "@/src/store/api/subscriptionsApiSlice";
import { useMemo, useState } from "react";
import { getPageItems } from "@/src/helpers/pagination";
import {
  clampPage,
  getPageSlice,
  getTotalPages,
  INVOICES_PER_PAGE,
  sortInvoicesByDateDesc,
} from "@/src/helpers/invoices";

const STATUS_CONFIG: Record<
  EInvoiceStatus,
  { label: string; className: string }
> = {
  paid: {
    label: "Payée",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  open: {
    label: "En attente",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  void: {
    label: "Annulée",
    className: "bg-ui-separator/60 text-ui-textSubtle border-ui-separator",
  },
  uncollectible: {
    label: "Impayée",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  draft: {
    label: "Brouillon",
    className: "bg-ui-separator/60 text-ui-textSubtle border-ui-separator",
  },
};

const formatDate = (isoDate: string) => {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));
};

const formatAmount = (amount: number, currency: string) => {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount);
};

export const InvoicesSection = () => {
  const { data: invoices, isLoading, isError } = useGetInvoicesQuery();

  const [requestedPage, setRequestedPage] = useState(1);

  const sortedInvoices = useMemo(
    () => sortInvoicesByDateDesc(invoices ?? []),
    [invoices],
  );
  const totalPages = getTotalPages(sortedInvoices.length, INVOICES_PER_PAGE);
  const currentPage = clampPage(requestedPage, totalPages);
  const pageInvoices = getPageSlice(
    sortedInvoices,
    currentPage,
    INVOICES_PER_PAGE,
  );
  const startIndex = (currentPage - 1) * INVOICES_PER_PAGE;
  const endIndex = Math.min(
    startIndex + INVOICES_PER_PAGE,
    sortedInvoices.length,
  );

  return (
    <div className="bg-white rounded-2xl border border-ui-separator shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Header */}
      <div className="p-6 border-b border-ui-separator/60 flex items-center justify-between bg-ui-bg/50">
        <div>
          <h2 className="text-lg font-bold text-ui-text">
            Historique des factures
          </h2>
          <p className="text-xs text-ui-textSubtle mt-1">
            Téléchargez vos justificatifs comptables au format PDF.
          </p>
        </div>
        <div className="w-10 h-10 bg-ui-brand/5 rounded-full flex items-center justify-center border border-ui-brand/10">
          <Receipt className="w-5 h-5 text-ui-brand" />
        </div>
      </div>

      {/* Contenu */}
      <div className="p-6">
        {isLoading && (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-ui-textSubtle/80">
            <Spinner className="size-5 text-ui-brand" />
            <p className="text-xs">Chargement de vos factures...</p>
          </div>
        )}

        {isError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            Impossible de récupérer vos factures pour le moment.
          </div>
        )}

        {!isLoading && !isError && (!invoices || invoices.length === 0) && (
          <div className="py-10 text-center">
            <div className="w-12 h-12 bg-ui-separator/60 rounded-full flex items-center justify-center mx-auto mb-3">
              <FileText className="w-5 h-5 text-ui-textSubtle/80" />
            </div>
            <p className="text-sm font-semibold text-ui-text/80">
              Aucune facture disponible
            </p>
            <p className="text-xs text-ui-textSubtle mt-1">
              Vos factures apparaîtront ici dès votre premier paiement.
            </p>
          </div>
        )}

        {!isLoading && !isError && invoices && invoices.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ui-separator/60 text-[11px] font-semibold uppercase tracking-wider text-ui-textSubtle/80">
                  <th className="pb-3">Facture</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Montant</th>
                  <th className="pb-3">Statut</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ui-separator/60 text-sm">
                {pageInvoices.map((invoice: ISubscriptionInvoiceResponse) => {
                  const statusInfo =
                    STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG.open;

                  return (
                    <tr
                      key={invoice.id}
                      className="hover:bg-ui-bg/70 transition-colors"
                    >
                      <td className="py-3.5 font-mono text-xs font-semibold text-ui-text/90">
                        {invoice.number || "—"}
                      </td>
                      <td className="py-3.5 text-xs text-ui-textSubtle">
                        {formatDate(invoice.date)}
                      </td>
                      <td className="py-3.5 text-xs font-bold text-ui-text">
                        {formatAmount(invoice.amount, invoice.currency)}
                      </td>
                      <td className="py-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border",
                            statusInfo.className,
                          )}
                        >
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {invoice.hostedInvoiceUrl && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-ui-textSubtle hover:text-ui-text"
                              title="Voir la facture en ligne"
                            >
                              <a
                                href={invoice.hostedInvoiceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </Button>
                          )}

                          {invoice.invoicePdfUrl && (
                            <a
                              href={invoice.invoicePdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className={cn(
                                buttonVariants({
                                  variant: "outline",
                                  size: "sm",
                                }),
                                "h-8 px-3 text-xs font-semibold text-ui-text/80 border-ui-separator hover:bg-ui-bg",
                              )}
                            >
                              <Download className="w-3.5 h-3.5 mr-1.5" />
                              PDF
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {sortedInvoices.length > INVOICES_PER_PAGE && (
              <div className="pt-4 mt-2 border-t border-ui-separator/60 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs font-medium text-ui-textSubtle">
                  <span className="font-bold text-ui-text/80">
                    {startIndex + 1} à {endIndex}
                  </span>{" "}
                  sur{" "}
                  <span className="font-bold text-ui-text/80">
                    {sortedInvoices.length}
                  </span>{" "}
                  factures
                </p>

                <nav
                  aria-label="Pagination des factures"
                  className="flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => setRequestedPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Page précédente"
                    className="p-2 text-ui-textSubtle bg-white border border-ui-separator rounded-lg hover:bg-ui-bg disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {getPageItems(currentPage, totalPages).map((item, index) =>
                    item === "..." ? (
                      <span
                        key={`gap-${index}`}
                        className="px-1.5 text-xs font-bold text-ui-textSubtle/80"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setRequestedPage(item)}
                        aria-label={`Page ${item}`}
                        aria-current={item === currentPage ? "page" : undefined}
                        className={`min-w-8 h-8 px-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                          item === currentPage
                            ? "bg-ui-brand border-ui-brand text-white"
                            : "bg-white border-ui-separator text-ui-textSubtle hover:bg-ui-bg"
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    onClick={() => setRequestedPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    aria-label="Page suivante"
                    className="p-2 text-ui-textSubtle bg-white border border-ui-separator rounded-lg hover:bg-ui-bg disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
