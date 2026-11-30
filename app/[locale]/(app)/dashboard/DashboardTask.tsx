"use client";

import { Button } from "@/components/ui/button";
import { EContractType } from "@/src/model/entities";
import React, { ReactNode } from "react";

type TAlertSeverity = "info" | "warning" | "critical" | "success";

interface IDashboardTask {
  title: string;
  contractType: EContractType;
  description: string;
  alert?: string;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  icon?: ReactNode;
  severity?: TAlertSeverity;
}

const alertSeverityClasses: Record<TAlertSeverity, string> = {
  info: "border-ui-brand/10 bg-ui-brand/5 text-ui-brandHover",
  warning: "border-amber-100 bg-amber-50 text-amber-700",
  critical: "border-rose-100 bg-rose-50 text-rose-700",
  success: "border-emerald-100 bg-emerald-50 text-emerald-700",
};

export const DashboardTask = ({
  title,
  contractType,
  description,
  alert,
  severity = "info",
  onPrimaryAction,
  onSecondaryAction,
  primaryActionLabel,
  secondaryActionLabel,
  icon,
}: IDashboardTask) => {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-ui-separator/60 p-4 transition-all-custom hover:border-ui-brand/10 hover:bg-ui-brand/10 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ui-text text-xs font-bold text-white">
          {icon ?? contractType.slice(0, 4)}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ui-text/90">{title}</h3>

            {alert && (
              <span
                className={`
                  rounded-md border px-1.5 py-0.5 text-[9px] font-semibold
                  ${alertSeverityClasses[severity]}
                `}
              >
                {alert}
              </span>
            )}
          </div>

          <p className="mt-1 text-xs text-ui-textSubtle/80">{description}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center">
        {onPrimaryAction && (
          <Button
            type="button"
            onClick={onPrimaryAction}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-ui-brand/5 px-3 py-1.5 text-xs font-semibold text-ui-brand transition-all-custom hover:bg-ui-brand/10"
          >
            {primaryActionLabel}
          </Button>
        )}

        {onSecondaryAction && (
          <Button
            type="button"
            onClick={onSecondaryAction}
            className="cursor-pointer rounded-lg bg-ui-text px-3 py-1.5 text-xs font-semibold text-white transition-all-custom hover:bg-ui-text/90"
          >
            {secondaryActionLabel}
          </Button>
        )}
      </div>
    </div>
  );
};
