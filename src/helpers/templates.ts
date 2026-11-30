// Valeur de `type` (tableau, filtres) d'un modèle qui vaut pour tous les types de contrat
export const TEMPLATE_NO_TYPE = "NONE";

// Modèle créé par un SUPER_ADMIN, visible et utilisable par tous
export const isGlobalTemplate = (template: { shared?: boolean }): boolean =>
  template.shared === true;

// Le back calcule `editable` pour l'utilisateur courant. Un modèle pas encore
// enregistré n'a pas ce champ: il est modifiable.
export const canModifyTemplate = (template: { editable?: boolean }): boolean =>
  template.editable !== false;
