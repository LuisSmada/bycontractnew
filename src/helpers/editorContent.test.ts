import { describe, expect, it } from "vitest";
import { resolveTemplateContent } from "./editorContent";

const templateBody = { type: "doc", content: [{ type: "paragraph" }] };
const filled = {
  type: "doc",
  content: [{ type: "paragraph", text: "rempli" }],
};

describe("resolveTemplateContent", () => {
  it("ne remplace jamais le texte d'un contrat déjà enregistré par celui de son modèle", () => {
    expect(resolveTemplateContent(true, null, templateBody)).toBeUndefined();
    expect(resolveTemplateContent(true, filled, templateBody)).toBeUndefined();
  });

  it("utilise le texte rempli, sinon le modèle, pour un nouveau contrat", () => {
    expect(resolveTemplateContent(false, filled, templateBody)).toBe(filled);
    expect(resolveTemplateContent(false, null, templateBody)).toBe(
      templateBody,
    );
    expect(resolveTemplateContent(false, null, undefined)).toBeUndefined();
  });
});
