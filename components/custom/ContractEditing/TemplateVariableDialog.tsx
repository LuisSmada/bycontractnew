"use client";

import { FC, useState } from "react";
import { AlertCircle, ChevronDown, Plus, Trash2 } from "lucide-react";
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
import { DatePicker } from "@/components/custom/DatePicker";
import { SimpleSelect } from "@/components/custom/SimpleSelect";
import {
  ITemplateVariable,
  TTemplateVariableType,
} from "@/src/types/apiResponseType";
import {
  EMPTY_VARIABLE,
  MAX_VARIABLE_KEY_LENGTH,
  MAX_VARIABLE_OPTIONS,
  slugifyKey,
  validateVariable,
  VARIABLE_TYPE_LABELS,
  VARIABLE_TYPES,
} from "@/src/helpers/templateVariables";

interface ITemplateVariableDialog {
  isOpen: boolean;
  onClose: () => void;
  // Renseigné: modification de ce champ (sinon création)
  variable?: ITemplateVariable | null;
  // Repère proposé à la création (utilisé dans le texte mais non défini)
  suggestedKey?: string;
  // Les autres champs du modèle: sert au contrôle d'unicité des identifiants
  others: ITemplateVariable[];
  onSave: (variable: ITemplateVariable) => void;
}

const FIELD_CLASS =
  "w-full text-xs font-medium border rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-ui-surface focus:border-ui-brand outline-none text-ui-text";

// Valeur interne de l'option « Aucune » (la liste déroulante gère mal "")
const NO_VALUE = "__none__";

const fieldBorder = (hasError: boolean) =>
  hasError ? "border-red-500" : "border-ui-border";

const TYPE_HINTS: Record<TTemplateVariableType, string> = {
  TEXT: "Une courte réponse : un nom, une ville, une référence...",
  LONG_TEXT:
    "Une réponse de plusieurs lignes : une adresse, une description...",
  NUMBER: "Un nombre : une quantité, une durée...",
  CURRENCY:
    "Un montant. La devise (euro, livre, dollar...) est choisie à la création du contrat.",
  DATE: "Une date, affichée sous la forme 01/03/2027.",
  BOOLEAN: "Oui ou Non.",
  SELECT: "Un choix parmi une liste que vous définissez.",
};

