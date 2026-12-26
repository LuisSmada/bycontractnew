"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
} from "lucide-react";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import {
  useGetDeadlinesQuery,
  useGetDeadlineSummaryQuery,
  useUpdateDeadlineMutation,
} from "@/src/store/api/deadlinesApiSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import {
  OUTCOME_LABELS,
  WORKFLOW_BADGES,
} from "@/src/helpers/deadlineWorkflow";
import { IDeadlineResponse } from "@/src/types/deadlineLetterTypes";
import {
  formatMoneyTotals,
  getStakesByCurrency,
  normalizeCurrency,
  sumStakes,
} from "@/src/helpers/currency";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { CalendarSyncDialog } from "./CalendarSyncDialog";
import { CloseDeadlineDialog } from "./CloseDeadlineDialog";
import { DeadlineRow } from "./DeadlineRow";
import { formatLongDate, parseDueDate, TYPE_LABELS } from "./deadlineDisplay";
import { CreateLetterDialog } from "../letters/components/CreateLetterDialog";
import { AmendmentTermsDialog } from "../amendments/components/AmendmentTermsDialog";
import { ConfirmLetterSentDialog } from "../letters/components/ConfirmLetterSentDialog";
import { ESendingMethod } from "@/src/types/deadlineLetterTypes";
import { TCloseMode } from "@/src/model/entities";

type TDeadlineView = "open" | "closed";
type TDeadlineTab = "ALL" | "URGENT" | "UPCOMING" | "OVERDUE";

const VIEWS: { id: TDeadlineView; label: string }[] = [
  { id: "open", label: "À traiter" },
  { id: "closed", label: "Traitées" },
];

const TABS: { id: TDeadlineTab; label: string }[] = [
  { id: "ALL", label: "Toutes" },
  { id: "URGENT", label: "Urgentes" },
  { id: "UPCOMING", label: "À venir" },
  { id: "OVERDUE", label: "En retard" },
];

const matchesTab = (deadline: IDeadlineResponse, tab: TDeadlineTab): boolean =>
  tab === "ALL" || deadline.urgency === tab;

