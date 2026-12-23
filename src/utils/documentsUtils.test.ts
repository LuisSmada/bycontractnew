import { describe, expect, it } from "vitest";
import { EContractsListTabs, EContractStatus } from "../model/entities";
import {
  canBeTerminated,
  canBeUnarchived,
  getTerminationNote,
  isContractArchived,
  isTerminationScheduled,
  sanitizeDocumentStatus,
} from "./documentsUtils";

describe("archivage des contrats expirés ou résiliés", () => {
  it("considère un contrat expiré ou résilié comme archivé même si le back ne l'a pas encore posé", () => {
    expect(isContractArchived(EContractStatus.EXPIRED, false)).toBe(true);
    expect(isContractArchived(EContractStatus.TERMINATED, false)).toBe(true);
    expect(isContractArchived(EContractStatus.ACTIVE, false)).toBe(false);
    expect(isContractArchived(EContractStatus.DRAFT, true)).toBe(true);
  });

  it("interdit de désarchiver un contrat expiré ou résilié, pas un brouillon abandonné", () => {
    expect(canBeUnarchived(EContractStatus.EXPIRED, true)).toBe(false);
    expect(canBeUnarchived(EContractStatus.TERMINATED, true)).toBe(false);
    expect(canBeUnarchived(EContractStatus.DRAFT, true)).toBe(true);
    expect(canBeUnarchived(EContractStatus.DRAFT, false)).toBe(false);
  });

  it("classe un contrat expiré dans l'onglet Archivés", () => {
    const { tabClass } = sanitizeDocumentStatus(
      EContractStatus.EXPIRED,
      isContractArchived(EContractStatus.EXPIRED, false),
    );
    expect(tabClass).toBe(EContractsListTabs.ARCHIVED);
  });
});

describe("isTerminationScheduled", () => {
  const today = new Date(2026, 11, 6);

  it("reconnaît une fin future sur un contrat encore en vigueur", () => {
    expect(
      isTerminationScheduled(EContractStatus.ACTIVE, "2026-12-31", today),
    ).toBe(true);
    expect(
      isTerminationScheduled(EContractStatus.SIGNED, "2026-12-07", today),
    ).toBe(true);
  });

  it("ignore une date passée, du jour, absente ou un contrat déjà résilié", () => {
    expect(
      isTerminationScheduled(EContractStatus.ACTIVE, "2026-12-06", today),
    ).toBe(false);
    expect(isTerminationScheduled(EContractStatus.ACTIVE, null, today)).toBe(
      false,
    );
    expect(
      isTerminationScheduled(EContractStatus.TERMINATED, "2027-01-01", today),
    ).toBe(false);
  });
});

describe("résiliation d'un contrat", () => {
  it("n'est possible que pour un contrat signé ou actif, non archivé", () => {
    expect(canBeTerminated(EContractStatus.SIGNED, false)).toBe(true);
    expect(canBeTerminated(EContractStatus.ACTIVE, false)).toBe(true);
    expect(canBeTerminated(EContractStatus.ACTIVE, true)).toBe(false);
    expect(canBeTerminated(EContractStatus.DRAFT, false)).toBe(false);
    expect(canBeTerminated(EContractStatus.AWAITING_SIGNATURE, false)).toBe(
      false,
    );
    expect(canBeTerminated(EContractStatus.TERMINATED, true)).toBe(false);
  });

  it("explique pourquoi elle est impossible, et se tait quand elle est possible", () => {
    expect(getTerminationNote(EContractStatus.DRAFT, false)).toContain(
      "supprimez-le",
    );
    expect(
      getTerminationNote(EContractStatus.AWAITING_SIGNATURE, false),
    ).toContain("pas encore signé");
    expect(getTerminationNote(EContractStatus.TERMINATED, true)).toContain(
      "définitive",
    );
    expect(getTerminationNote(EContractStatus.EXPIRED, true)).toContain(
      "expiré",
    );
    expect(getTerminationNote(EContractStatus.ACTIVE, false)).toBeNull();
    expect(getTerminationNote(EContractStatus.ACTIVE, true)).toContain(
      "archivé",
    );
  });
});
