import { describe, expect, it } from "vitest";
import { EContractStatus } from "../model/entities";
import {
  canConfirmLetterSent,
  canPrepareDocuments,
  canReopen,
  getLinkedDocument,
  isLateSentLetter,
  isSystemClosed,
  suggestOutcome,
} from "./deadlineWorkflow";

const open = {
  status: "OPEN" as const,
  type: "NOTICE_PERIOD" as const,
  contractStatus: EContractStatus.ACTIVE,
  workflowState: "TO_HANDLE" as const,
};

describe("clôture et réouverture", () => {
  it("distingue une clôture manuelle d'une clôture système", () => {
    const user = { id: "1", firstName: "A", lastName: "B" };
    expect(canReopen({ status: "DONE", completedBy: user })).toBe(true);
    expect(canReopen({ status: "DONE", completedBy: null })).toBe(false);
    expect(isSystemClosed({ status: "DISMISSED", completedBy: null })).toBe(
      true,
    );
    expect(isSystemClosed({ status: "OPEN", completedBy: null })).toBe(false);
  });
});

describe("canPrepareDocuments", () => {
  it("n'autorise que préavis et reconduction ouverts, non engagés, sur un contrat signé ou actif", () => {
    expect(canPrepareDocuments(open)).toBe(true);
    expect(canPrepareDocuments({ ...open, type: "EXPIRATION" })).toBe(false);
    expect(
      canPrepareDocuments({ ...open, workflowState: "LETTER_DRAFT" }),
    ).toBe(false);
    expect(
      canPrepareDocuments({ ...open, contractStatus: EContractStatus.DRAFT }),
    ).toBe(false);
  });
});

describe("suggestOutcome", () => {
  it("propose le résultat selon le document signé", () => {
    const letter = { id: "l", status: "SIGNED", kind: "TERMINATION" };
    expect(suggestOutcome({ workflowState: "LETTER_SIGNED", letter })).toBe(
      "TERMINATED",
    );
    expect(
      suggestOutcome({
        workflowState: "LETTER_SIGNED",
        letter: { ...letter, kind: "NON_RENEWAL" },
      }),
    ).toBe("NOT_RENEWED");
    expect(
      suggestOutcome({ workflowState: "AMENDMENT_SIGNED", letter: null }),
    ).toBe("RENEGOTIATED");
  });
});

describe("getLinkedDocument", () => {
  it("préfère l'avenant et ignore les échéances closes", () => {
    const letter = { id: "l", status: "DRAFT", kind: "NON_RENEWAL" };
    const amendment = { id: "a", status: "DRAFT" };
    expect(getLinkedDocument({ status: "OPEN", letter, amendment })?.href).toBe(
      "/fr/amendments/a",
    );
    expect(
      getLinkedDocument({ status: "OPEN", letter, amendment: null })?.href,
    ).toBe("/fr/letters/l");
    expect(getLinkedDocument({ status: "DONE", letter, amendment })).toBeNull();
  });
});

describe("étapes de la lettre", () => {
  const letter = { id: "l", status: "SIGNED", kind: "NON_RENEWAL" };

  it("propose de confirmer l'envoi d'une lettre signée seulement", () => {
    expect(
      canConfirmLetterSent({
        status: "OPEN",
        workflowState: "LETTER_SIGNED",
        letter,
      }),
    ).toBe(true);
    expect(
      canConfirmLetterSent({
        status: "OPEN",
        workflowState: "LETTER_DRAFT",
        letter,
      }),
    ).toBe(false);
    expect(
      canConfirmLetterSent({
        status: "DONE",
        workflowState: "LETTER_SIGNED",
        letter,
      }),
    ).toBe(false);
  });

  it("reconnaît une lettre envoyée hors délai", () => {
    expect(
      isLateSentLetter({ status: "OPEN", workflowState: "LETTER_SENT" }),
    ).toBe(true);
    expect(
      isLateSentLetter({ status: "DONE", workflowState: "LETTER_SENT" }),
    ).toBe(false);
  });
});
