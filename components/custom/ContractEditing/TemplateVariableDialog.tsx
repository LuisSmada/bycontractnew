"use client";

import { FC, useState } from "react";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ITemplateVariable } from "@/src/types/apiResponseType";
import {
  EMPTY_VARIABLE,
  MAX_VARIABLE_KEY_LENGTH,
  MAX_VARIABLE_OPTIONS,
  validateVariable,
  VARIABLE_TYPE_LABELS,
  VARIABLE_TYPES,
} from "@/src/helpers/templateVariables";
import { TTemplateVariableType } from "@/src/types/apiResponseType";

interface ITemplateVariableDialog {
  isOpen: boolean;
  onClose: () => void;
  // Renseigné: modification de cette variable (sinon création)
  variable?: ITemplateVariable | null;
  // Clé proposée à la création (variable utilisée dans le texte mais non définie)
  suggestedKey?: string;
  // Les autres variables du modèle: sert au contrôle d'unicité des clés
  others: ITemplateVariable[];
  onSave: (variable: ITemplateVariable) => void;
}

const FIELD_CLASS =
  "w-full text-xs font-medium border rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-ui-surface focus:border-ui-brand outline-none text-ui-text";

const fieldBorder = (hasError: boolean) =>
  hasError ? "border-red-500" : "border-ui-border";

