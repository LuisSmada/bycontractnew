"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Building2, CalendarCheck, Clock, Download } from "lucide-react";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { useGetAllContractsQuery } from "@/src/store/api/contractsSlice";
import {
  DEADLINE_TYPE_LABELS as TYPE_LABELS,
  deriveDeadlines,
  describeDaysLeft,
  EDeadlineUrgency,
  IDeadline,
  isDeadlineCritical,
} from "@/src/helpers/deadlines";

type TDeadlineTab = "ALL" | "URGENT" | "UPCOMING" | "OVERDUE";

const TABS: { id: TDeadlineTab; label: string }[] = [
  { id: "ALL", label: "Toutes" },
  { id: "URGENT", label: "Urgentes" },
  { id: "UPCOMING", label: "À venir" },
  { id: "OVERDUE", label: "En retard" },
];

const URGENCY_STYLES: Record<
  EDeadlineUrgency,
  { badge: string; text: string; action: string }
> = {
  [EDeadlineUrgency.OVERDUE]: {
    badge: "bg-rose-100 text-rose-600 border-rose-200",
    text: "text-rose-600",
    action: "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20",
  },
  [EDeadlineUrgency.URGENT]: {
    badge: "bg-amber-100 text-amber-700 border-amber-200",
    text: "text-amber-600",
    action: "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20",
  },
  [EDeadlineUrgency.UPCOMING]: {
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    text: "text-slate-500",
    action: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
  },
  [EDeadlineUrgency.LATER]: {
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    text: "text-slate-500",
    action: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
  },
};

const matchesTab = (deadline: IDeadline, tab: TDeadlineTab): boolean => {
  switch (tab) {
    case "URGENT":
      return deadline.urgency === EDeadlineUrgency.URGENT;
    case "UPCOMING":
      return deadline.urgency === EDeadlineUrgency.UPCOMING;
    case "OVERDUE":
      return deadline.urgency === EDeadlineUrgency.OVERDUE;
    default:
      return true;
  }
};

const formatLongDate = (date: Date): string =>
  date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

const exportDeadlinesCsv = (deadlines: IDeadline[]) => {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = [
    ["Échéance", "Contrat", "Tiers", "Date", "Jours restants"],
    ...deadlines.map((d) => [
      TYPE_LABELS[d.type],
      d.contractName,
      d.partyName,
      formatLongDate(d.dueDate),
      String(d.daysLeft),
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
  const [activeTab, setActiveTab] = useState<TDeadlineTab>("ALL");

  const {
    data: contracts,
    isLoading,
    isError,
    refetch,
  } = useGetAllContractsQuery();

  const deadlines = useMemo(
    () => deriveDeadlines(contracts ?? []),
    [contracts],
  );

  const filteredDeadlines = useMemo(
    () => deadlines.filter((d) => matchesTab(d, activeTab)),
    [deadlines, activeTab],
  );

  const criticalCount = useMemo(
    () => deadlines.filter(isDeadlineCritical).length,
    [deadlines],
  );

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
      className="p-8 w-full mx-auto space-y-8 flex-1 overflow-y-auto custom-scrollbar bg-slate-50/50"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-display text-slate-950">
            Échéances
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Ce que vous devez surveiller ou traiter bientôt : expirations,
            reconductions et fins de préavis.
          </p>
        </div>
        <Button
          onClick={() => exportDeadlinesCsv(filteredDeadlines)}
          disabled={filteredDeadlines.length === 0}
          className="bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 hover:bg-slate-50 transition-colors"
        >
          <Download className="w-4 h-4" />
          Exporter (CSV)
        </Button>
      </div>

      {criticalCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-4">
          <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-rose-900">
              {criticalCount} échéance(s) nécessite(nt) une action
            </h3>
            <p className="text-xs text-rose-700 mt-1">
              Ces échéances sont dépassées ou interviennent dans moins de 30
              jours.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? "bg-slate-900 text-white shadow-md"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            Échéances des contrats signés
          </h3>
          <span className="text-xs font-medium text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200">
            {filteredDeadlines.length} résultat(s)
          </span>
        </div>

        {filteredDeadlines.length === 0 ? (
          <div className="p-12 flex flex-col items-center gap-3 text-center text-slate-400">
            <CalendarCheck className="w-8 h-8" />
            <p className="text-sm">
              {deadlines.length === 0
                ? "Aucune échéance. Renseignez une date d'échéance sur vos contrats signés pour être alerté."
                : "Aucune échéance dans cette vue."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredDeadlines.map((deadline) => {
              const styles = URGENCY_STYLES[deadline.urgency];
              return (
                <div
                  key={deadline.id}
                  className="p-5 flex items-center justify-between transition-colors hover:bg-slate-50/80"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 border ${styles.badge}`}
                    >
                      <span className="text-[10px] font-bold uppercase leading-none">
                        {deadline.dueDate.toLocaleDateString("fr-FR", {
                          month: "short",
                        })}
                      </span>
                      <span className="text-lg font-display font-bold leading-none mt-0.5">
                        {deadline.dueDate.getDate()}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {deadline.contractName}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                          <Building2 className="w-3 h-3" />
                          {deadline.partyName}
                        </span>
                        <span className="text-slate-300">•</span>
                        {TYPE_LABELS[deadline.type]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right hidden sm:block">
                      <p className={`text-xs font-bold ${styles.text}`}>
                        {describeDaysLeft(deadline.daysLeft)}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {formatLongDate(deadline.dueDate)}
                      </p>
                    </div>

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
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
