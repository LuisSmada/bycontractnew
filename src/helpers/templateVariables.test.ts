import { describe, expect, it } from "vitest";
import {
  applyVariableValues,
  crossCheckVariables,
  EMPTY_VARIABLE,
  initialVariableValues,
  slugifyKey,
  toVariableRequest,
  validateVariable,
  validateVariableValue,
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

describe("slugifyKey", () => {
  it("génère un identifiant valide à partir du nom du champ", () => {
    expect(slugifyKey("Nom du client")).toBe("nom_du_client");
    expect(slugifyKey("  Date de début (prévue) ")).toBe(
      "date_de_debut_prevue",
    );
    expect(slugifyKey("2027 prix")).toBe("champ_2027_prix");
    expect(slugifyKey("???")).toBe("");
  });
});

describe("validateVariableValue", () => {
  it("exige une valeur pour un champ obligatoire et contrôle le type", () => {
    expect(
      validateVariableValue(variable({ required: true }), "  "),
    ).toBeDefined();
    expect(validateVariableValue(variable({}), "")).toBeNull();
    expect(
      validateVariableValue(variable({ type: "NUMBER" }), "abc"),
    ).toBeDefined();
    expect(
      validateVariableValue(variable({ type: "NUMBER" }), "12,5"),
    ).toBeNull();
  });
});

describe("applyVariableValues", () => {
  const doc = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Entre {{ Client.Nom }} et {{prix}}, " },
          { type: "text", text: "le {{debut}}.", marks: [{ type: "bold" }] },
        ],
      },
    ],
  };
  const variables = [
    variable({ key: "client.nom", defaultValue: "Jules" }),
    variable({ key: "prix", type: "CURRENCY" }),
    variable({ key: "debut", type: "DATE" }),
  ];

  it("remplace les repères par les valeurs, mises en forme selon le type", () => {
    const result = applyVariableValues(doc, variables, {
      "client.nom": "Jules",
      prix: "1500",
      debut: "2027-03-01",
    });
    const [first, second] = result.content[0].content as {
      text: string;
      marks?: unknown[];
    }[];

    expect(first.text).toMatch(/^Entre Jules et 1\s?500,00\s€, $/u);
    expect(second.text).toBe("le 01/03/2027.");
    expect(second.marks).toEqual([{ type: "bold" }]);
  });

  it("laisse visible le repère d'un champ resté vide", () => {
    const result = applyVariableValues(doc, variables, {
      "client.nom": "Jules",
      prix: "",
    });
    const [first] = result.content[0].content as { text: string }[];
    expect(first.text).toBe("Entre Jules et {{prix}}, ");
  });

  it("met un montant dans la devise choisie, euros par défaut", () => {
    const amount = [variable({ key: "prix", type: "CURRENCY" })];
    const text = (currencies: Record<string, string>) =>
      (
        applyVariableValues(
          {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "{{prix}}" }],
              },
            ],
          },
          amount,
          { prix: "1500" },
          currencies,
        ).content[0].content as { text: string }[]
      )[0].text.replace(/\s/g, " ");

    expect(text({})).toBe("1 500,00 €");
    expect(text({ prix: "GBP" })).toContain("£");
    expect(text({ prix: "USD" })).toContain("$");
  });

  it("propose la valeur par défaut au départ du formulaire", () => {
    expect(initialVariableValues(variables)).toEqual({
      "client.nom": "Jules",
      prix: "",
      debut: "",
    });
  });
});
