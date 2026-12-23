import { describe, expect, it } from "vitest";
import { hasPlaceholders, splitPlaceholders } from "./legalText";

describe("splitPlaceholders", () => {
  it("isole les champs à compléter du reste du texte", () => {
    expect(
      splitPlaceholders("Siège : [À compléter : adresse], France."),
    ).toEqual([
      { text: "Siège : ", isPlaceholder: false },
      { text: "[À compléter : adresse]", isPlaceholder: true },
      { text: ", France.", isPlaceholder: false },
    ]);
  });

  it("laisse intact un texte sans champ", () => {
    expect(splitPlaceholders("Texte simple")).toEqual([
      { text: "Texte simple", isPlaceholder: false },
    ]);
    expect(hasPlaceholders("Texte simple")).toBe(false);
    expect(hasPlaceholders("[À compléter : x]")).toBe(true);
  });
});
