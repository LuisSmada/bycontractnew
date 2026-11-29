import { Table } from "@tiptap/extension-table";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// Table avec attribut `borders` (true par défaut). Quand il vaut false:
// - dans l'éditeur, une décoration pose data-borders="false" sur le conteneur
//   (le node view de Tiptap n'affiche pas les attributs propres au nœud);
// - dans le HTML exporté (PDF), l'attribut est posé directement sur <table>.
// Le CSS correspondant rend les bordures transparentes.
export const TableWithBorders = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      borders: {
        default: true,
        parseHTML: (element) =>
          element.getAttribute("data-borders") !== "false",
        renderHTML: (attributes) =>
          attributes.borders === false ? { "data-borders": "false" } : {},
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      new Plugin({
        props: {
          decorations: (state) => {
            const decorations: Decoration[] = [];

            state.doc.descendants((node, pos) => {
              if (node.type.name === "table") {
                if (node.attrs.borders === false) {
                  decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      "data-borders": "false",
                    }),
                  );
                }
                return false;
              }
              return true;
            });

            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
