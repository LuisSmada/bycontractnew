"use client";

import { FC, useState } from "react";
import { fr } from "date-fns/locale";
import { CalendarDays, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface IDatePicker {
  // Date au format YYYY-MM-DD (une heure éventuelle est ignorée); "" = aucune date
  value: string | null | undefined;
  onChange: (value: string) => void;
  id?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  // Montre le bouton pour effacer la date
  clearable?: boolean;
  className?: string;
}

const pad = (n: number): string => String(n).padStart(2, "0");

export const toIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// "YYYY-MM-DD" lu en heure locale pour éviter le décalage d'un jour
export const parseIsoDate = (
  value: string | null | undefined,
): Date | undefined => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) {
    return undefined;
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const YEARS_AROUND = 30;

export const DatePicker: FC<IDatePicker> = ({
  value,
  onChange,
  id,
  min,
  max,
  disabled = false,
  placeholder = "jj/mm/aaaa",
  ariaLabel,
  clearable = true,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const selected = parseIsoDate(value);
  const minDate = parseIsoDate(min);
  const maxDate = parseIsoDate(max);
  const today = new Date();

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        id={id}
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-ui-separator bg-ui-bg px-2.5 py-2 text-left text-xs font-medium text-ui-text/80 outline-none transition-all hover:border-ui-brand/50 focus-visible:border-ui-brand focus-visible:ring-1 focus-visible:ring-ui-brand disabled:cursor-not-allowed disabled:opacity-60 data-popup-open:border-ui-brand cursor-pointer",
          className,
        )}
      >
        <span className={cn(!selected && "text-ui-textSubtle/70")}>
          {selected ? selected.toLocaleDateString("fr-FR") : placeholder}
        </span>
        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-ui-textSubtle/80" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-0 p-0">
        <Calendar
          mode="single"
          locale={fr}
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? minDate ?? today}
          startMonth={
            minDate ?? new Date(today.getFullYear() - YEARS_AROUND, 0)
          }
          endMonth={maxDate ?? new Date(today.getFullYear() + YEARS_AROUND, 11)}
          disabled={[
            ...(minDate ? [{ before: minDate }] : []),
            ...(maxDate ? [{ after: maxDate }] : []),
          ]}
          onSelect={(date) => {
            if (date) {
              onChange(toIsoDate(date));
              setIsOpen(false);
            }
          }}
        />
        {clearable && selected && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setIsOpen(false);
            }}
            className="flex items-center justify-center gap-1.5 border-t border-ui-separator/60 py-2 text-xs font-semibold text-ui-textSubtle hover:text-ui-brand cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Effacer la date
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
};
