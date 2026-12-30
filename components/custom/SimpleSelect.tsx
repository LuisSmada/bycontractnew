"use client";

import { FC } from "react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ISelectOption {
  value: string;
  label: string;
}

interface ISimpleSelect {
  value: string;
  onChange: (value: string) => void;
  options: ISelectOption[];
  id?: string;
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

// Liste déroulante aux couleurs de l'application (remplace le <select> natif)
export const SimpleSelect: FC<ISimpleSelect> = ({
  value,
  onChange,
  options,
  id,
  ariaLabel,
  placeholder,
  disabled = false,
  className,
}) => (
  <Select
    value={value}
    items={options}
    onValueChange={(next) => {
      if (typeof next === "string") {
        onChange(next);
      }
    }}
    disabled={disabled}
  >
    <SelectTrigger
      id={id}
      aria-label={ariaLabel}
      className={cn(
        "w-full cursor-pointer rounded-lg border-ui-separator bg-ui-bg text-xs font-medium text-ui-text/80 hover:border-ui-brand/50 focus-visible:border-ui-brand focus-visible:ring-1 focus-visible:ring-ui-brand data-popup-open:border-ui-brand disabled:opacity-60",
        className,
      )}
    >
      <SelectValue placeholder={placeholder} />
    </SelectTrigger>
    <SelectContent
      alignItemWithTrigger={false}
      className="min-w-(--anchor-width) w-auto"
    >
      {options.map((option) => (
        <SelectItem
          key={option.value}
          value={option.value}
          className="cursor-pointer text-xs"
        >
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
