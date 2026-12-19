import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import {
  findVariableRanges,
  TemplateVariableHighlight,
} from "./TemplateVariableHighlight";

describe("findVariableRanges", () => {
  it("repère les {{clé}} avec ou sans espaces et ignore le reste", () => {
    expect(findVariableRanges("Entre {{ client.nom }} et {{prix}}.")).toEqual([
      { from: 6, to: 22 },
      { from: 26, to: 34 },
    ]);
    expect(findVariableRanges("{{ }} {1} {{1abc}} {{a b}}")).toEqual([]);
  });
});

describe("TemplateVariableHighlight", () => {
  const content = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Client : {{ client." },
          { type: "text", text: "nom }}", marks: [{ type: "bold" }] },
          { type: "text", text: " et {{prix}}" },
        ],
      },
    ],
  };

  const highlighted = (extensions: unknown[]) => {
    const editor = new Editor({
      extensions: extensions as never,
      content,
      element: document.createElement("div"),
    });
    const count = editor.view.dom.querySelectorAll(".template-variable").length;
    const html = editor.getHTML();
    editor.destroy();
    return { count, html };
  };

  it("met en surbrillance les repères, même coupés par une mise en forme, sans modifier le contenu", () => {
    const withExtension = highlighted([StarterKit, TemplateVariableHighlight]);
    const without = highlighted([StarterKit]);

    expect(withExtension.count).toBeGreaterThanOrEqual(2);
    expect(without.count).toBe(0);
    expect(withExtension.html).toBe(without.html);
  });
});
