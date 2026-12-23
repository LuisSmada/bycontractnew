interface ITextPart {
  text: string;
  isPlaceholder: boolean;
}

// Sépare un texte en morceaux normaux et en champs « [À compléter : ... ] » pour
// pouvoir surligner ces derniers
export const splitPlaceholders = (text: string): ITextPart[] => {
  const parts: ITextPart[] = [];
  let last = 0;

  for (const match of text.matchAll(/\[À compléter[^\]]*\]/g)) {
    if (match.index > last) {
      parts.push({ text: text.slice(last, match.index), isPlaceholder: false });
    }
    parts.push({ text: match[0], isPlaceholder: true });
    last = match.index + match[0].length;
  }

  if (last < text.length) {
    parts.push({ text: text.slice(last), isPlaceholder: false });
  }
  return parts;
};

export const hasPlaceholders = (text: string): boolean =>
  /\[À compléter[^\]]*\]/.test(text);
