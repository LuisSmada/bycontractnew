import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, EditorView } from "@tiptap/pm/view";
import { computePageLayout } from "@/src/helpers/pageLayout";
import { IPageBlock, IPageLayout } from "@/src/model/entities";

const paginationKey = new PluginKey<DecorationSet>("pagination");

const measureBlocks = (view: EditorView) => {
  const blocks: IPageBlock[] = [];
  const positions: { from: number; to: number }[] = [];

  view.state.doc.forEach((node, offset) => {
    const dom = view.nodeDOM(offset);
    const isPageBreak = node.type.name === "pageBreak";
    let height = 0;
    let marginTop = 0;
    let marginBottom = 0;
    if (!isPageBreak && dom instanceof HTMLElement) {
      const style = window.getComputedStyle(dom);
      height = dom.offsetHeight;
      marginTop = parseFloat(style.marginTop) || 0;
      marginBottom = parseFloat(style.marginBottom) || 0;
    }
    blocks.push({ height, marginTop, marginBottom, isPageBreak });
    positions.push({ from: offset, to: offset + node.nodeSize });
  });

  return { blocks, positions };
};

const buildDecorations = (
  view: EditorView,
  layout: IPageLayout,
  positions: { from: number; to: number }[],
): DecorationSet => {
  const decorations = layout.breaks.map((item, i) => {
    const style = `--page-fill: ${Math.max(0, item.fill)}px`;
    const { from, to } = positions[item.index];
    if (item.manual) {
      return Decoration.node(from, to, { style });
    }
    // Saut automatique: purement visuel, il n'est pas enregistré dans le document
    const create = () => {
      const element = document.createElement("div");
      element.className = "page-gap";
      element.setAttribute("style", style);
      element.dataset.label = `Page ${i + 2}`;
      element.contentEditable = "false";
      return element;
    };
    return Decoration.widget(from, create, {
      side: -1,
      key: `page-gap-${i}-${Math.round(item.fill)}`,
    });
  });
  return DecorationSet.create(view.state.doc, decorations);
};

// Affiche le document en pages A4, avec passage automatique à la page suivante
export const Pagination = Extension.create({
  name: "pagination",

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: paginationKey,
        state: {
          init: () => DecorationSet.empty,
          apply: (tr, decorations) =>
            tr.getMeta(paginationKey) ?? decorations.map(tr.mapping, tr.doc),
        },
        props: {
          decorations: (state) => paginationKey.getState(state),
        },
        view: (view) => {
          let frame = 0;
          let signature = "";

          const paginate = () => {
            frame = 0;
            if (view.isDestroyed) {
              return;
            }
            const { blocks, positions } = measureBlocks(view);
            const layout = computePageLayout(blocks);
            // Le dernier feuillet garde sa hauteur entière
            view.dom.style.paddingBottom = `${Math.max(0, layout.lastPageFill)}px`;

            const next = JSON.stringify(
              layout.breaks.map((item) => [
                positions[item.index].from,
                Math.round(item.fill),
                item.manual,
              ]),
            );
            if (next === signature) {
              return;
            }
            signature = next;
            view.dispatch(
              view.state.tr
                .setMeta(
                  paginationKey,
                  buildDecorations(view, layout, positions),
                )
                .setMeta("addToHistory", false),
            );
          };

          const schedule = () => {
            if (!frame) {
              frame = window.requestAnimationFrame(paginate);
            }
          };

          // Images et polices chargées après coup changent les hauteurs
          const observer =
            typeof ResizeObserver === "undefined"
              ? null
              : new ResizeObserver(schedule);
          observer?.observe(view.dom);
          view.dom.addEventListener("load", schedule, true);
          schedule();

          return {
            update: schedule,
            destroy: () => {
              window.cancelAnimationFrame(frame);
              observer?.disconnect();
              view.dom.removeEventListener("load", schedule, true);
            },
          };
        },
      }),
    ];
  },
});
