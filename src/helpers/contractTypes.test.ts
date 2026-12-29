import { describe, expect, it } from "vitest";
import {
  EContractCategory,
  EContractFieldMode,
  EContractType,
  IContractTypeInfo,
} from "../model/entities";
import {
  FALLBACK_CONTRACT_TYPES,
  getContractFieldRules,
  getContractTypeLabel,
  getFieldLabel,
} from "./contractTypes";

const serverNda: IContractTypeInfo = {
  code: EContractType.NDA,
  label: "NDA",
  category: EContractCategory.PARTNERS,
  typicallyRenewable: false,
  fields: { value: { mode: EContractFieldMode.REQUIRED, label: "Montant" } },
};

describe("getContractFieldRules", () => {
  it("préfère les règles du back à celles de secours", () => {
    const rules = getContractFieldRules(EContractType.NDA, [serverNda]);
    expect(rules.value).toEqual({
      mode: EContractFieldMode.REQUIRED,
      label: "Montant",
    });
    // Un champ non précisé par le back est facultatif
    expect(rules.noticePeriodDays.mode).toBe(EContractFieldMode.OPTIONAL);
  });

  it("utilise les règles de secours quand le back n'envoie pas fields", () => {
    const withoutFields: IContractTypeInfo = {
      ...serverNda,
      fields: undefined,
    };
    const rules = getContractFieldRules(EContractType.NDA, [withoutFields]);
    expect(rules.noticePeriodDays.mode).toBe(EContractFieldMode.HIDDEN);
    expect(rules.value.mode).toBe(EContractFieldMode.HIDDEN);
  });

  it("rend tout facultatif sans type", () => {
    const rules = getContractFieldRules(null);
    expect(
      Object.values(rules).every(
        (rule) => rule.mode === EContractFieldMode.OPTIONAL,
      ),
    ).toBe(true);
  });

  it("applique les libellés propres à un CDI", () => {
    const rules = getContractFieldRules(EContractType.CDI);
    expect(getFieldLabel(rules, "value")).toBe("Rémunération annuelle brute");
    expect(getFieldLabel(rules, "noticePeriodDays")).toBe("Préavis");
    expect(rules.expirationDate.mode).toBe(EContractFieldMode.HIDDEN);
  });
});

describe("libellé de l'avenant", () => {
  it("précise qu'il s'agit du contrat de travail", () => {
    expect(
      getContractTypeLabel(EContractType.AVENANT, FALLBACK_CONTRACT_TYPES),
    ).toBe("Avenant au contrat de travail");
  });
});
