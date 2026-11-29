"use client";

import { Filter, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { TTableDocumentType } from "@/src/model/entities";
import { traductContractStatus } from "@/src/utils/documentsUtils";

export interface IDocumentFilters {
  statuses: string[];
  types: string[];
  tiers: string[];
}

export const EMPTY_FILTERS: IDocumentFilters = {
  statuses: [],
  types: [],
  tiers: [],
};

export const countActiveFilters = (filters: IDocumentFilters): number =>
  filters.statuses.length + filters.types.length + filters.tiers.length;

// Un filtre vide ne restreint rien; plusieurs valeurs d'un même filtre s'additionnent (OU),
// et les filtres entre eux se combinent (ET).
export const applyDocumentFilters = (
  document: TTableDocumentType,
  filters: IDocumentFilters,
): boolean =>
  (filters.statuses.length === 0 ||
    filters.statuses.includes(document.status)) &&
  (filters.types.length === 0 || filters.types.includes(document.type)) &&
  (filters.tiers.length === 0 || filters.tiers.includes(document.tier));

const uniqueSorted = (values: string[]) =>
  Array.from(new Set(values)).sort((a, b) => a.localeCompare(b, "fr"));

interface IFilterGroup {
  title: string;
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
}

const FilterGroup = ({ title, options, selected, onToggle }: IFilterGroup) => {
  if (options.length === 0) {
    return null;
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
        {title}
      </legend>
      <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
          >
            <Checkbox
              checked={selected.includes(option.value)}
              onCheckedChange={() => onToggle(option.value)}
              className="w-4 h-4 cursor-pointer data-checked:bg-ui-brand"
            />
            <span className="truncate">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

interface IDocumentsFilterPopover {
  documents: TTableDocumentType[];
  filters: IDocumentFilters;
  onChange: (filters: IDocumentFilters) => void;
  // Les modèles n'ont ni type ni tiers à filtrer
  isForTemplates: boolean;
}

export const DocumentsFilterPopover = ({
  documents,
  filters,
  onChange,
  isForTemplates,
}: IDocumentsFilterPopover) => {
  const activeCount = countActiveFilters(filters);

  // Les options reflètent ce que le tableau affiche réellement
  const statusOptions = uniqueSorted(documents.map((d) => d.status)).map(
    (value) => ({
      value,
      label: traductContractStatus(value as TTableDocumentType["status"]),
    }),
  );
  const typeOptions = isForTemplates
    ? []
    : uniqueSorted(documents.map((d) => d.type)).map((value) => ({
        value,
        label: value,
      }));
  const tierOptions = isForTemplates
    ? []
    : uniqueSorted(documents.map((d) => d.tier)).map((value) => ({
        value,
        label: value,
      }));

  const toggle = (key: keyof IDocumentFilters, value: string) => {
    const current = filters[key];
    onChange({
      ...filters,
      [key]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    });
  };

  return (
    <Popover>
      <PopoverTrigger className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium rounded-lg flex items-center gap-2 transition-all cursor-pointer shadow-sm">
        <Filter className="w-3.5 h-3.5" />
        Filtrer
        {activeCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 text-ui-brand text-[10px] font-bold">
            {activeCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 gap-4 bg-white">
        <FilterGroup
          title="Statut"
          options={statusOptions}
          selected={filters.statuses}
          onToggle={(value) => toggle("statuses", value)}
        />
        <FilterGroup
          title="Type"
          options={typeOptions}
          selected={filters.types}
          onToggle={(value) => toggle("types", value)}
        />
        <FilterGroup
          title="Tiers"
          options={tierOptions}
          selected={filters.tiers}
          onToggle={(value) => toggle("tiers", value)}
        />

        {statusOptions.length === 0 && (
          <p className="text-xs text-slate-400">
            Rien à filtrer pour le moment.
          </p>
        )}

        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Réinitialiser les filtres
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
};