// Monté seulement quand le dialogue est ouvert: le formulaire repart de zéro
const DialogBody: FC<Omit<ITemplateVariableDialog, "isOpen">> = ({
  onClose,
  variable,
  suggestedKey,
  others,
  onSave,
}) => {
  const isEdit = !!variable;
  const [draft, setDraft] = useState<ITemplateVariable>(
    variable ?? { ...EMPTY_VARIABLE, key: suggestedKey ?? "" },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = <K extends keyof ITemplateVariable>(
    field: K,
    value: ITemplateVariable[K],
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Changer de type remet à zéro la valeur par défaut; les options n'existent que pour SELECT
  const changeType = (type: TTemplateVariableType) => {
    setDraft((prev) => ({
      ...prev,
      type,
      defaultValue: null,
      options: type === "SELECT" ? (prev.options ?? [""]) : null,
    }));
    setErrors({});
  };

  const updateOption = (index: number, value: string) =>
    setField(
      "options",
      (draft.options ?? []).map((o, i) => (i === index ? value : o)),
    );

  const handleSubmit = () => {
    const validationErrors = validateVariable(draft, others);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSave({
      ...draft,
      key: draft.key.trim(),
      label: draft.label.trim(),
      defaultValue: draft.defaultValue?.trim() || null,
      description: draft.description?.trim() || null,
      options:
        draft.type === "SELECT"
          ? (draft.options ?? []).map((o) => o.trim())
          : null,
    });
    onClose();
  };

  const renderDefaultValueField = () => {
    const value = draft.defaultValue ?? "";
    const className = `${FIELD_CLASS} ${fieldBorder(!!errors.defaultValue)}`;

    if (draft.type === "BOOLEAN") {
      return (
        <select
          id="variable-default"
          value={value}
          onChange={(e) => setField("defaultValue", e.target.value || null)}
          className={className}
        >
          <option value="">Aucune</option>
          <option value="true">Oui</option>
          <option value="false">Non</option>
        </select>
      );
    }
    if (draft.type === "SELECT") {
      return (
        <select
          id="variable-default"
          value={value}
          onChange={(e) => setField("defaultValue", e.target.value || null)}
          className={className}
        >
          <option value="">Aucune</option>
          {(draft.options ?? [])
            .filter((o) => o.trim())
            .map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
        </select>
      );
    }
    return (
      <input
        id="variable-default"
        type={draft.type === "DATE" ? "date" : "text"}
        inputMode={
          draft.type === "NUMBER" || draft.type === "CURRENCY"
            ? "decimal"
            : undefined
        }
        value={value}
        onChange={(e) => setField("defaultValue", e.target.value || null)}
        className={className}
      />
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="variable-key"
            className="text-[11px] font-semibold text-ui-text"
          >
            Clé
          </label>
          <Input
            id="variable-key"
            value={draft.key}
            maxLength={MAX_VARIABLE_KEY_LENGTH}
            onChange={(e) => setField("key", e.target.value)}
            placeholder="client.nom"
            className={`text-xs font-mono ${fieldBorder(!!errors.key)}`}
          />
          {errors.key ? (
            <p className="text-[10px] text-red-500 font-medium">{errors.key}</p>
          ) : (
            <p className="text-[10px] text-ui-textSubtle">
              Utilisée dans le texte : {"{{"}
              {draft.key || "cle"}
              {"}}"}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="variable-label"
            className="text-[11px] font-semibold text-ui-text"
          >
            Libellé
          </label>
          <Input
            id="variable-label"
            value={draft.label}
            maxLength={200}
            onChange={(e) => setField("label", e.target.value)}
            placeholder="Nom du client"
            className="text-xs"
          />
          <p className="text-[10px] text-ui-textSubtle">Par défaut : la clé.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="variable-type"
            className="text-[11px] font-semibold text-ui-text"
          >
            Type
          </label>
          <select
            id="variable-type"
            value={draft.type}
            onChange={(e) =>
              changeType(e.target.value as TTemplateVariableType)
            }
            className={`${FIELD_CLASS} border-ui-border`}
          >
            {VARIABLE_TYPES.map((type) => (
              <option key={type} value={type}>
                {VARIABLE_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="variable-default"
            className="text-[11px] font-semibold text-ui-text"
          >
            Valeur par défaut
          </label>
          {renderDefaultValueField()}
          {errors.defaultValue && (
            <p className="text-[10px] text-red-500 font-medium">
              {errors.defaultValue}
            </p>
          )}
        </div>
      </div>

      {draft.type === "SELECT" && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-ui-text">
            Options ({(draft.options ?? []).length}/{MAX_VARIABLE_OPTIONS})
          </p>
          {(draft.options ?? []).map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                placeholder={`Option ${index + 1}`}
                aria-label={`Option ${index + 1}`}
                className="text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setField(
                    "options",
                    (draft.options ?? []).filter((_, i) => i !== index),
                  )
                }
                className="h-8 w-8 p-0 text-ui-textSubtle hover:text-red-600"
                title="Retirer cette option"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
          {(draft.options ?? []).length < MAX_VARIABLE_OPTIONS && (
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                setField("options", [...(draft.options ?? []), ""])
              }
              className="text-xs font-semibold text-ui-brand flex items-center gap-1.5 px-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter une option
            </Button>
          )}
          {errors.options && (
            <p className="text-[10px] text-red-500 font-medium">
              {errors.options}
            </p>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="variable-description"
          className="text-[11px] font-semibold text-ui-text"
        >
          Description (facultatif)
        </label>
        <textarea
          id="variable-description"
          rows={2}
          maxLength={500}
          value={draft.description ?? ""}
          onChange={(e) => setField("description", e.target.value || null)}
          placeholder="Aide affichée à la personne qui remplit le contrat"
          className={`${FIELD_CLASS} border-ui-border`}
        />
      </div>

      <label className="flex items-center gap-3 cursor-pointer">
        <Checkbox
          checked={draft.required}
          onCheckedChange={(value) => setField("required", value)}
          className="w-4 h-4 cursor-pointer data-checked:bg-ui-brand"
        />
        <span className="text-xs font-semibold text-ui-text">
          Valeur obligatoire
        </span>
      </label>

      {isEdit && draft.key !== variable?.key && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          Renommer la clé ne modifie pas le texte : remplacez aussi {"{{"}
          {variable?.key}
          {"}}"} dans le document.
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className="text-xs font-semibold"
        >
          Annuler
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6"
        >
          {isEdit ? "Enregistrer la variable" : "Ajouter la variable"}
        </Button>
      </div>
    </div>
  );
};

export const TemplateVariableDialog: FC<ITemplateVariableDialog> = ({
  isOpen,
  onClose,
  ...rest
}) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogContent className="sm:max-w-lg bg-ui-surface rounded-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-ui-text">
          {rest.variable ? "Modifier la variable" : "Nouvelle variable"}
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Champ à remplir à chaque création d&apos;un contrat depuis ce modèle.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} {...rest} />}
    </DialogContent>
  </Dialog>
);
