import { EContractStatus, EContractType } from "../model/entities";
import { IListContractResponse } from "../types/apiResponseType";
import { isContractEnded } from "../utils/documentsUtils";
import {
  DEADLINE_TYPE_LABELS,
  deriveDeadlines,
  describeDaysLeft,
  EDeadlineType,
  EDeadlineUrgency,
  isDeadlineCritical,
} from "./deadlines";

export type TDashboardTaskKind = "DEADLINE" | "SIGNATURE" | "ENDED";

export interface IDashboardTaskItem {
  id: string;
  kind: TDashboardTaskKind;
  contractId: string;
  contractType: EContractType;
  title: string;
  alert: string;
  description: string;
  severity: "critical" | "warning" | "info";
  actionLabel: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const daysSince = (isoDate: string, now: Date): number => {
  const time = new Date(isoDate).getTime();
  if (Number.isNaN(time)) {
    return 0;
  }
  return Math.max(0, Math.floor((now.getTime() - time) / MS_PER_DAY));
};

const eurFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

// Pour une reconduction ou un préavis, le montant du contrat est ce qui est en jeu
const describeDeadlineTask = (
  partyName: string,
  type: EDeadlineType,
  value: number,
): string => {
  const base = `Tiers : ${partyName}. Décidez de la suite à donner avant cette date.`;
  const isRenewalRelated =
    type === EDeadlineType.RENEWAL || type === EDeadlineType.NOTICE_PERIOD;
  return isRenewalRelated && value > 0
    ? `${eurFormatter.format(value)} en jeu. ${base}`
    : base;
};

// Ce qui nécessite une action: échéances critiques, signatures en attente,
// contrats terminés à archiver. Les brouillons n'y figurent pas.
export const buildDashboardTasks = (
  contracts: IListContractResponse[],
  now: Date = new Date(),
): IDashboardTaskItem[] => {
  const byId = new Map(contracts.map((c) => [c.id, c]));

  const deadlineTasks = deriveDeadlines(contracts, now)
    .filter(isDeadlineCritical)
    .map<IDashboardTaskItem>((deadline) => ({
      id: `deadline:${deadline.id}`,
      kind: "DEADLINE",
      contractId: deadline.contractId,
      contractType:
        byId.get(deadline.contractId)?.type ?? EContractType.SERVICE,
      title: deadline.contractName,
      alert: `${DEADLINE_TYPE_LABELS[deadline.type]} · ${describeDaysLeft(deadline.daysLeft)}`,
      description: describeDeadlineTask(
        deadline.partyName,
        deadline.type,
        byId.get(deadline.contractId)?.value ?? 0,
      ),
      severity:
        deadline.urgency === EDeadlineUrgency.OVERDUE || deadline.daysLeft <= 7
          ? "critical"
          : "warning",
      actionLabel: "Traiter",
    }));

  const activeContracts = contracts.filter((c) => !c.archived);

  const signatureTasks = activeContracts
    .filter((c) => c.status === EContractStatus.AWAITING_SIGNATURE)
    .map<IDashboardTaskItem>((c) => ({
      id: `signature:${c.id}`,
      kind: "SIGNATURE",
      contractId: c.id,
      contractType: c.type,
      title: c.name,
      alert: `Signature à finaliser depuis ${daysSince(c.modifiedAt, now)} jour(s)`,
      description:
        "Envoyez-le en signature, relancez le signataire ou marquez le contrat comme signé.",
      severity: "warning",
      actionLabel: "Voir",
    }));

  const endedTasks = activeContracts
    .filter((c) => isContractEnded(c.status))
    .map<IDashboardTaskItem>((c) => ({
      id: `ended:${c.id}`,
      kind: "ENDED",
      contractId: c.id,
      contractType: c.type,
      title: c.name,
      alert:
        c.status === EContractStatus.TERMINATED
          ? "Contrat résilié"
          : "Contrat expiré",
      description:
        "Ce contrat est terminé : archivez-le pour alléger votre espace.",
      severity: "info",
      actionLabel: "Archiver",
    }));

  return [...deadlineTasks, ...signatureTasks, ...endedTasks];
};
