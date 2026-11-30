"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock,
  Download,
  FileText,
} from "lucide-react";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import {
  useGetDeadlinesQuery,
  useGetDeadlineSummaryQuery,
} from "@/src/store/api/deadlinesApiSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { EContractStatus } from "@/src/model/entities";
import {
  IDeadlineResponse,
  TDeadlineApiType,
  TDeadlineApiUrgency,
} from "@/src/types/deadlineLetterTypes";
import { CalendarSyncDialog } from "./CalendarSyncDialog";
import { CreateLetterDialog } from "../letters/components/CreateLetterDialog";

type TDeadlineTab = "ALL" | "URGENT" | "UPCOMING" | "OVERDUE";

const TABS: { id: TDeadlineTab; label: string }[] = [
  { id: "ALL", label: "Toutes" },
  { id: "URGENT", label: "Urgentes" },
  { id: "UPCOMING", label: "À venir" },
  { id: "OVERDUE", label: "En retard" },
];

const TYPE_LABELS: Record<TDeadlineApiType, string> = {
  EXPIRATION: "Expiration du contrat",
  RENEWAL: "Reconduction tacite",
  NOTICE_PERIOD: "Fin du préavis",
  CUSTOM: "Échéance personnalisée",
};

const URGENCY_STYLES: Record<
  TDeadlineApiUrgency,
  { badge: string; text: string; action: string }
> = {
  OVERDUE: {
    badge: "bg-rose-100 text-rose-600 border-rose-200",
    text: "text-rose-600",
    action: "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20",
  },
  URGENT: {
    badge: "bg-amber-100 text-amber-700 border-amber-200",
    text: "text-amber-600",
    action: "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20",
  },
  UPCOMING: {
    badge: "bg-ui-separator/60 text-ui-textSubtle border-ui-separator",
    text: "text-ui-textSubtle",
    action:
      "bg-white border border-ui-separator text-ui-text/80 hover:bg-ui-bg",
  },
  LATER: {
    badge: "bg-ui-separator/60 text-ui-textSubtle border-ui-separator",
    text: "text-ui-textSubtle",
    action:
      "bg-white border border-ui-separator text-ui-text/80 hover:bg-ui-bg",
  },
};

const matchesTab = (deadline: IDeadlineResponse, tab: TDeadlineTab): boolean =>
  tab === "ALL" || deadline.urgency === tab;

// "YYYY-MM-DD" interprété en heure locale pour éviter le décalage d'un jour
const parseDueDate = (value: string): Date => new Date(`${value}T00:00:00`);

const formatLongDate = (date: Date): string =>
  date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

const formatEuros = (amount: number): string =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(amount);

const describeDaysLeft = (daysLeft: number | null): string => {
  if (daysLeft === null) {
    return "";
  }
  if (daysLeft < 0) {
    return `En retard de ${Math.abs(daysLeft)} jour(s)`;
  }
  if (daysLeft === 0) {
    return "Aujourd'hui";
  }
  return `Dans ${daysLeft} jour(s)`;
};

// Une lettre ne se prépare que pour une reconduction ou un préavis d'un contrat signé ou actif
const canPrepareLetter = (deadline: IDeadlineResponse): boolean =>
  (deadline.type === "RENEWAL" || deadline.type === "NOTICE_PERIOD") &&
  (deadline.contractStatus === EContractStatus.SIGNED ||
    deadline.contractStatus === EContractStatus.ACTIVE);

