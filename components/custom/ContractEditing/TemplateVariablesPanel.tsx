"use client";

import { FC, useMemo, useState } from "react";
import { AlertTriangle, Braces, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ITemplateVariable } from "@/src/types/apiResponseType";
import {
  crossCheckVariables,
  docToPlainText,
  MAX_TEMPLATE_VARIABLES,
  VARIABLE_TYPE_LABELS,
} from "@/src/helpers/templateVariables";
import { TemplateVariableDialog } from "./TemplateVariableDialog";

interface ITemplateVariablesPanel {
  variables: ITemplateVariable[];
  // Corps Tiptap du modèle: sert au contrôle croisé en direct
  body: unknown;
  isReadOnly: boolean;
  onChange: (variables: ITemplateVariable[]) => void;
  onInsertVariable: (key: string) => void;
}

interface IDialogState {
  // Index de la variable modifiée; null = création
  index: number | null;
  suggestedKey?: string;
}

export const TemplateVariablesPanel: FC<ITemplateVariablesPanel> = ({
  variables,
  body,
  isReadOnly,
  onChange,
  onInsertVariable,
}) => {
  const [dialog, setDialog] = useState<IDialogState | null>(null);

  const { undefinedVariables, unusedVariables } = useMemo(
    () => crossCheckVariables(variables, docToPlainText(body)),
    [variables, body],
  );

  const editedVariable =
    dialog && dialog.index !== null ? variables[dialog.index] : null;

  const handleSave = (variable: ITemplateVariable) => {
    if (dialog && dialog.index !== null) {
      onChange(variables.map((v, i) => (i === dialog.index ? variable : v)));
    } else {
      onChange([...variables, variable]);
    }
  };

  const isFull = variables.length >= MAX_TEMPLATE_VARIABLES;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[10px] font-extrabold text-ui-textSubtle uppercase tracking-widest">
          Champs à remplir
        </h4>
        <span className="text-[9px] bg-ui-brand/10 text-ui-brand px-1.5 py-0.5 rounded font-bold">
          {variables.length}
        </span>
      </div>

      {!isReadOnly && (
        <Button
          type="button"
          onClick={() => setDialog({ index: null })}
          disabled={isFull}
          title={
            isFull
              ? `Un modèle est limité à ${MAX_TEMPLATE_VARIABLES} variables.`
              : undefined
          }
          className="w-full border border-dashed border-ui-border rounded-lg px-3 py-2 bg-ui-bg flex items-center justify-center gap-2 hover:bg-ui-surface hover:border-ui-brand hover:text-ui-brand text-ui-textSubtle text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          Ajouter un champ
        </Button>
      )}

      <p className="text-[11px] text-ui-textSubtle leading-relaxed">
        Un champ est une information qui change d&apos;un contrat à l&apos;autre
        (nom du client, montant, date...). Insérez-le dans le texte : il y
        apparaît sous la forme <code>{"{{repère}}"}</code>, remplacée par la
        valeur saisie quand vous créez un contrat à partir de ce modèle.
      </p>

      {variables.length === 0 ? null : (
        <ul className="space-y-2">
          {variables.map((variable, index) => (
            <li
              key={`${variable.key}-${index}`}
              className="p-2.5 rounded-xl border border-ui-separator bg-ui-bg space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ui-text truncate">
                  {variable.label || variable.key}
                </span>
                <div className="flex items-center shrink-0">
                  {!isReadOnly && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onInsertVariable(variable.key)}
                        className="h-6 px-1.5 gap-1 text-[11px] font-semibold text-ui-brand"
                        title="Insérer ce champ dans le texte, à l'endroit du curseur"
                      >
                        <Braces className="w-3.5 h-3.5" />
                        Insérer
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setDialog({ index })}
                        className="h-6 w-6 p-0 text-ui-textSubtle hover:text-ui-brand"
                        title="Modifier"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() =>
                          onChange(variables.filter((_, i) => i !== index))
                        }
                        className="h-6 w-6 p-0 text-ui-textSubtle hover:text-red-600"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-ui-textSubtle">
                {VARIABLE_TYPE_LABELS[variable.type]}
                {variable.required ? " · obligatoire" : ""}
                {variable.defaultValue
                  ? ` · pré-rempli : ${variable.defaultValue}`
                  : ""}
              </p>
              <code className="block text-[10px] text-ui-textSubtle/80 truncate">
                {`{{${variable.key}}}`}
              </code>
            </li>
          ))}
        </ul>
      )}

      {(undefinedVariables.length > 0 || unusedVariables.length > 0) && (
        <div className="p-3 border border-amber-200 bg-amber-50 rounded-xl space-y-2">
          <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4" />À vérifier
          </p>
          {undefinedVariables.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] text-amber-900">
                Repères présents dans le texte sans champ associé (cliquez pour
                créer le champ) :
              </p>
              <div className="flex flex-wrap gap-1.5">
                {undefinedVariables.map((key) =>
                  isReadOnly ? (
                    <code
                      key={key}
                      className="text-[11px] px-1.5 py-0.5 rounded bg-amber-100"
                    >
                      {`{{${key}}}`}
                    </code>
                  ) : (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setDialog({ index: null, suggestedKey: key })
                      }
                      title="Créer le champ correspondant"
                      className="text-[11px] px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 cursor-pointer"
                    >
                      <code>{`{{${key}}}`}</code>
                    </button>
                  ),
                )}
              </div>
            </div>
          )}
          {unusedVariables.length > 0 && (
            <p className="text-[11px] text-amber-900">
              Champs jamais insérés dans le texte : {unusedVariables.join(", ")}
              .
            </p>
          )}
        </div>
      )}

      <TemplateVariableDialog
        isOpen={dialog !== null}
        onClose={() => setDialog(null)}
        variable={editedVariable}
        suggestedKey={dialog?.suggestedKey}
        others={variables.filter((_, i) => i !== dialog?.index)}
        onSave={handleSave}
      />
    </div>
  );
};
