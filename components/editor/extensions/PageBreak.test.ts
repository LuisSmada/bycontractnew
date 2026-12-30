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

  it("laisse le paragraphe comme bloc par défaut d'un document vide", () => {
    const current = createEditor("");
    current.commands.clearContent();
    expect(blockTypes(current)).toEqual(["paragraph"]);
  });
});
