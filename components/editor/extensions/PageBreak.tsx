import { Node, isNodeSelection, mergeAttributes } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";

// Permet à TypeScript de connaître la nouvelle commande
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pageBreak: {
      setPageBreak: () => ReturnType;
    };
  }
}

export const PageBreak = Node.create({
  name: "pageBreak",
  // Avant HardBreak (qui utilise aussi Mod-Enter) et HorizontalRule (qui lit aussi
  // <hr>), mais après Paragraph (1000): le premier bloc du schéma est celui que
  // ProseMirror crée par défaut (document vide, ligne ajoutée après un saut).
  priority: 500,
  group: "block",
  selectable: true,

  // Ce que Tiptap lit quand il charge un document existant
  parseHTML() {
    return [{ tag: 'hr[data-type="page-break"]' }];
  },

  // Ce que Tiptap écrit dans le DOM
  renderHTML({ HTMLAttributes }) {
    return [
      "hr",
      mergeAttributes(HTMLAttributes, {
        "data-type": "page-break",
        class: "page-break",
      }),
    ];
  },

  // Même mécanique que la ligne horizontale de Tiptap: le saut est inséré une
  // seule fois, puis le curseur se place dans le paragraphe qui suit (créé au besoin).
  addCommands() {
    return {
      setPageBreak:
        () =>
        ({ chain, state }) => {
          const { selection } = state;
          const { $from, $to } = selection;
          const current = chain();

          if ($from.parentOffset === 0) {
            current.insertContentAt(
              { from: Math.max($from.pos - 1, 0), to: $to.pos },
              { type: this.name },
            );
          } else if (isNodeSelection(selection)) {
            current.insertContentAt($to.pos, { type: this.name });
          } else {
            current.insertContent({ type: this.name });
          }

          return current
            .command(({ tr, dispatch }) => {
              if (dispatch) {
                const { $to: $end } = tr.selection;
                const posAfter = $end.end();

                if ($end.nodeAfter) {
                  if ($end.nodeAfter.isTextblock) {
                    tr.setSelection(TextSelection.create(tr.doc, $end.pos + 1));
                  } else if ($end.nodeAfter.isBlock) {
                    tr.setSelection(NodeSelection.create(tr.doc, $end.pos));
                  } else {
                    tr.setSelection(TextSelection.create(tr.doc, $end.pos));
                  }
                } else {
                  const paragraph =
                    $end.parent.type.contentMatch.defaultType?.create();
                  if (paragraph) {
                    tr.insert(posAfter, paragraph);
                    tr.setSelection(TextSelection.create(tr.doc, posAfter + 1));
                  }
                }
                tr.scrollIntoView();
              }
              return true;
            })
            .run();
        },
    };
  },

  // Le raccourci standard de Word (Ctrl+Entrée ou Cmd+Entrée)
  addKeyboardShortcuts() {
    return {
      "Mod-Enter": () => this.editor.commands.setPageBreak(),
    };
  },
});
