import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatForDateInput } from "@/src/helpers/generic";
import {
  getCurrencyInfo,
  getCurrencySymbol,
  normalizeCurrency,
  SUPPORTED_CURRENCIES,
} from "@/src/helpers/currency";
import { TContractEditorContract } from "@/src/types/apiResponseType";
import { BellRing, CalendarDays, RefreshCw } from "lucide-react";
import React, { FC } from "react";

interface IContractModality {
  isReadOnly: boolean;
  document: TContractEditorContract | null;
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

const FieldError: FC<{ message?: string }> = ({ message }) =>
  message ? (
    <p role="alert" className="text-[10px] text-red-500 font-medium">
      {message}
    </p>
  ) : null;

export const ContractModality: FC<IContractModality> = ({
  document,
  isReadOnly,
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

  return (
    <div className="space-y-4">
      <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest border-t border-ui-separator/60 pt-6">
        Modalités
      </h4>

      {/* Valeur du Contrat & Devise */}
      <div className="space-y-1.5">
        <label
          htmlFor="contract-value"
          className="text-xs font-semibold text-ui-text/80"
        >
          Valeur du contrat ({currencyInfo.tax.short})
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
              disabled={isReadOnly}
              className={`w-full text-xs font-medium border border-ui-separator rounded-lg ${symbol.length > 1 ? "pl-12" : "pl-8"} pr-3 py-2 bg-ui-bg focus:bg-white focus-visible:ring-1 focus-visible:ring-ui-brand outline-none transition-all disabled:opacity-60 ${errors.value ? FIELD_ERROR_CLASS : ""}`}
            />
          </div>
          <select
            aria-label="Devise du contrat"
            value={currency}
            onChange={(e) => onContractCurrencyChange(e.target.value)}
            disabled={isReadOnly}
            className="w-20 text-xs font-bold border border-ui-separator rounded-lg px-2 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none text-ui-textSubtle disabled:opacity-60"
          >
            {SUPPORTED_CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code}
              </option>
            ))}
          </select>
        </div>
        <p className="text-[9px] text-ui-textSubtle">
          {currencyInfo.label} ({currencyInfo.country}) · montant{" "}
          {currencyInfo.tax.long}
        </p>
        <FieldError message={errors.value} />
      </div>

      {/* Dates d'Effet et Expiration */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-ui-text/80 flex items-center gap-1">
            <CalendarDays className="w-3 h-3 text-ui-textSubtle/80" />
            {"Date d'effet"}
          </label>
          <input
            type="date"
            onChange={(e) => onContractEffectiveDateChange(e.target.value)}
            disabled={isReadOnly}
            value={formatForDateInput(document?.effectiveDate ?? "")}
            className="w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none transition-all disabled:opacity-60 text-ui-text/80"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-ui-text/80 flex items-center gap-1">
            <CalendarDays className="w-3 h-3 text-ui-textSubtle/80" />
            {document?.autoRenew ? "Prochaine reconduction" : "Échéance"}
          </label>
          <input
            type="date"
            min={formatForDateInput(document?.effectiveDate ?? "") || undefined}
            onChange={(e) => onContractExpirationDateChange(e.target.value)}
            disabled={isReadOnly}
            value={formatForDateInput(document?.expirationDate ?? "")}
            className={`w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none transition-all disabled:opacity-60 text-ui-text/80 ${errors.expirationDate ? FIELD_ERROR_CLASS : ""}`}
          />
        </div>
      </div>
      <FieldError message={errors.expirationDate} />

      {/* Préavis */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold text-ui-text/80 flex items-center gap-1">
          <BellRing className="w-3 h-3 text-ui-textSubtle/80" />
          Préavis (jours)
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
          disabled={isReadOnly}
          className={`w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus-visible:ring-1 focus-visible:ring-ui-brand outline-none transition-all disabled:opacity-60 ${errors.noticePeriodDays ? FIELD_ERROR_CLASS : ""}`}
        />
        <FieldError message={errors.noticePeriodDays} />
        <p className="text-[9px] text-ui-textSubtle">
          Vous serez alerté avant la date limite pour résilier ou s&apos;opposer
          à la reconduction.
        </p>
      </div>

      {/* Renouvellement Tacite (Toggle) */}
      <div className="flex items-center justify-between p-3 bg-ui-bg border border-ui-separator rounded-xl">
        <div className="flex items-center gap-2">
          <RefreshCw
            className={`w-4 h-4 ${document?.autoRenew ? "text-ui-brand" : "text-ui-textSubtle/80"}`}
          />
          <div>
            <p className="text-xs font-semibold text-ui-text/90">
              Tacite reconduction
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
          disabled={isReadOnly}
          className={`shrink-0 cursor-pointer  ${document?.autoRenew ? "data-checked:bg-ui-brand" : "data-checked:bg-ui-border"} `}
        />
      </div>
    </div>
  );
};
