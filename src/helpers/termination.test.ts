import { describe, expect, it } from "vitest";
import { buildTerminateRequest } from "./termination";

describe("buildTerminateRequest", () => {
  it("n'envoie aucun corps quand rien n'est renseigné", () => {
    expect(buildTerminateRequest("", "   ")).toBeUndefined();
  });

  it("n'envoie que les champs renseignés", () => {
    expect(buildTerminateRequest("2026-12-31", "")).toEqual({
      terminationDate: "2026-12-31",
    });
    expect(buildTerminateRequest("", " Prestation non conforme ")).toEqual({
      reason: "Prestation non conforme",
    });
  });
});
