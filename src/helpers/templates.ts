import { ETemplateStatus, EUserRole } from "../model/entities";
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

// Un modèle BYCONTRACT (global) ne se modifie, ne s'archive et ne se supprime que
// par un SUPER_ADMIN, quoi que dise `editable`. Pour les autres modèles, le back
// calcule `editable`; s'il est absent, le modèle est modifiable (dont un modèle
// pas encore enregistré, sans scope).
export const canModifyTemplate = (
  template: { scope?: TTemplateScope; editable?: boolean },
  role?: EUserRole,
): boolean => {
  if (isGlobalTemplate(template) && role !== EUserRole.SUPER_ADMIN) {
    return false;
  }
  return template.editable ?? true;
};

// Les utilisateurs ne voient que les modèles BYCONTRACT publiés (actifs)
export const isTemplateVisibleTo = (
  template: { scope?: TTemplateScope; status: ETemplateStatus },
  isSuperAdmin: boolean,
): boolean =>
  isSuperAdmin ||
  !isGlobalTemplate(template) ||
  template.status === ETemplateStatus.ACTIVE;
