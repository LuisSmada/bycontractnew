import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatForDateInput } from "@/src/helpers/generic";
import { TContractEditorContract } from "@/src/types/apiResponseType";
import {
  BellRing,
  CalendarDays,
  DollarSign,
  Euro,
  RefreshCw,
} from "lucide-react";
import React, { FC, useState } from "react";

interface IContractModality {
  isReadOnly: boolean;
  document: TContractEditorContract | null;
  onContractValueChange: (val: string) => void;
  onContractEffectiveDateChange: (val: string) => void;
  onContractExpirationDateChange: (val: string) => void;
  onContractAutoRenewChange: (val: boolean) => void;
  onContractNoticePeriodChange: (val: number | null) => void;
}

export const ContractModality: FC<IContractModality> = ({
  document,
  isReadOnly,
  onContractValueChange,
  onContractEffectiveDateChange,
  onContractExpirationDateChange,
  onContractAutoRenewChange,
  onContractNoticePeriodChange,
}) => {
  const [currency, setCurrency] = useState<string>("EUR");

  return (
    <div className="space-y-4">
      <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest border-t border-ui-separator/60 pt-6">
        Modalités
      </h4>

      {/* Valeur du Contrat & Devise */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-ui-text/80">
          Valeur du contrat (HT)
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1 flex items-center">
            {currency === "EUR" && (
              <Euro className="w-3.5 h-3.5 text-ui-textSubtle/80 absolute left-3" />
            )}
            {currency === "USD" && (
              <DollarSign className="w-3.5 h-3.5 text-ui-textSubtle/80 absolute left-3" />
            )}
            <Input
              type="number"
              onChange={(e) => onContractValueChange(e.target.value)}
              value={document?.value ?? ""}
              placeholder="0.00"
              disabled={isReadOnly}
              className="w-full text-xs font-medium border border-ui-separator rounded-lg pl-8 pr-3 py-2 bg-ui-bg focus:bg-white focus-visible:ring-1 focus-visible:ring-ui-brand outline-none transition-all disabled:opacity-60"
            />
          </div>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            disabled={isReadOnly}
            className="w-20 text-xs font-bold border border-ui-separator rounded-lg px-2 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none text-ui-textSubtle disabled:opacity-60"
          >
            <option value="EUR">EUR</option>
            <option value="USD">USD</option>
          </select>
        </div>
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
            onChange={(e) => onContractExpirationDateChange(e.target.value)}
            disabled={isReadOnly}
            value={formatForDateInput(document?.expirationDate ?? "")}
            className="w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none transition-all disabled:opacity-60 text-ui-text/80"
          />
        </div>
      </div>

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
          className="w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus-visible:ring-1 focus-visible:ring-ui-brand outline-none transition-all disabled:opacity-60"
        />
        <p className="text-[9px] text-ui-textSubtle">
          Vous serez alerté avant la date limite pour résilier ou s opposer à la
          reconduction.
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