const HelpText: FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[10px] text-ui-textSubtle leading-relaxed">{children}</p>
);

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
  // L'identifiant suit le nom du champ tant qu'on n'y a pas touché; une
  // modification ou un repère déjà présent dans le texte le fige.
  const [isKeyCustom, setIsKeyCustom] = useState(isEdit || !!suggestedKey);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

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

  const changeLabel = (label: string) => {
    setDraft((prev) => ({
      ...prev,
      label,
      key: isKeyCustom ? prev.key : slugifyKey(label),
    }));
    setErrors((prev) => {
      const { key: _key, ...rest } = prev;
      void _key;
      return rest;
    });
  };

  const changeKey = (key: string) => {
    setIsKeyCustom(true);
    setField("key", key);
  };

  // Changer de type remet à zéro la valeur par défaut; les choix n'existent que pour SELECT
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
      // L'identifiant n'est visible que dans les options avancées
      if (validationErrors.key && draft.key.trim()) {
        setIsAdvancedOpen(true);
      }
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

    if (draft.type === "BOOLEAN" || draft.type === "SELECT") {
      const choices =
        draft.type === "BOOLEAN"
          ? [
              { value: "true", label: "Oui" },
              { value: "false", label: "Non" },
            ]
          : (draft.options ?? [])
              .filter((o) => o.trim())
              .map((option) => ({ value: option, label: option }));
      return (
        <SimpleSelect
          id="variable-default"
          value={value || NO_VALUE}
          onChange={(next) =>
            setField("defaultValue", next === NO_VALUE ? null : next)
          }
          options={[{ value: NO_VALUE, label: "Aucune" }, ...choices]}
          className={errors.defaultValue ? "border-red-500" : undefined}
        />
      );
    }
    if (draft.type === "DATE") {
      return (
        <DatePicker
          id="variable-default"
          value={value}
          onChange={(next) => setField("defaultValue", next || null)}
          className={errors.defaultValue ? "border-red-500" : undefined}
        />
      );
    }
    return (
      <input
        id="variable-default"
        type="text"
        inputMode={
          draft.type === "NUMBER" || draft.type === "CURRENCY"
            ? "decimal"
            : undefined
        }
        value={value}
        onChange={(e) => setField("defaultValue", e.target.value || null)}
        placeholder={draft.type === "TEXT" ? "Ex : Jules Martin" : undefined}
        className={className}
      />
    );
  };

  // Sans identifiant, c'est le nom du champ qui manque côté utilisateur
  const labelError = errors.key && !draft.key.trim() ? errors.key : null;
  const keyError = errors.key && draft.key.trim() ? errors.key : null;
  const placeholderText = `{{${draft.key || "..."}}}`;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="variable-label"
          className="text-[11px] font-semibold text-ui-text"
        >
          Nom du champ
        </label>
        <Input
          id="variable-label"
          value={draft.label}
          maxLength={200}
          onChange={(e) => changeLabel(e.target.value)}
          placeholder="Ex : Nom du client"
          className={`text-xs ${fieldBorder(!!labelError)}`}
        />
        {labelError ? (
          <p className="text-[10px] text-red-500 font-medium">
            Donnez un nom au champ.
          </p>
        ) : (
          <HelpText>
            C&apos;est la question posée à la personne qui crée un contrat à
            partir de ce modèle.
          </HelpText>
        )}
      </div>

      <div className="rounded-lg bg-ui-brand/5 border border-ui-brand/20 px-3 py-2 space-y-1">
        <p className="text-[11px] text-ui-text">
          Dans le texte du modèle, ce champ apparaîtra sous la forme{" "}
          <code className="font-semibold">{placeholderText}</code>.
        </p>
        <HelpText>
          À la création d&apos;un contrat, ce repère est remplacé par la valeur
          saisie.
        </HelpText>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="variable-type"
            className="text-[11px] font-semibold text-ui-text"
          >
            Type de réponse
          </label>
          <SimpleSelect
            id="variable-type"
            value={draft.type}
            onChange={(value) => changeType(value as TTemplateVariableType)}
            options={VARIABLE_TYPES.map((type) => ({
              value: type,
              label: VARIABLE_TYPE_LABELS[type],
            }))}
          />
          <HelpText>{TYPE_HINTS[draft.type]}</HelpText>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="variable-default"
            className="text-[11px] font-semibold text-ui-text"
          >
            Valeur pré-remplie (facultatif)
          </label>
          {renderDefaultValueField()}
          {errors.defaultValue ? (
            <p className="text-[10px] text-red-500 font-medium">
              {errors.defaultValue}
            </p>
          ) : (
            <HelpText>
              Proposée automatiquement à la création du contrat. Elle peut être
              modifiée.
            </HelpText>
          )}
        </div>
      </div>

      {draft.type === "SELECT" && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-ui-text">
            Choix proposés ({(draft.options ?? []).length}/
            {MAX_VARIABLE_OPTIONS})
          </p>
          {(draft.options ?? []).map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                placeholder={`Choix ${index + 1}`}
                aria-label={`Choix ${index + 1}`}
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
                title="Retirer ce choix"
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
              Ajouter un choix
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
          Aide à la saisie (facultatif)
        </label>
        <textarea
          id="variable-description"
          rows={2}
          maxLength={500}
          value={draft.description ?? ""}
          onChange={(e) => setField("description", e.target.value || null)}
          placeholder="Ex : Raison sociale telle qu'elle figure sur le Kbis"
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
          Réponse obligatoire
        </span>
      </label>

      <div className="border-t border-ui-separator pt-3 space-y-2">
        <button
          type="button"
          onClick={() => setIsAdvancedOpen((prev) => !prev)}
          className="flex items-center gap-1.5 text-[11px] font-semibold text-ui-textSubtle hover:text-ui-text cursor-pointer"
        >
          Options avancées
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${isAdvancedOpen ? "rotate-180" : ""}`}
          />
        </button>
        {isAdvancedOpen && (
          <div className="space-y-1.5">
            <label
              htmlFor="variable-key"
              className="text-[11px] font-semibold text-ui-text"
            >
              Identifiant dans le texte
            </label>
            <Input
              id="variable-key"
              value={draft.key}
              maxLength={MAX_VARIABLE_KEY_LENGTH}
              onChange={(e) => changeKey(e.target.value)}
              placeholder="client.nom"
              className={`text-xs font-mono ${fieldBorder(!!keyError)}`}
            />
            {keyError ? (
              <p className="text-[10px] text-red-500 font-medium">{keyError}</p>
            ) : (
              <HelpText>
                Généré à partir du nom du champ. Lettres, chiffres, « _ » ou « .
                » uniquement, sans espace. Utile seulement pour écrire le repère
                à la main dans le texte.
              </HelpText>
            )}
          </div>
        )}
      </div>

      {isEdit && draft.key !== variable?.key && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          Changer l&apos;identifiant ne modifie pas le texte : remplacez aussi{" "}
          {"{{"}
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
          {isEdit ? "Enregistrer le champ" : "Ajouter le champ"}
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
          {rest.variable ? "Modifier le champ" : "Nouveau champ à remplir"}
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle leading-relaxed">
          Un champ est une information qui change d&apos;un contrat à
          l&apos;autre (nom du client, montant, date de début...). Vous
          l&apos;insérez dans le texte du modèle ; à chaque nouveau contrat, la
          valeur saisie prend sa place.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} {...rest} />}
    </DialogContent>
  </Dialog>
);
