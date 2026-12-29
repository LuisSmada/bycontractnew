"use client";

import Link from "next/link";
import { useAppSelector } from "@/src/store/reduxHooks";
import { CircleCheck, Pencil, TriangleAlert, Wallet } from "lucide-react";
import {
  formatMoneyTotals,
  getStakesByCurrency,
  sumStakes,
} from "@/src/helpers/currency";
import { useRouter } from "next/navigation";
import { DashboardCard } from "./DashboardCard";
import { DashboardTask } from "./DashboardTask";
import { DashboardStatusChart } from "./DashboardStatusChart";
import { DashboardRecentActivity } from "./DashboardRecentActivity";
import { DashboardEmptyState } from "./DashboardEmptyState";
import { describeDaysLeft } from "../deadlines/deadlineDisplay";
import { buildRecentActivity } from "@/src/helpers/recentActivity";
import { useGetAllContractsQuery } from "@/src/store/api/contractsSlice";
import {
  useGetDeadlinesQuery,
  useGetDeadlineSummaryQuery,
} from "@/src/store/api/deadlinesApiSlice";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { EContractStatus } from "@/src/model/entities";
import { isContractArchived } from "@/src/utils/documentsUtils";
import { currentUserSelector } from "@/src/store/api/authApiSlice";
import { assertsNonNullable } from "@/src/helpers/generic";
import {
  buildDashboardTasks,
  getAtRiskContractIds,
} from "@/src/helpers/dashboardTasks";

const MAX_DISPLAYED_TASKS = 6;

