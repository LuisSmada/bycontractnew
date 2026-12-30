import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatForDateInput, sanitizeDate } from "@/src/helpers/generic";
import {
  getCurrencyInfo,
  getCurrencySymbol,
  normalizeCurrency,
  SUPPORTED_CURRENCIES,
} from "@/src/helpers/currency";
import { getFieldLabel } from "@/src/helpers/contractTypes";
import {
  getNoticeDeadlineBeforeEffective,
  hasStoredValue,
} from "@/src/helpers/contractTerms";
import { BellRing, CalendarDays, RefreshCw } from "lucide-react";
import { DatePicker } from "@/components/custom/DatePicker";
import { SimpleSelect } from "@/components/custom/SimpleSelect";
import React, { FC } from "react";
import {
  EContractFieldMode,
  TContractEditorContract,
  TContractFieldKey,
  TContractFieldRules,
} from "@/src/model/entities";

interface IContractModality {
  isReadOnly: boolean;
  document: TContractEditorContract | null;
  // Champs affichés, obligatoires ou libellés selon le type du contrat
  fields: TContractFieldRules;
  // Le type n'a pas changé depuis l'ouverture: une valeur déjà enregistrée dans
  // un champ masqué reste visible, en lecture seule
  showStoredHidden: boolean;
  // Erreurs par champ (dates, montant, préavis)
  errors?: Record<string, string>;
  onContractValueChange: (val: string) => void;
  onContractCurrencyChange: (val: string) => void;
  onContractEffectiveDateChange: (val: string) => void;
  onContractExpirationDateChange: (val: string) => void;
  onContractAutoRenewChange: (val: boolean) => void;
  onContractNoticePeriodChange: (val: number | null) => void;
}

const FIELD_ERROR_CLASS = "border-red-500";

const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((item) => ({
  value: item.code,
  label: item.code,
}));

const FieldError: FC<{ message?: string }> = ({ message }) =>
  message ? (
    <p role="alert" className="text-[10px] text-red-500 font-medium">
      {message}
    </p>
  ) : null;