const exportDeadlinesCsv = (deadlines: IDeadlineResponse[]) => {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = [
    [
      "Échéance",
      "Contrat",
      "Tiers",
      "Date",
      "Jours restants",
      "Montant en jeu",
      "Devise",
      "État",
      "Résultat",
    ],
    ...deadlines.map((d) => [
      d.title || TYPE_LABELS[d.type],
      d.contractName,
      d.party?.name ?? "",
      formatLongDate(parseDueDate(d.dueDate)),
      d.daysLeft === null ? "" : String(d.daysLeft),
      d.amountAtStake === null ? "" : String(d.amountAtStake),
      d.amountAtStake === null ? "" : normalizeCurrency(d.currency),
      d.status === "OPEN" ? WORKFLOW_BADGES[d.workflowState].label : "Clôturée",
      d.outcome ? OUTCOME_LABELS[d.outcome] : "",
    ]),
  ];
  const csv = rows.map((row) => row.map(escape).join(";")).join("\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "echeances.csv";
  link.click();
  URL.revokeObjectURL(url);
};

export const DeadlinesPage = () => {
  const { isReadOnly } = useSubscriptionAccess();
  const [view, setView] = useState<TDeadlineView>("open");
  const [activeTab, setActiveTab] = useState<TDeadlineTab>("ALL");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [letterTarget, setLetterTarget] = useState<IDeadlineResponse | null>(
    null,
  );
  const [amendmentTarget, setAmendmentTarget] =
    useState<IDeadlineResponse | null>(null);
  const [sentTarget, setSentTarget] = useState<IDeadlineResponse | null>(null);
  const [closeTarget, setCloseTarget] = useState<{
    deadline: IDeadlineResponse;
    mode: TCloseMode;
  } | null>(null);

  const [updateDeadline, { isLoading: isReopening }] =
    useUpdateDeadlineMutation();

  const {
    data: openDeadlines,
    isLoading,
    isError,
    refetch,
  } = useGetDeadlinesQuery();
  const {
    data: closedDeadlines,
    isFetching: isFetchingClosed,
    isError: isErrorClosed,
    refetch: refetchClosed,
  } = useGetDeadlinesQuery(
    { status: "DONE,DISMISSED" },
    { skip: view !== "closed" },
  );
  const { data: summary } = useGetDeadlineSummaryQuery();

  const isOpenView = view === "open";

  const visibleDeadlines = useMemo(
    () =>
      isOpenView
        ? (openDeadlines ?? []).filter((d) => matchesTab(d, activeTab))
        : (closedDeadlines ?? []),
    [isOpenView, openDeadlines, closedDeadlines, activeTab],
  );

  const criticalCount = summary ? summary.overdue + summary.urgent : 0;
  // Un montant par devise: des euros et des livres ne s'additionnent pas
  const stakes = summary ? getStakesByCurrency(summary) : [];
  const criticalAmounts = sumStakes(stakes, ["overdue", "urgent"]);

  const handleReopen = async (deadline: IDeadlineResponse) => {
    try {
      await updateDeadline({
        id: deadline.id,
        request: { status: "OPEN" },
      }).unwrap();
      operationSuccess("Échéance rouverte.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isError) {
    return (
      <ErrorScreen
        title="Erreur de chargement"
        message="Les échéances n'ont pas pu être récupérées."
        onRetry={refetch}
      />
    );
  }

  return (
    <div
      id="view-deadlines"
      className="p-4 sm:p-8 w-full mx-auto space-y-6 sm:space-y-8 flex-1 overflow-y-auto custom-scrollbar bg-ui-bg/50"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-display text-ui-text">
            Échéances
          </h1>
          <p className="text-sm text-ui-textSubtle mt-1">
            Expirations, reconductions et fins de préavis : préparez la lettre
            ou l&apos;avenant, puis marquez l&apos;échéance comme traitée.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setIsCalendarOpen(true)}
            className="bg-white border border-ui-separator text-ui-text/80 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 hover:bg-ui-bg transition-colors"
          >
            <CalendarDays className="w-4 h-4" />
            Calendrier
          </Button>
          <Button
            onClick={() => exportDeadlinesCsv(visibleDeadlines)}
            disabled={visibleDeadlines.length === 0}
            className="bg-white border border-ui-separator text-ui-text/80 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 hover:bg-ui-bg transition-colors"
          >
            <Download className="w-4 h-4" />
            Exporter (CSV)
          </Button>
        </div>
      </div>

      {isOpenView && criticalCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-4">
          <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-rose-900">
              {criticalCount} échéance(s) nécessite(nt) une action
              {criticalAmounts.length > 0 &&
                ` : ${formatMoneyTotals(criticalAmounts, 0)} en jeu`}
            </h3>
            <p className="text-xs text-rose-700 mt-1">
              Ces échéances sont dépassées ou interviennent dans moins de 30
              jours.
            </p>
          </div>
        </div>
      )}

      {isOpenView && summary && sumStakes(stakes, ["total"]).length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: "En retard",
              amounts: sumStakes(stakes, ["overdue"]),
              className: "text-rose-600",
            },
            {
              label: "Urgent",
              amounts: sumStakes(stakes, ["urgent"]),
              className: "text-amber-600",
            },
            {
              label: "À venir",
              amounts: sumStakes(stakes, ["upcoming"]),
              className: "text-ui-text/80",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white rounded-2xl border border-ui-separator/60 shadow-sm p-4"
            >
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-ui-textSubtle/80">
                {item.label}
              </p>
              <p className={`text-xl font-bold mt-1 ${item.className}`}>
                {formatMoneyTotals(item.amounts, 0)}
              </p>
              <p className="text-[10px] text-ui-textSubtle/80 mt-0.5">
                en jeu (reconductions et préavis)
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Échéances à traiter ou traitées"
          className="bg-ui-separator/60 p-1 rounded-xl flex items-center gap-1 w-fit"
        >
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={view === item.id}
              onClick={() => setView(item.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                view === item.id
                  ? "bg-white shadow-sm text-ui-brand"
                  : "text-ui-textSubtle hover:text-ui-text"
              }`}
            >
              {item.label}
              {item.id === "open" && openDeadlines && (
                <span className="ml-2 px-1.5 py-0.5 rounded-md text-xs bg-ui-brand/5 text-ui-brand">
                  {openDeadlines.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {isOpenView && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 sm:pb-0">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-ui-text text-white shadow-md"
                    : "bg-white text-ui-textSubtle border border-ui-separator hover:bg-ui-bg"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-ui-separator/60 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-ui-separator/60 bg-ui-bg/80 flex items-center justify-between">
          <h3 className="text-sm font-bold text-ui-text/90">
            {isOpenView
              ? "Échéances des contrats signés"
              : "Échéances traitées ou ignorées"}
          </h3>
          <span className="text-xs font-medium text-ui-textSubtle bg-white px-2 py-1 rounded-md border border-ui-separator">
            {visibleDeadlines.length} résultat(s)
          </span>
        </div>

        {!isOpenView && isFetchingClosed && !closedDeadlines ? (
          <div className="p-12 flex justify-center">
            <Spinner className="size-5 text-ui-brand" />
          </div>
        ) : !isOpenView && isErrorClosed ? (
          <div className="p-12 flex flex-col items-center gap-3 text-center text-ui-textSubtle">
            <p className="text-sm">
              L&apos;historique n&apos;a pas pu être récupéré.
            </p>
            <Button variant="outline" onClick={() => refetchClosed()}>
              Réessayer
            </Button>
          </div>
        ) : visibleDeadlines.length === 0 ? (
          <div className="p-12 flex flex-col items-center gap-3 text-center text-ui-textSubtle/80">
            {isOpenView ? (
              <CalendarCheck className="w-8 h-8" />
            ) : (
              <CheckCircle2 className="w-8 h-8" />
            )}
            <p className="text-sm">
              {!isOpenView
                ? "Aucune échéance traitée pour le moment."
                : (openDeadlines ?? []).length === 0
                  ? "Aucune échéance à traiter. Renseignez une date d'échéance sur vos contrats signés pour être alerté."
                  : "Aucune échéance dans cette vue."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-ui-separator/60">
            {visibleDeadlines.map((deadline) => (
              <DeadlineRow
                key={deadline.id}
                deadline={deadline}
                isReadOnly={isReadOnly}
                isReopening={isReopening}
                onPrepareLetter={setLetterTarget}
                onPrepareAmendment={setAmendmentTarget}
                onConfirmSent={setSentTarget}
                onClose={(target, mode) =>
                  setCloseTarget({ deadline: target, mode })
                }
                onReopen={handleReopen}
              />
            ))}
          </div>
        )}
      </div>

      <CalendarSyncDialog
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
      />

      <CloseDeadlineDialog
        isOpen={closeTarget !== null}
        onClose={() => setCloseTarget(null)}
        deadline={closeTarget?.deadline ?? null}
        mode={closeTarget?.mode ?? "done"}
      />

      {letterTarget && (
        <CreateLetterDialog
          isOpen
          onClose={() => setLetterTarget(null)}
          contractId={letterTarget.contractId}
          contractName={letterTarget.contractName}
          deadlineId={letterTarget.id}
        />
      )}

      {sentTarget?.letter && (
        <ConfirmLetterSentDialog
          isOpen
          onClose={() => setSentTarget(null)}
          letterId={sentTarget.letter.id}
          defaultMethod={ESendingMethod.REGISTERED_EMAIL}
        />
      )}

      {amendmentTarget && (
        <AmendmentTermsDialog
          isOpen
          onClose={() => setAmendmentTarget(null)}
          contractId={amendmentTarget.contractId}
          contractName={amendmentTarget.contractName}
          deadlineId={amendmentTarget.id}
        />
      )}
    </div>
  );
};