export default function DashboardPage() {
  const router = useRouter();
  const currentUser = useAppSelector(currentUserSelector);
  assertsNonNullable(currentUser);
  const {
    data,
    isLoading: isLoadingContracts,
    isError: isErrorContracts,
    refetch: refetchContracts,
  } = useGetAllContractsQuery();
  // Les mêmes échéances que la page Échéances: celles déjà traitées n'y figurent plus
  const {
    data: deadlines,
    isLoading: isLoadingDeadlines,
    isError: isErrorDeadlines,
    refetch: refetchDeadlines,
  } = useGetDeadlinesQuery();
  const {
    data: summary,
    isLoading: isLoadingSummary,
    isError: isErrorSummary,
    refetch: refetchSummary,
  } = useGetDeadlineSummaryQuery();

  if (isLoadingContracts || isLoadingDeadlines || isLoadingSummary) {
    return <LoadingScreen />;
  }

  if (isErrorContracts || isErrorDeadlines || isErrorSummary) {
    return (
      <ErrorScreen
        title="Erreur de chargement"
        message="Certaines données n'ont pas pu être récupérées."
        onRetry={() => {
          refetchContracts();
          refetchDeadlines();
          refetchSummary();
        }}
      />
    );
  }

  const allContracts = data ?? [];
  const openDeadlines = deadlines ?? [];

  const contracts = allContracts.filter(
    (c) => !isContractArchived(c.status, c.archived),
  );

  const activeContracts = contracts.filter(
    (c) =>
      c.status === EContractStatus.ACTIVE ||
      c.status === EContractStatus.SIGNED,
  );
  const activeContractsCount = activeContracts.length;
  const pendingContractsCount = contracts.filter(
    (c) => c.status === EContractStatus.AWAITING_SIGNATURE,
  ).length;
  const draftContractsCount = contracts.filter(
    (c) => c.status === EContractStatus.DRAFT,
  ).length;
  const atRiskContractIds = getAtRiskContractIds(openDeadlines);
  const atRiskContractsCount = activeContracts.filter((c) =>
    atRiskContractIds.has(c.id),
  ).length;
  const criticalDeadlinesCount = summary ? summary.overdue + summary.urgent : 0;

  // Un montant par devise: on n'additionne jamais des euros et des livres
  const stakeValue = formatMoneyTotals(
    sumStakes(summary ? getStakesByCurrency(summary) : [], ["total"]),
    0,
  );

  // L'activité inclut aussi les contrats archivés
  const recentActivities = buildRecentActivity(allContracts);

  // Le tableau de bord ne propose que des consultations: elles restent permises en lecture seule
  const tasks = buildDashboardTasks(openDeadlines, contracts);

  // Un contrat actif à surveiller n'est compté qu'une fois dans le graphique.
  const healthyContractsCount = activeContractsCount - atRiskContractsCount;
  const allContractsCount =
    healthyContractsCount +
    pendingContractsCount +
    atRiskContractsCount +
    draftContractsCount;

  const contractPercentage = (count: number) => {
    if (allContractsCount === 0) {
      return 0;
    }
    return Math.round((count / allContractsCount) * 100);
  };

  const legend = [
    {
      id: "signed",
      color: "bg-emerald-500",
      label: "Actifs",
      count: healthyContractsCount,
    },
    {
      id: "pending",
      color: "bg-amber-500",
      label: "À signer",
      count: pendingContractsCount,
    },
    {
      id: "risk",
      color: "bg-rose-500",
      label: "À surveiller",
      count: atRiskContractsCount,
    },
    {
      id: "draft",
      color: "bg-slate-400",
      label: "Brouillons",
      count: draftContractsCount,
    },
  ];

  const nextDeadline = summary?.next ?? null;

  if (allContracts.length === 0) {
    return (
      <div className="p-8 w-full mx-auto space-y-8 flex-1 pb-32 overflow-y-auto no-scrollbar">
        <h1 className="text-3xl font-bold tracking-tight font-display text-ui-text">
          Bienvenue, {currentUser.firstName} !
        </h1>
        <DashboardEmptyState />
      </div>
    );
  }

  return (
    <div className="p-8 w-full mx-auto space-y-8 flex-1 pb-32 overflow-y-auto no-scrollbar ">
      {/* max-w-7xl */}
      {/* FIRST LINE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-display text-ui-text flex items-center gap-2">
            Ravi de vous revoir, {currentUser.firstName} !
          </h1>
          <p className="text-sm text-ui-textSubtle mt-1">
            Vous avez{" "}
            <span
              id="dashboard-task-counter"
              className="text-ui-brand font-semibold"
            >
              {tasks.length} action(s) à traiter
            </span>{" "}
            aujourd&apos;hui.
            {nextDeadline && (
              <>
                {" "}
                Prochaine échéance :{" "}
                <Link
                  href={`/fr/deadlines/${nextDeadline.id}`}
                  className="font-semibold text-ui-text/80 hover:text-ui-brand hover:underline"
                >
                  {nextDeadline.contractName}
                </Link>
                , {describeDaysLeft(nextDeadline.daysLeft).toLowerCase()}.
              </>
            )}
          </p>
        </div>
      </div>

      {/* STATS ZONE */}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard
          title={"Contrats actifs"}
          Icon={CircleCheck}
          textColor={"text-emerald-600"}
          bgColor={"bg-emerald-50/80"}
          statsNumber={activeContractsCount.toString()}
        />

        <DashboardCard
          title={"Signatures en attente"}
          Icon={Pencil}
          textColor={"text-amber-600"}
          bgColor={"bg-amber-50"}
          statsNumber={pendingContractsCount.toString()}
          statsDescription={"Action(s) requise(s)"}
        />

        <DashboardCard
          title={"Échéances à traiter"}
          Icon={TriangleAlert}
          textColor={"text-rose-600"}
          bgColor={"bg-rose-50"}
          statsNumber={criticalDeadlinesCount.toString()}
          statsDescription={"En retard ou sous 30 jours"}
        />

        <DashboardCard
          title={"Montant en jeu"}
          Icon={Wallet}
          textColor={"text-ui-brand"}
          bgColor={"bg-ui-brand/10"}
          statsNumber={stakeValue}
        />
      </div>

      {/* DECISIONAL WORKFLOW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 ">
        {/* <!-- VOLET DE TRAITEMENT DES ALERTES OPÉRATIONNELLES (ACTION ZONE - 2/3 WIDTH) --> */}
        <div className="bg-white p-6 rounded-2xl border border-ui-separator/60 shadow-sm lg:col-span-2 flex flex-col  space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold font-display text-ui-text flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
                À traiter
              </h2>
              <p className="text-xs text-ui-textSubtle/80 mt-1">
                Ce qui nécessite votre attention maintenant.
              </p>
            </div>
            <span
              id="urgent-count-badge"
              className="text-xs text-ui-textSubtle bg-ui-separator/60 px-2 py-1 rounded-md font-medium"
            >
              {tasks.length} Tâches actives
            </span>
          </div>

          <div id="urgent-tasks-container" className="space-y-4 ">
            {tasks.length === 0 && (
              <p className="text-sm text-ui-textSubtle/80 text-center py-8">
                Rien à traiter pour le moment. Tout est à jour.
              </p>
            )}
            {tasks.slice(0, MAX_DISPLAYED_TASKS).map((task) => (
              <DashboardTask
                key={task.id}
                contractType={task.contractType}
                title={task.title}
                alert={task.alert}
                severity={task.severity}
                description={task.description}
                primaryActionLabel={task.actionLabel}
                onPrimaryAction={() => router.push(task.href)}
              />
            ))}
            {tasks.length > MAX_DISPLAYED_TASKS && (
              <p className="text-xs text-ui-textSubtle/80 text-center">
                +{tasks.length - MAX_DISPLAYED_TASKS} autre(s) tâche(s)
              </p>
            )}
          </div>

          <Link
            href="/fr/deadlines"
            className="self-start text-xs font-semibold text-ui-brand hover:underline"
          >
            Voir toutes les échéances
          </Link>
        </div>

        <div className="space-y-6 lg:col-span-1">
          <div className="bg-white p-6 rounded-2xl border border-ui-separator/60 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="text-md font-bold font-display text-ui-text">
                Statuts globaux
              </h2>
              <p className="text-xs text-ui-textSubtle/80 mt-1">
                Synthèse en temps réel.
              </p>
            </div>

            <div className="relative flex items-center justify-center my-6">
              <DashboardStatusChart
                signed={healthyContractsCount}
                pending={pendingContractsCount}
                risk={atRiskContractsCount}
                drafts={draftContractsCount}
              />

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  id="donut-total"
                  className="text-xl font-bold font-display text-ui-text"
                >
                  {allContractsCount}
                </span>
                <span className="text-[9px] text-ui-textSubtle/80 uppercase font-semibold tracking-wider">
                  contrats
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-ui-bg">
              {legend.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 text-xs font-medium text-ui-textSubtle"
                >
                  <span className={`w-2 h-2 rounded-full ${item.color}`}></span>
                  <span>
                    {item.label} (
                    <span id={`legend-${item.id}-pct`}>
                      {contractPercentage(item.count)}
                    </span>{" "}
                    %)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <DashboardRecentActivity activities={recentActivities} />
        </div>
      </div>
    </div>
  );
}
