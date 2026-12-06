import { EContractStatus } from "../model/entities";
import { isContractEnded } from "../utils/documentsUtils";
import { IListContractResponse } from "../types/apiResponseType";

export interface IActivityItem {
  id: string;
  contractId: string;
  contractName: string;
  label: string;
  date: Date;
}

const MIN_EDIT_GAP_MS = 60 * 1000;
const MAX_ACTIVITIES = 2;

const describeLastChange = (contract: IListContractResponse): string => {
  if (contract.archived && !isContractEnded(contract.status)) {
    return "archivé";
  }

  switch (contract.status) {
    case EContractStatus.AWAITING_SIGNATURE:
      return "prêt pour signature";
    case EContractStatus.SIGNED:
      return "signé";
    case EContractStatus.ACTIVE:
      return "actif";
    case EContractStatus.EXPIRED:
      return "expiré";
    case EContractStatus.TERMINATED:
      return "résilié";
    default:
      return "modifié";
  }
};

// Le back n'expose pas encore de journal d'activité: on reconstitue les
// événements connus (création, dernière modification) à partir des contrats.
export const buildRecentActivity = (
  contracts: IListContractResponse[],
): IActivityItem[] => {
  const items: IActivityItem[] = [];

  for (const contract of contracts) {
    const createdAt = new Date(contract.createdAt);
    const modifiedAt = new Date(contract.modifiedAt);
    const base = { contractId: contract.id, contractName: contract.name };

    if (!Number.isNaN(createdAt.getTime())) {
      items.push({
        ...base,
        id: `${contract.id}:created`,
        label: "créé",
        date: createdAt,
      });
    }

    if (
      !Number.isNaN(modifiedAt.getTime()) &&
      modifiedAt.getTime() - createdAt.getTime() > MIN_EDIT_GAP_MS
    ) {
      items.push({
        ...base,
        id: `${contract.id}:modified`,
        label: describeLastChange(contract),
        date: modifiedAt,
      });
    }
  }

  return items
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, MAX_ACTIVITIES);
};

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 24 * 60 * 60 * 1000],
  ["hour", 60 * 60 * 1000],
  ["minute", 60 * 1000],
];

export const formatRelativeTime = (
  date: Date,
  now: Date = new Date(),
): string => {
  const diff = date.getTime() - now.getTime();
  const formatter = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });

  for (const [unit, ms] of RELATIVE_UNITS) {
    if (Math.abs(diff) >= ms) {
      return formatter.format(Math.round(diff / ms), unit);
    }
  }
  return "à l'instant";
};
