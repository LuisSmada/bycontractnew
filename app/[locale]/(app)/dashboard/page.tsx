"use client";

import { useAppSelector } from "@/src/store/reduxHooks";
import { CircleCheck, Euro, Pencil, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { DashboardCard } from "./DashboardCard";
import { DashboardTask } from "./DashboardTask";
import { DashboardStatusChart } from "./DashboardStatusChart";
import { DashboardRecentActivity } from "./DashboardRecentActivity";
import { buildRecentActivity } from "@/src/helpers/recentActivity";
import {
  useGetAllContractsQuery,
  useUpdateContractMutation,
} from "@/src/store/api/contractsSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { EContractStatus } from "@/src/model/entities";
import { currentUserSelector } from "@/src/store/api/authApiSlice";
import { assertsNonNullable } from "@/src/helpers/generic";
import {
  deriveDeadlines,
  isContractAtRisk,
  isDeadlineCritical,
} from "@/src/helpers/deadlines";
import {
  buildDashboardTasks,
  IDashboardTaskItem,
} from "@/src/helpers/dashboardTasks";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

const MAX_DISPLAYED_TASKS = 6;

export default function DashboardPage() {
  const router = useRouter();
  const currentUser = useAppSelector(currentUserSelector);
  assertsNonNullable(currentUser);
  const { data, isLoading, isError, refetch } = useGetAllContractsQuery();
  const [updateContract] = useUpdateContractMutation();
  const { isReadOnly } = useSubscriptionAccess();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isError) {
    return (
      <ErrorScreen
        title="Erreur de chargement"
        message="Certaines données n'ont pas pu être récupérées."
        onRetry={refetch}
      />
    );
  }

  const contracts = (data ?? []).filter((c) => !c.archived);

  const activeContracts = contracts.filter(
    (c) =>
      c.status === EContractStatus.ACTIVE ||
      c.status === EContractStatus.SIGNED,
  );
  const activeContractsCount = activeContracts.length;
  const pendingContractsCount = contracts.filter(
    (c) => c.status === EContractStatus.AWAITING_SIGNATURE,
  ).length;
  const atRiskContractsCount = activeContracts.filter((c) =>
    isContractAtRisk(c),
  ).length;
  const criticalDeadlinesCount =
    deriveDeadlines(contracts).filter(isDeadlineCritical).length;

  // L'activité inclut aussi les contrats archivés
  const recentActivities = buildRecentActivity(data ?? []);

  // En lecture seule, seules les tâches de consultation restent proposées.
  const tasks = buildDashboardTasks(contracts).filter(
    (task) =>
      !isReadOnly || task.kind === "DEADLINE" || task.kind === "SIGNATURE",
  );

  const handleTaskAction = async (task: IDashboardTaskItem) => {
    if (task.kind === "ENDED") {
      try {
        await updateContract({
          id: task.contractId,
          request: { archived: true },
        }).unwrap();
        operationSuccess("Contrat archivé.");
      } catch (e) {
        responseErrorApi(e);
      }
      return;
    }

    if (task.kind === "SIGNATURE") {
      router.push("/fr/contracts");
      return;
    }

    router.push(`/fr/contracts/contract/${task.contractId}`);
  };

  const walletValue = contracts.reduce((acc, contract) => {
    if (
      contract.status === EContractStatus.ACTIVE ||
      contract.status === EContractStatus.SIGNED ||
      contract.status === EContractStatus.AWAITING_SIGNATURE
    ) {
      acc = acc + contract.value;
    }
    return acc;
  }, 0);

  // Un contrat actif à surveiller n'est compté qu'une fois dans le graphique.
  const healthyContractsCount = activeContractsCount - atRiskContractsCount;
  const allContractsCount =
    healthyContractsCount + pendingContractsCount + atRiskContractsCount;

  const contractPercentage = (count: number) => {
    if (allContractsCount === 0) {
      return 0;
    }
    return (count / allContractsCount) * 100;
  };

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
          </p>
        </div>
        {/* <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-ui-textSubtle/80 bg-ui-separator/60 px-3 py-1.5 rounded-lg border border-ui-separator/50 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              PROD ENVIRONMENT
            </span>
          </div> */}
      </div>

      {/* STATS ZONE */}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard
          title={"Contrats actifs"}
          Icon={CircleCheck}
          textColor={"text-emerald-600"}
          bgColor={"bg-emerald-50/80"}
          statsNumber={activeContractsCount.toString()}
          // statsDescription={"+0%"}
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
          title={"Échéances sous 30 jours"}
          Icon={TriangleAlert}
          textColor={"text-rose-600"}
          bgColor={"bg-rose-50"}
          statsNumber={criticalDeadlinesCount.toString()}
          statsDescription={"À traiter"}
        />

        <DashboardCard
          title={"Valeur du portefeuille"}
          Icon={Euro}
          textColor={"text-ui-brand"}
          bgColor={"bg-ui-brand/10"}
          statsNumber={`${walletValue}€`}
          // statsDescription={"+8.1%"}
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
                onPrimaryAction={() => handleTaskAction(task)}
              />
            ))}
            {tasks.length > MAX_DISPLAYED_TASKS && (
              <p className="text-xs text-ui-textSubtle/80 text-center">
                +{tasks.length - MAX_DISPLAYED_TASKS} autre(s) tâche(s)
              </p>
            )}
          </div>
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
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-medium text-ui-textSubtle">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Actifs (
                  <span id="legend-signed-pct">
                    {contractPercentage(healthyContractsCount)}
                  </span>
                  %)
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-medium text-ui-textSubtle">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>À
                  signer (
                  <span id="legend-pending-pct">
                    {contractPercentage(pendingContractsCount)}
                  </span>
                  %)
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-medium text-ui-textSubtle">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>À
                  surveiller (
                  <span id="legend-risk-pct">
                    {contractPercentage(atRiskContractsCount)}
                  </span>
                  %)
                </div>
              </div>
            </div>
          </div>

          <DashboardRecentActivity activities={recentActivities} />
        </div>
      </div>
    </div>
  );
}
