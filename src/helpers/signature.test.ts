import { describe, expect, it } from "vitest";
import { MAX_SIGNERS, validateSigners } from "./signature";

const signer = (name: string, email: string) => ({ name, email });

describe("validateSigners", () => {
  it("accepte un signataire valide", () => {
    expect(
      validateSigners([signer("Claire Dupont", "claire@acme.fr")]),
    ).toBeNull();
  });

  it("refuse une liste vide ou de plus de 5 signataires", () => {
    expect(validateSigners([])).not.toBeNull();

    const tooMany = Array.from({ length: MAX_SIGNERS + 1 }, (_, i) =>
      signer(`Signataire ${i}`, `s${i}@acme.fr`),
    );
    expect(validateSigners(tooMany)).not.toBeNull();
  });

  it("refuse un nom vide ou un email invalide", () => {
    expect(validateSigners([signer("  ", "a@acme.fr")])).toMatch(/nom/);
    expect(validateSigners([signer("Claire", "pas-un-email")])).toMatch(
      /email/,
    );
  });

  it("refuse les emails en double sans tenir compte de la casse", () => {
    expect(
      validateSigners([
        signer("Claire", "claire@acme.fr"),
        signer("Autre", "CLAIRE@acme.fr"),
      ]),
    ).toMatch(/distincts/);
  });
});
