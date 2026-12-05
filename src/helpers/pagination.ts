// Numéros de pages à afficher: toujours la première, la dernière et le voisinage
// de la page courante; "..." remplace les trous. Ex: 1 ... 4 5 6 ... 12
export const getPageItems = (
  current: number,
  total: number,
  siblings = 1,
): (number | "...")[] => {
  if (total <= 5 + siblings * 2) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const start = Math.max(2, current - siblings);
  const end = Math.min(total - 1, current + siblings);
  const items: (number | "...")[] = [1];

  if (start > 2) {
    items.push("...");
  }
  for (let page = start; page <= end; page++) {
    items.push(page);
  }
  if (end < total - 1) {
    items.push("...");
  }
  items.push(total);

  return items;
};
