import { EContractStatus } from "../model/entities";
import { IListContractResponse } from "../types/apiResponseType";

export enum EDeadlineType {
  EXPIRATION = "EXPIRATION",
  RENEWAL = "RENEWAL",
  NOTICE_PERIOD = "NOTICE_PERIOD",
  CUSTOM = "CUSTOM",
}

export enum EDeadlineUrgency {
  OVERDUE = "OVERDUE",
  URGENT = "URGENT",
  UPCOMING = "UPCOMING",
  LATER = "LATER",
}

export const URGENT_THRESHOLD_DAYS = 30;
export const UPCOMING_THRESHOLD_DAYS = 90;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type TDeadlineContract = Pick<
  IListContractResponse,
  | "id"
  | "name"
  | "status"
  | "archived"
  | "autoRenew"
  | "expirationDate"
  | "noticePeriodDays"
  | "company"
  | "particularStakeholder"
>;

export interface IDeadline {
  id: string;
  type: EDeadlineType;
  contractId: string;
  contractName: string;
  partyName: string;
  dueDate: Date;
  daysLeft: number;
  urgency: EDeadlineUrgency;
}

// Les dates API sont des jours calendaires: on évite les décalages de fuseau
// en reconstruisant une date locale à minuit à partir de YYYY-MM-DD.
const parseCalendarDate = (value: string): Date | null => {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return new Date(year, month - 1, day);
};

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const getDeadlineUrgency = (daysLeft: number): EDeadlineUrgency => {
  if (daysLeft < 0) return EDeadlineUrgency.OVERDUE;
  if (daysLeft <= URGENT_THRESHOLD_DAYS) return EDeadlineUrgency.URGENT;
  if (daysLeft <= UPCOMING_THRESHOLD_DAYS) return EDeadlineUrgency.UPCOMING;
  return EDeadlineUrgency.LATER;
};

const getPartyName = (contract: TDeadlineContract): string => {
  if (contract.company) {
    return contract.company.name;
  }
  if (contract.particularStakeholder) {
    return `${contract.particularStakeholder.firstName} ${contract.particularStakeholder.lastName}`;
  }
  return "Aucun tiers associé";
};

// Seuls les contrats signés et non archivés portent des échéances à surveiller.
const isTrackedContract = (contract: TDeadlineContract): boolean =>
  !contract.archived &&
  (contract.status === EContractStatus.SIGNED ||
    contract.status === EContractStatus.ACTIVE);

export const deriveContractDeadlines = (
  contract: TDeadlineContract,
  now: Date = new Date(),
): IDeadline[] => {
  if (!isTrackedContract(contract) || !contract.expirationDate) {
    return [];
  }

  const expiration = parseCalendarDate(contract.expirationDate);
  if (!expiration) {
    return [];
  }

  const today = startOfDay(now);
  const partyName = getPartyName(contract);

  const build = (type: EDeadlineType, dueDate: Date): IDeadline => {
    const daysLeft = Math.round(
      (dueDate.getTime() - today.getTime()) / MS_PER_DAY,
    );
    return {
      id: `${contract.id}:${type}`,
      type,
      contractId: contract.id,
      contractName: contract.name,
      partyName,
      dueDate,
      daysLeft,
      urgency: getDeadlineUrgency(daysLeft),
    };
  };

  const deadlines: IDeadline[] = [
    build(
      contract.autoRenew ? EDeadlineType.RENEWAL : EDeadlineType.EXPIRATION,
      expiration,
    ),
  ];

  // La vraie date critique est la fin du préavis, pas la date d'expiration.
  if (contract.noticePeriodDays && contract.noticePeriodDays > 0) {
    const noticeDate = new Date(expiration);
    noticeDate.setDate(noticeDate.getDate() - contract.noticePeriodDays);
    deadlines.push(build(EDeadlineType.NOTICE_PERIOD, noticeDate));
  }

  return deadlines;
};

export const deriveDeadlines = (
  contracts: TDeadlineContract[],
  now: Date = new Date(),
): IDeadline[] =>
  contracts
    .flatMap((contract) => deriveContractDeadlines(contract, now))
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

export const isDeadlineCritical = (deadline: IDeadline): boolean =>
  deadline.urgency === EDeadlineUrgency.OVERDUE ||
  deadline.urgency === EDeadlineUrgency.URGENT;

export const isContractAtRisk = (
  contract: TDeadlineContract,
  now: Date = new Date(),
): boolean => deriveContractDeadlines(contract, now).some(isDeadlineCritical);

export const DEADLINE_TYPE_LABELS: Record<EDeadlineType, string> = {
  [EDeadlineType.EXPIRATION]: "Expiration du contrat",
  [EDeadlineType.RENEWAL]: "Reconduction tacite",
  [EDeadlineType.NOTICE_PERIOD]: "Fin du préavis",
  [EDeadlineType.CUSTOM]: "Échéance personnalisée",
};

export const describeDaysLeft = (daysLeft: number): string => {
  if (daysLeft < 0) {
    return `En retard de ${Math.abs(daysLeft)} jour(s)`;
  }
  if (daysLeft === 0) {
    return "Aujourd'hui";
  }
  return `Dans ${daysLeft} jour(s)`;
};
