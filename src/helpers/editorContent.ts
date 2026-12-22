// Texte de départ de l'éditeur issu d'un modèle. Il ne vaut que pour un nouveau
// contrat: un contrat déjà enregistré doit toujours ouvrir son propre texte, même
// s'il a été créé depuis un modèle (sinon l'enregistrement écraserait son contenu
// par celui du modèle).
export const resolveTemplateContent = (
  hasSavedDocument: boolean,
  filledContent: object | null,
  templateBody: object | undefined,
): object | undefined =>
  hasSavedDocument ? undefined : (filledContent ?? templateBody);
