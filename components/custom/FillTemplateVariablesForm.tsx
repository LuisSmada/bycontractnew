"use client";

import { FC, useState } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ITemplateVariable } from "@/src/types/apiResponseType";
import { DEFAULT_CURRENCY, SUPPORTED_CURRENCIES } from "@/src/helpers/currency";
import {
  initialVariableValues,
  validateVariableValue,
} from "@/src/helpers/templateVariables";

interface IFillTemplateVariablesForm {
  templateName: string;
  variables: ITemplateVariable[];
  onSubmit: (
    values: Record<string, string>,
    currencies: Record<string, string>,
  ) => void;
  // Ouvre le contrat sans rien remplacer: les repères restent à compléter dans le texte
  onSkip: () => void;
  onBack: () => void;
}

const FIELD_CLASS =
  "w-full text-sm border rounded-lg px-3 py-2 bg-ui-bg focus:bg-ui-surface focus:border-ui-brand outline-none text-ui-text";

export const FillTemplateVariablesForm: FC<IFillTemplateVariablesForm> = ({
  templateName,
  variables,
  onSubmit,
  onSkip,
  onBack,
}) => {
  const [values, setValues] = useState(() => initialVariableValues(variables));
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Devise de chaque champ de type montant (euros par défaut)
  const [currencies, setCurrencies] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      variables
        .filter((v) => v.type === "CURRENCY")
        .map((v) => [v.key, DEFAULT_CURRENCY]),
    ),
  );

  const setValue = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = () => {
    const nextErrors: Record<string, string> = {};
    for (const variable of variables) {
      const error = validateVariableValue(variable, values[variable.key] ?? "");
      if (error) {
        nextErrors[variable.key] = error;
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onSubmit(values, currencies);
  };

  const renderInput = (variable: ITemplateVariable) => {
    const id = `fill-${variable.key}`;
    const value = values[variable.key] ?? "";
    const className = `${FIELD_CLASS} ${errors[variable.key] ? "border-red-500" : "border-ui-border"}`;

    switch (variable.type) {
      case "CURRENCY":
        return (
          <div className="flex gap-2">
            <Input
              id={id}
              value={value}
              inputMode="decimal"
              placeholder="Ex : 1500"
              onChange={(e) => setValue(variable.key, e.target.value)}
              className={`text-sm flex-1 ${errors[variable.key] ? "border-red-500" : ""}`}
            />
            <select
              aria-label={`Devise de ${variable.label || variable.key}`}
              value={currencies[variable.key] ?? DEFAULT_CURRENCY}
              onChange={(e) =>
                setCurrencies((prev) => ({
                  ...prev,
                  [variable.key]: e.target.value,
                }))
              }
              className="w-24 text-sm font-semibold border border-ui-border rounded-lg px-2 bg-ui-bg focus:bg-ui-surface focus:border-ui-brand outline-none text-ui-text"
            >
              {SUPPORTED_CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code}
                </option>
              ))}
            </select>
          </div>
        );
      case "LONG_TEXT":
        return (
          <textarea
            id={id}
            rows={3}
            value={value}
            onChange={(e) => setValue(variable.key, e.target.value)}
            className={className}
          />
        );
      case "BOOLEAN":
        return (
          <select
            id={id}
            value={value}
            onChange={(e) => setValue(variable.key, e.target.value)}
            className={className}
          >
            <option value="">Non renseigné</option>
            <option value="true">Oui</option>
            <option value="false">Non</option>
          </select>
        );
      case "SELECT":
        return (
          <select
            id={id}
            value={value}
            onChange={(e) => setValue(variable.key, e.target.value)}
            className={className}
          >
            <option value="">Choisir...</option>
            {(variable.options ?? []).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        );
      case "DATE":
        return (
          <input
            id={id}
            type="date"
            value={value}
            onChange={(e) => setValue(variable.key, e.target.value)}
            className={className}
          />
        );
      default:
        return (
          <Input
            id={id}
            value={value}
            inputMode={variable.type === "NUMBER" ? "decimal" : undefined}
            onChange={(e) => setValue(variable.key, e.target.value)}
            className={`text-sm ${errors[variable.key] ? "border-red-500" : ""}`}
          />
        );
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-ui-bg p-6">
      <div className="max-w-xl mx-auto bg-ui-surface border border-ui-separator rounded-2xl shadow-sm p-6 space-y-5">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-xl bg-ui-brand/10 text-ui-brand flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-ui-text">
            Informations du contrat
          </h1>
          <p className="text-xs text-ui-textSubtle leading-relaxed">
            Le modèle « {templateName} » demande {variables.length} information
            {variables.length > 1 ? "s" : ""}. Elles seront insérées dans le
            texte du contrat, à la place des repères du modèle. Vous pourrez
            ensuite modifier le texte librement.
          </p>
        </div>

        <div className="space-y-4">
          {variables.map((variable) => (
            <div key={variable.key} className="space-y-1.5">
              <label
                htmlFor={`fill-${variable.key}`}
                className="text-xs font-semibold text-ui-text"
              >
                {variable.label || variable.key}
                {variable.required && (
                  <span className="text-red-500 ml-0.5">*</span>
                )}
              </label>
              {renderInput(variable)}
              {errors[variable.key] ? (
                <p className="text-[11px] text-red-500 font-medium">
                  {errors[variable.key]}
                </p>
              ) : (
                variable.description && (
                  <p className="text-[11px] text-ui-textSubtle">
                    {variable.description}
                  </p>
                )
              )}
            </div>
          ))}
        </div>

        <p className="text-[11px] text-ui-textSubtle">
          Un champ laissé vide garde son repère dans le texte, à compléter
          vous-même.
        </p>

        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
            className="text-xs font-semibold flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onSkip}
              className="text-xs font-semibold"
            >
              Passer cette étape
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6"
            >
              Continuer
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
