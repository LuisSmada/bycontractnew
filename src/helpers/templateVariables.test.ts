import { describe, expect, it } from "vitest";
import {
  crossCheckVariables,
  EMPTY_VARIABLE,
  toVariableRequest,
  validateVariable,
} from "./templateVariables";

const variable = (overrides: Partial<typeof EMPTY_VARIABLE>) => ({
  ...EMPTY_VARIABLE,
  key: "client.nom",
  ...overrides,
});

describe("validateVariable", () => {
  it("accepte une clé valide et refuse une clé mal formée ou en double", () => {
    expect(validateVariable(variable({}), [])).toEqual({});
    expect(
      validateVariable(variable({ key: "1client" }), []).key,
    ).toBeDefined();
    expect(
      validateVariable(variable({ key: "client nom" }), []).key,
    ).toBeDefined();
    expect(
      validateVariable(variable({ key: "CLIENT.NOM" }), [variable({})]).key,
    ).toMatch(/existe déjà/);
  });

  it("contrôle la valeur par défaut selon le type", () => {
    expect(
      validateVariable(variable({ type: "NUMBER", defaultValue: "abc" }), [])
        .defaultValue,
    ).toBeDefined();
    expect(
      validateVariable(
        variable({ type: "DATE", defaultValue: "2027-02-30" }),
        [],
      ).defaultValue,
    ).toBeDefined();
    expect(
      validateVariable(
        variable({ type: "DATE", defaultValue: "2027-02-28" }),
        [],
      ),
    ).toEqual({});
  });

  it("exige des options distinctes et une valeur par défaut parmi elles pour une liste", () => {
    const select = variable({ type: "SELECT", options: ["Silver", "Gold"] });
    expect(validateVariable({ ...select, defaultValue: "Gold" }, [])).toEqual(
      {},
    );
    expect(
      validateVariable({ ...select, defaultValue: "Bronze" }, []).defaultValue,
    ).toBeDefined();
    expect(
      validateVariable({ ...select, options: [] }, []).options,
    ).toBeDefined();
    expect(
      validateVariable({ ...select, options: ["A", "A"] }, []).options,
    ).toBeDefined();
  });
});

describe("toVariableRequest", () => {
  it("omet les champs vides et les options hors liste", () => {
    expect(toVariableRequest(variable({ label: " ", options: ["x"] }))).toEqual(
      { key: "client.nom", type: "TEXT", required: false },
    );
  });
});

describe("crossCheckVariables", () => {
  it("repère les variables non définies et non utilisées", () => {
    const result = crossCheckVariables(
      [variable({ key: "client.nom" }), variable({ key: "niveau" })],
      "Entre {{ Client.Nom }} et {{prix}}",
    );

    expect(result.undefinedVariables).toEqual(["prix"]);
    expect(result.unusedVariables).toEqual(["niveau"]);
  });
});
