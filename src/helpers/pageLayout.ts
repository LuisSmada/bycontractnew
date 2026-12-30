import { IPageBlock, IPageLayout } from "../model/entities";

// Zone imprimable d'une page A4 avec les marges de 20 mm du PDF (297 - 40 = 257 mm)
export const PAGE_CONTENT_HEIGHT = (257 / 25.4) * 96;

// Répartit les blocs sur des pages comme le fera le PDF: un bloc qui ne tient
// plus passe à la page suivante, et un saut de page termine la page en cours.
export const computePageLayout = (
  blocks: IPageBlock[],
  pageHeight: number = PAGE_CONTENT_HEIGHT,
): IPageLayout => {
  const breaks: IPageLayout["breaks"] = [];
  let used = 0;
  let previousMargin = 0;
  let isPageStart = true;

  blocks.forEach((block, index) => {
    if (block.isPageBreak) {
      breaks.push({ index, fill: pageHeight - used, manual: true });
      used = 0;
      isPageStart = true;
      return;
    }

    // Les marges voisines fusionnent; la première d'une page ne compte pas
    const gap = isPageStart ? 0 : Math.max(previousMargin, block.marginTop);
    if (!isPageStart && used + gap + block.height > pageHeight) {
      breaks.push({ index, fill: pageHeight - used, manual: false });
      used = block.height;
    } else {
      used += gap + block.height;
    }
    // Un bloc plus haut qu'une page (long tableau) déborde sur les suivantes
    while (used > pageHeight) {
      used -= pageHeight;
    }
    previousMargin = block.marginBottom;
    isPageStart = false;
  });

  return { breaks, lastPageFill: pageHeight - used };
};
