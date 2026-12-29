import { EUserRole } from "../model/entities";
import { TTemplateScope } from "../types/apiResponseType";

// Valeur de `type` (tableau, filtres) d'un modèle qui vaut pour tous les types de contrat
export const TEMPLATE_NO_TYPE = "NONE";

// Modèle créé par un SUPER_ADMIN, visible et utilisable par tous
export const isGlobalTemplate = (template: {
  scope?: TTemplateScope;
}): boolean => template.scope === "GLOBAL";

// Les dates (création, modification) d'un modèle BYCONTRACT ne sont montrées
// qu'aux SUPER_ADMIN; les utilisateurs voient seulement leurs modèles datés.
export const canSeeTemplateDates = (
  template: { scope?: TTemplateScope },
  isSuperAdmin: boolean,
): boolean => !isGlobalTemplate(template) || isSuperAdmin;

// Le back calcule `editable` pour l'utilisateur courant. S'il est absent, un
// modèle global n'est modifiable que par un SUPER_ADMIN; un modèle pas encore
// enregistré (sans scope) est modifiable.
export const canModifyTemplate = (
  template: { scope?: TTemplateScope; editable?: boolean },
  role?: EUserRole,
): boolean => {
  if (template.editable !== undefined) {
    return template.editable;
  }
  return !isGlobalTemplate(template) || role === EUserRole.SUPER_ADMIN;
};
