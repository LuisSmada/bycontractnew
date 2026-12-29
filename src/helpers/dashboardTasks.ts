import {
  EContractStatus,
  EContractType,
  IDashboardTaskItem,
} from "../model/entities";
import {
  ESignatureRequestStatus,
  IListContractResponse,
} from "../types/apiResponseType";
import { IDeadlineResponse } from "../types/deadlineLetterTypes";
import { isContractArchived } from "../utils/documentsUtils";
import { formatMoney } from "./currency";
import { describeDaysLeft, getDeadlineTypeLabel } from "./deadlines";
import { WORKFLOW_BADGES } from "./deadlineWorkflow";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const CRITICAL_DAYS_LEFT = 7;

const SEVERITY_RANK: Record<IDashboardTaskItem["severity"], number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const daysSince = (isoDate: string, now: Date): number => {
  const time = new Date(isoDate).getTime();
  if (Number.isNaN(time)) {
    return 0;
  }
  return Math.max(0, Math.floor((now.getTime() - time) / MS_PER_DAY));
};

// Échéance ouverte, en retard ou à moins de 30 jours (urgence calculée par le back)
export const isCriticalDeadline = (deadline: IDeadlineResponse): boolean =>
  deadline.status === "OPEN" &&
  (deadline.urgency === "OVERDUE" || deadline.urgency === "URGENT");

// Contrats qui portent au moins une échéance critique
export const getAtRiskContractIds = (
  deadlines: IDeadlineResponse[],
): Set<string> =>
  new Set(deadlines.filter(isCriticalDeadline).map((d) => d.contractId));

const describeDeadlineTask = (deadline: IDeadlineResponse): string => {
  const stake =
    deadline.amountAtStake !== null && deadline.amountAtStake > 0
      ? `${formatMoney(deadline.amountAtStake, deadline.currency, 0)} en jeu. `
      : "";
  const party = `Tiers : ${deadline.party?.name ?? "aucun"}.`;

  // Une lettre ou un avenant est déjà en cours: on le dit au lieu de redemander une décision
  if (deadline.workflowState !== "TO_HANDLE") {
    return `${stake}${WORKFLOW_BADGES[deadline.workflowState].label}. ${party}`;
  }
  return `${stake}${party} Décidez de la suite à donner avant cette date.`;
};

const buildSignatureTask = (
  contract: IListContractResponse,
  now: Date,
): IDashboardTaskItem => {
  const base = {
    id: `signature:${contract.id}`,
    kind: "SIGNATURE" as const,
    contractId: contract.id,
    contractType: contract.type,
    title: contract.name,
    actionLabel: "Voir",
    href: `/fr/contracts/contract/${contract.id}`,
  };

  if (contract.signatureRequestStatus === ESignatureRequestStatus.DECLINED) {
    return {
      ...base,
      alert: "Signature refusée",
      description:
        "Un signataire a refusé. Corrigez le contrat si besoin, puis renvoyez-le en signature.",
      severity: "critical",
    };
  }
  if (contract.signatureRequestStatus === ESignatureRequestStatus.EXPIRED) {
    return {
      ...base,
      alert: "Demande de signature expirée",
      description:
        "Personne n'a signé à temps. Renvoyez le contrat en signature.",
      severity: "critical",
    };
  }
  return {
    ...base,
    alert: `Signature en attente depuis ${daysSince(contract.modifiedAt, now)} jour(s)`,
    description:
      "Relancez le signataire, ou marquez le contrat comme signé s'il l'est déjà.",
    severity: "warning",
  };
};

// Ce qui nécessite une action: échéances ouvertes critiques (celles de la page
// Échéances, donc sans les échéances traitées) et signatures en attente ou
// en échec. Les brouillons n'y figurent pas. Les plus urgentes passent d'abord.
export const buildDashboardTasks = (
  deadlines: IDeadlineResponse[],
  contracts: IListContractResponse[],
  now: Date = new Date(),
): IDashboardTaskItem[] => {
  const byId = new Map(contracts.map((c) => [c.id, c]));

  const deadlineTasks = deadlines
    .filter(isCriticalDeadline)
    .map<IDashboardTaskItem>((deadline) => ({
      id: `deadline:${deadline.id}`,
      kind: "DEADLINE",
      contractId: deadline.contractId,
      contractType: byId.get(deadline.contractId)?.type ?? EContractType.OTHER,
      title: deadline.contractName,
      alert: `${deadline.title || getDeadlineTypeLabel(deadline.type)} · ${describeDaysLeft(deadline.daysLeft ?? 0)}`,
      description: describeDeadlineTask(deadline),
      severity:
        deadline.urgency === "OVERDUE" ||
        (deadline.daysLeft ?? 0) <= CRITICAL_DAYS_LEFT
          ? "critical"
          : "warning",
      actionLabel: "Traiter",
      href: `/fr/deadlines/${deadline.id}`,
    }));

  const signatureTasks = contracts
    .filter(
      (c) =>
        !isContractArchived(c.status, c.archived) &&
        c.status === EContractStatus.AWAITING_SIGNATURE,
    )
    .map((c) => buildSignatureTask(c, now));

  // Les contrats expirés ou résiliés sont archivés d'office: aucune tâche d'archivage
  return [...deadlineTasks, ...signatureTasks].sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity],
  );
};