export const ContractModality: FC<IContractModality> = ({
  document,
  isReadOnly,
  fields,
  showStoredHidden,
  errors = {},
  onContractValueChange,
  onContractCurrencyChange,
  onContractEffectiveDateChange,
  onContractExpirationDateChange,
  onContractAutoRenewChange,
  onContractNoticePeriodChange,
}) => {
  // Un contrat sans devise est en euros
  const currency = normalizeCurrency(document?.currency);
  const currencyInfo = getCurrencyInfo(currency);
  const symbol = getCurrencySymbol(currency);

  const isHidden = (key: TContractFieldKey) =>
    fields[key].mode === EContractFieldMode.HIDDEN;
  const isRequired = (key: TContractFieldKey) =>
    fields[key].mode === EContractFieldMode.REQUIRED;
  const isStoredHidden = (key: TContractFieldKey) =>
    isHidden(key) && showStoredHidden && hasStoredValue(key, document ?? {});
  const isVisible = (key: TContractFieldKey) =>
    !isHidden(key) || isStoredHidden(key);
  // Un champ masqué qui garde une valeur n'est plus modifiable
  const isLocked = (key: TContractFieldKey) => isReadOnly || isHidden(key);
  const labelOf = (key: TContractFieldKey) =>
    `${getFieldLabel(fields, key)}${isRequired(key) ? " *" : ""}`;

  const showValue = isVisible("value");
  const showEffective = isVisible("effectiveDate");
  const showExpiration = isVisible("expirationDate");
  const showNotice = isVisible("noticePeriodDays");
  const showAutoRenew = isVisible("autoRenew");

  const hasRequired = (
    ["value", "effectiveDate", "expirationDate", "noticePeriodDays"] as const
  ).some((key) => isVisible(key) && isRequired(key));
  const hasStoredHiddenField = (
    [
      "value",
      "effectiveDate",
      "expirationDate",
      "noticePeriodDays",
      "autoRenew",
    ] as const
  ).some(isStoredHidden);

  // Avec un libellé propre au type (loyer, salaire), « HT » ne s'applique plus
  const valueLabel = fields.value.label
    ? labelOf("value")
    : `${labelOf("value")} (${currencyInfo.tax.short})`;
  const valueHint = fields.value.label
    ? `${currencyInfo.label} (${currencyInfo.country})`
    : `${currencyInfo.label} (${currencyInfo.country}) · montant ${currencyInfo.tax.long}`;

  const expirationLabel =
    document?.autoRenew && !isHidden("autoRenew")
      ? "Prochaine reconduction"
      : labelOf("expirationDate");

  const earlyNoticeDeadline =
    showEffective && showExpiration && showNotice
      ? getNoticeDeadlineBeforeEffective(document ?? {})
      : null;

  return (
    <div className="space-y-4">
      <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest border-t border-ui-separator/60 pt-6">
        Modalités
      </h4>

      {hasRequired && (
        <p className="text-[10px] text-ui-textSubtle">
          * Obligatoire pour envoyer le contrat en signature.
        </p>
      )}
      {hasStoredHiddenField && (
        <p className="text-[10px] text-ui-textSubtle bg-ui-bg border border-ui-separator/60 rounded-lg p-2">
          Certains champs ne s&apos;appliquent pas à ce type de contrat : leur
          valeur déjà enregistrée est conservée, en lecture seule.
        </p>
      )}

      {/* Valeur du Contrat & Devise */}
      {showValue && (
        <div className="space-y-1.5">
          <label
            htmlFor="contract-value"
            className="text-xs font-semibold text-ui-text/80"
          >
            {valueLabel}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1 flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-3 text-xs font-bold text-ui-textSubtle/80"
              >
                {symbol}
              </span>
              <Input
                id="contract-value"
                type="number"
                min={0}
                onChange={(e) => onContractValueChange(e.target.value)}
                value={document?.value ?? ""}
                placeholder="0.00"
                disabled={isLocked("value")}
                className={`w-full text-xs font-medium border border-ui-separator rounded-lg ${symbol.length > 1 ? "pl-12" : "pl-8"} pr-3 py-2 bg-ui-bg focus:bg-white focus-visible:ring-1 focus-visible:ring-ui-brand outline-none transition-all disabled:opacity-60 ${errors.value ? FIELD_ERROR_CLASS : ""}`}
              />
            </div>
            <SimpleSelect
              ariaLabel="Devise du contrat"
              value={currency}
              onChange={onContractCurrencyChange}
              disabled={isLocked("value")}
              options={CURRENCY_OPTIONS}
              className="w-22 h-auto! py-2 font-bold"
            />
          </div>
          <p className="text-[9px] text-ui-textSubtle">{valueHint}</p>
          <FieldError message={errors.value} />
        </div>
      )}

      {/* Tacite reconduction: avant les dates, elle change le libellé de l'échéance */}
      {showAutoRenew && (
        <div className="flex items-center justify-between p-3 bg-ui-bg border border-ui-separator rounded-xl">
          <div className="flex items-center gap-2">
            <RefreshCw
              className={`w-4 h-4 ${document?.autoRenew ? "text-ui-brand" : "text-ui-textSubtle/80"}`}
            />
            <div>
              <p className="text-xs font-semibold text-ui-text/90">
                {labelOf("autoRenew")}
              </p>
              <p className="text-[9px] text-ui-textSubtle mt-0.5">
                Renouvellement automatique
              </p>
            </div>
          </div>
          {/* Toggle Button stylisé Tailwind */}
          <Switch
            checked={document?.autoRenew ?? false}
            onClick={() => onContractAutoRenewChange(!document?.autoRenew)}
            disabled={isLocked("autoRenew")}
            className={`shrink-0 cursor-pointer  ${document?.autoRenew ? "data-checked:bg-ui-brand" : "data-checked:bg-ui-border"} `}
          />
        </div>
      )}
      {/* Dates d'Effet et Expiration */}
      {(showEffective || showExpiration) && (
        <div className="space-y-3">
          {showEffective && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-ui-text/80 flex items-center gap-1">
                <CalendarDays className="w-3 h-3 text-ui-textSubtle/80" />
                {labelOf("effectiveDate")}
              </label>
              <DatePicker
                ariaLabel={labelOf("effectiveDate")}
                value={formatForDateInput(document?.effectiveDate ?? "")}
                onChange={onContractEffectiveDateChange}
                disabled={isLocked("effectiveDate")}
              />
            </div>
          )}
          {showExpiration && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-ui-text/80 flex items-center gap-1">
                <CalendarDays className="w-3 h-3 text-ui-textSubtle/80" />
                {expirationLabel}
              </label>
              <DatePicker
                ariaLabel={expirationLabel}
                value={formatForDateInput(document?.expirationDate ?? "")}
                min={
                  formatForDateInput(document?.effectiveDate ?? "") || undefined
                }
                onChange={onContractExpirationDateChange}
                disabled={isLocked("expirationDate")}
                className={errors.expirationDate ? FIELD_ERROR_CLASS : ""}
              />
            </div>
          )}
        </div>
      )}
      {showExpiration && <FieldError message={errors.expirationDate} />}

      {/* Préavis */}
      {showNotice && (
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-ui-text/80 flex items-center gap-1">
            <BellRing className="w-3 h-3 text-ui-textSubtle/80" />
            {fields.noticePeriodDays.label
              ? labelOf("noticePeriodDays")
              : `${labelOf("noticePeriodDays")} (jours)`}
          </label>
          <Input
            type="number"
            min={0}
            value={document?.noticePeriodDays ?? ""}
            onChange={(e) =>
              onContractNoticePeriodChange(
                e.target.value === ""
                  ? null
                  : Math.max(0, Number(e.target.value)),
              )
            }
            placeholder="Ex : 90"
            disabled={isLocked("noticePeriodDays")}
            className={`w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus-visible:ring-1 focus-visible:ring-ui-brand outline-none transition-all disabled:opacity-60 ${errors.noticePeriodDays ? FIELD_ERROR_CLASS : ""}`}
          />
          <FieldError message={errors.noticePeriodDays} />
          {earlyNoticeDeadline && (
            <p
              role="status"
              className="text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2"
            >
              Avec ce préavis, la date limite (
              {sanitizeDate(earlyNoticeDeadline)}) tombe avant la prise
              d&apos;effet : elle apparaîtra en retard dans les échéances.
            </p>
          )}
          <p className="text-[9px] text-ui-textSubtle">
            Vous serez alerté avant la date limite pour résilier ou
            s&apos;opposer à la reconduction.
          </p>
        </div>
      )}
    </div>
  );
};
