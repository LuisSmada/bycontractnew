import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

const VARIABLE_PATTERN = /\{\{\s*[A-Za-z][A-Za-z0-9_.]*\s*\}\}/g;

// Position (début, fin) de chaque repère {{clé}} dans un texte
export const findVariableRanges = (
  text: string,
): { from: number; to: number }[] =>
  Array.from(text.matchAll(VARIABLE_PATTERN), (match) => ({
    from: match.index,
    to: match.index + match[0].length,
  }));

const buildDecorations = (doc: ProseMirrorNode): DecorationSet => {
  const decorations: Decoration[] = [];

  doc.descendants((node, pos) => {
    if (!node.isTextblock) {
      return true;
    }

    // Texte du paragraphe recollé: un repère partiellement en gras reste détecté.
    // Un noeud non texte (image, saut de ligne) vaut un caractère, comme dans le document.
    let text = "";
    node.forEach((child) => {
      text += child.isText ? (child.text ?? "") : "\uFFFC";
    });

    for (const { from, to } of findVariableRanges(text)) {
      decorations.push(
        Decoration.inline(pos + 1 + from, pos + 1 + to, {
          class: "template-variable",
        }),
      );
    }
    return false;
  });

  return DecorationSet.create(doc, decorations);
};

// Met en surbrillance les repères {{clé}} sans toucher au contenu enregistré
// (simple décoration d'affichage). À n'activer que pour les modèles.
export const TemplateVariableHighlight = Extension.create({
  name: "templateVariableHighlight",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("templateVariableHighlight"),
        state: {
          init: (_, { doc }) => buildDecorations(doc),
          apply: (transaction, previous) =>
            transaction.docChanged
              ? buildDecorations(transaction.doc)
              : previous,
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
        },
      }),
    ];
  },
});
