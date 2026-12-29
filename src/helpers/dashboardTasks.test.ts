import { describe, expect, it } from "vitest";
import { EContractStatus, EContractType } from "../model/entities";
import {
  ESignatureRequestStatus,
  IListContractResponse,
} from "../types/apiResponseType";
import { IDeadlineResponse } from "../types/deadlineLetterTypes";
import { buildDashboardTasks, getAtRiskContractIds } from "./dashboardTasks";
import { formatMoney } from "./currency";

const NOW = new Date("2026-12-29T10:00:00");

const deadline = (over: Partial<IDeadlineResponse>): IDeadlineResponse =>
  ({
    id: "d1",
    contractId: "c1",
    contractName: "Contrat Acme",
    party: { type: "COMPANY", id: "p1", name: "Acme" },
    title: "",
    type: "NOTICE_PERIOD",
    status: "OPEN",
    workflowState: "TO_HANDLE",
    daysLeft: 10,
    urgency: "URGENT",
    currency: "EUR",
    amountAtStake: 12000,
    ...over,
  }) as IDeadlineResponse;

const contract = (
  over: Partial<IListContractResponse>,
): IListContractResponse =>
  ({
    id: "c1",
    name: "Contrat Acme",
    status: EContractStatus.ACTIVE,
    type: EContractType.SERVICE,
    archived: false,
    modifiedAt: "2026-12-19T10:00:00",
    signatureRequestStatus: null,
    ...over,
  }) as IListContractResponse;

describe("buildDashboardTasks", () => {
  it("ne retient que les échéances ouvertes en retard ou urgentes", () => {
    const tasks = buildDashboardTasks(
      [
        deadline({ id: "late", urgency: "OVERDUE", daysLeft: -3 }),
        deadline({ id: "later", urgency: "LATER", daysLeft: 200 }),
        deadline({ id: "soon", urgency: "UPCOMING", daysLeft: 60 }),
        deadline({ id: "done", status: "DONE", urgency: "URGENT" }),
      ],
      [contract({})],
      NOW,
    );
    expect(tasks.map((t) => t.id)).toEqual(["deadline:late"]);
  });

  it("renvoie vers l'échéance, pas vers le contrat", () => {
    const [task] = buildDashboardTasks(
      [deadline({ id: "abc" })],
      [contract({})],
      NOW,
    );
    expect(task.href).toBe("/fr/deadlines/abc");
    expect(task.description).toContain(
      `${formatMoney(12000, "EUR", 0)} en jeu`,
    );
  });

  it("signale une lettre déjà en cours au lieu de redemander une décision", () => {
    const [task] = buildDashboardTasks(
      [deadline({ workflowState: "LETTER_AWAITING_SIGNATURE" })],
      [contract({})],
      NOW,
    );
    expect(task.description).toContain("Lettre en attente de signature");
    expect(task.description).not.toContain("Décidez");
  });

  it("distingue une signature refusée ou expirée d'une signature en attente", () => {
    const tasks = buildDashboardTasks(
      [],
      [
        contract({
          id: "pending",
          status: EContractStatus.AWAITING_SIGNATURE,
          signatureRequestStatus: ESignatureRequestStatus.PENDING,
        }),
        contract({
          id: "declined",
          status: EContractStatus.AWAITING_SIGNATURE,
          signatureRequestStatus: ESignatureRequestStatus.DECLINED,
        }),
        contract({
          id: "expired",
          status: EContractStatus.AWAITING_SIGNATURE,
          signatureRequestStatus: ESignatureRequestStatus.EXPIRED,
        }),
        contract({ id: "draft", status: EContractStatus.DRAFT }),
      ],
      NOW,
    );
    expect(tasks.map((t) => [t.id, t.severity])).toEqual([
      ["signature:declined", "critical"],
      ["signature:expired", "critical"],
      ["signature:pending", "warning"],
    ]);
    expect(tasks[2].alert).toBe("Signature en attente depuis 10 jour(s)");
  });

  it("place les tâches critiques avant les autres", () => {
    const tasks = buildDashboardTasks(
      [
        deadline({ id: "far", daysLeft: 25 }),
        deadline({ id: "near", daysLeft: 3 }),
      ],
      [
        contract({
          id: "s",
          status: EContractStatus.AWAITING_SIGNATURE,
          signatureRequestStatus: ESignatureRequestStatus.DECLINED,
        }),
      ],
      NOW,
    );
    expect(tasks.map((t) => t.id)).toEqual([
      "deadline:near",
      "signature:s",
      "deadline:far",
    ]);
  });
});

describe("getAtRiskContractIds", () => {
  it("liste les contrats qui portent une échéance critique ouverte", () => {
    const ids = getAtRiskContractIds([
      deadline({ contractId: "a", urgency: "OVERDUE" }),
      deadline({ contractId: "b", urgency: "UPCOMING" }),
      deadline({ contractId: "c", status: "DISMISSED" }),
    ]);
    expect([...ids]).toEqual(["a"]);
  });
});