const exportDeadlinesCsv = (deadlines: IDeadlineResponse[]) => {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = [
    [
      "Échéance",
      "Contrat",
      "Tiers",
      "Date",
      "Jours restants",
      "Montant en jeu (EUR)",
    ],
    ...deadlines.map((d) => [
      d.title || TYPE_LABELS[d.type],
      d.contractName,
      d.party?.name ?? "",
      formatLongDate(parseDueDate(d.dueDate)),
      d.daysLeft === null ? "" : String(d.daysLeft),
      d.amountAtStake === null ? "" : String(d.amountAtStake),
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
  const router = useRouter();
  const { isReadOnly } = useSubscriptionAccess();
  const [activeTab, setActiveTab] = useState<TDeadlineTab>("ALL");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [letterTarget, setLetterTarget] = useState<IDeadlineResponse | null>(
    null,
  );

  const {
    data: deadlines,
    isLoading,
    isError,
    refetch,
  } = useGetDeadlinesQuery();
  const { data: summary } = useGetDeadlineSummaryQuery();

  const filteredDeadlines = useMemo(
    () => (deadlines ?? []).filter((d) => matchesTab(d, activeTab)),
    [deadlines, activeTab],
  );

  const criticalCount = summary ? summary.overdue + summary.urgent : 0;
  const criticalAmount = summary
    ? summary.amountAtStake.overdue + summary.amountAtStake.urgent
    : 0;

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
      className="p-8 w-full mx-auto space-y-8 flex-1 overflow-y-auto custom-scrollbar bg-ui-bg/50"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-display text-ui-text">
            Échéances
          </h1>
          <p className="text-sm text-ui-textSubtle mt-1">
            Ce que vous devez surveiller ou traiter bientôt : expirations,
            reconductions et fins de préavis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setIsCalendarOpen(true)}
            className="bg-white border border-ui-separator text-ui-text/80 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 hover:bg-ui-bg transition-colors"
          >
            <CalendarDays className="w-4 h-4" />
            Calendrier
          </Button>
          <Button
            onClick={() => exportDeadlinesCsv(filteredDeadlines)}
            disabled={filteredDeadlines.length === 0}
            className="bg-white border border-ui-separator text-ui-text/80 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 hover:bg-ui-bg transition-colors"
          >
            <Download className="w-4 h-4" />
            Exporter (CSV)
          </Button>
        </div>
      </div>

      {criticalCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-4">
          <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-rose-900">
              {criticalCount} échéance(s) nécessite(nt) une action
              {criticalAmount > 0 && ` : ${formatEuros(criticalAmount)} en jeu`}
            </h3>
            <p className="text-xs text-rose-700 mt-1">
              Ces échéances sont dépassées ou interviennent dans moins de 30
              jours.
            </p>
          </div>
        </div>
      )}

      {summary && summary.amountAtStake.total > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: "En retard",
              amount: summary.amountAtStake.overdue,
              className: "text-rose-600",
            },
            {
              label: "Urgent",
              amount: summary.amountAtStake.urgent,
              className: "text-amber-600",
            },
            {
              label: "À venir",
              amount: summary.amountAtStake.upcoming,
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
                {formatEuros(item.amount)}
              </p>
              <p className="text-[10px] text-ui-textSubtle/80 mt-0.5">
                en jeu (reconductions et préavis)
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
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

      <div className="bg-white rounded-2xl border border-ui-separator/60 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-ui-separator/60 bg-ui-bg/80 flex items-center justify-between">
          <h3 className="text-sm font-bold text-ui-text/90">
            Échéances des contrats signés
          </h3>
          <span className="text-xs font-medium text-ui-textSubtle bg-white px-2 py-1 rounded-md border border-ui-separator">
            {filteredDeadlines.length} résultat(s)
          </span>
        </div>

        {filteredDeadlines.length === 0 ? (
          <div className="p-12 flex flex-col items-center gap-3 text-center text-ui-textSubtle/80">
            <CalendarCheck className="w-8 h-8" />
            <p className="text-sm">
              {(deadlines ?? []).length === 0
                ? "Aucune échéance. Renseignez une date d'échéance sur vos contrats signés pour être alerté."
                : "Aucune échéance dans cette vue."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-ui-separator/60">
            {filteredDeadlines.map((deadline) => {
              const styles = URGENCY_STYLES[deadline.urgency ?? "LATER"];
              const dueDate = parseDueDate(deadline.dueDate);
              return (
                <div
                  key={deadline.id}
                  className="p-5 flex items-center justify-between gap-4 transition-colors hover:bg-ui-bg/80"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 border ${styles.badge}`}
                    >
                      <span className="text-[10px] font-bold uppercase leading-none">
                        {dueDate.toLocaleDateString("fr-FR", {
                          month: "short",
                        })}
                      </span>
                      <span className="text-lg font-display font-bold leading-none mt-0.5">
                        {dueDate.getDate()}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-ui-text truncate">
                        {deadline.contractName}
                      </h4>
                      <p className="text-xs text-ui-textSubtle mt-1 flex items-center gap-1.5 flex-wrap">
                        {deadline.party && (
                          <>
                            <span className="inline-flex items-center gap-1 text-ui-text/80 font-semibold">
                              <Building2 className="w-3 h-3" />
                              {deadline.party.name}
                            </span>
                            <span className="text-ui-border">•</span>
                          </>
                        )}
                        {deadline.title || TYPE_LABELS[deadline.type]}
                      </p>
                      {deadline.amountAtStake !== null &&
                        deadline.amountAtStake > 0 && (
                          <p className="text-xs font-semibold text-ui-text/90 mt-1">
                            {formatEuros(deadline.amountAtStake)} en jeu
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="flex items-center gap-6 shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className={`text-xs font-bold ${styles.text}`}>
                        {describeDaysLeft(deadline.daysLeft)}
                      </p>
                      <p className="text-[10px] text-ui-textSubtle/80 mt-0.5">
                        {formatLongDate(dueDate)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {canPrepareLetter(deadline) && !isReadOnly && (
                        <Button
                          onClick={() => setLetterTarget(deadline)}
                          className="px-3 py-2 text-xs font-bold rounded-lg bg-white border border-ui-separator text-ui-text/80 hover:bg-ui-bg shadow-sm cursor-pointer flex items-center gap-1.5"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Préparer la lettre
                        </Button>
                      )}
                      <Button
                        onClick={() =>
                          router.push(
                            `/fr/contracts/contract/${deadline.contractId}`,
                          )
                        }
                        className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer ${styles.action}`}
                      >
                        Ouvrir le contrat
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <CalendarSyncDialog
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
      />

      {letterTarget && (
        <CreateLetterDialog
          isOpen
          onClose={() => setLetterTarget(null)}
          contractId={letterTarget.contractId}
          contractName={letterTarget.contractName}
        />
      )}
    </div>
  );
};
