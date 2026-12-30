import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { PageBreak } from "./PageBreak";

let editor: Editor | null = null;

const createEditor = (text: string) => {
  editor = new Editor({
    extensions: [StarterKit, PageBreak],
    content: `<p>${text}</p>`,
  });
  editor.commands.focus("end");
  return editor;
};

const blockTypes = (current: Editor) =>
  current.state.doc.content.content.map((node) => node.type.name);

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe("PageBreak", () => {
  it("insère un seul saut, suivi d'un paragraphe où écrire la page suivante", () => {
    const current = createEditor("Page 1");
    current.chain().focus().setPageBreak().run();
    current.commands.insertContent("Page 2");

    expect(blockTypes(current)).toEqual([
      "paragraph",
      "pageBreak",
      "paragraph",
    ]);
    expect(current.state.doc.child(2).textContent).toBe("Page 2");
  });

  it("refuse un saut qui ne ferait qu'ajouter une page blanche", () => {
    const empty = createEditor("");
    expect(empty.commands.setPageBreak()).toBe(false);

    empty.commands.insertContent("Page 1");
    expect(empty.commands.setPageBreak()).toBe(true);
    // Le curseur est juste après le saut: un second saut serait une page vide
    expect(empty.commands.setPageBreak()).toBe(false);
    expect(blockTypes(empty)).toEqual(["paragraph", "pageBreak", "paragraph"]);
  });

  it("refuse un saut à l'intérieur d'une liste", () => {
    const current = createEditor("Article");
    current.commands.toggleBulletList();
    expect(current.commands.setPageBreak()).toBe(false);
  });

  it("laisse le paragraphe comme bloc par défaut d'un document vide", () => {
    const current = createEditor("");
    current.commands.clearContent();
    expect(blockTypes(current)).toEqual(["paragraph"]);
  });
});
