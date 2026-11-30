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
import { useContractTypes } from "@/src/store/api/contractsSlice";
import { TEMPLATE_NO_TYPE } from "@/src/helpers/templates";
import { CATEGORY_LABELS, sortByCategory } from "@/src/helpers/contractTypes";

export interface IDocumentFilters {
  // Utilisé uniquement pour les modèles: pour les contrats, le statut est déjà couvert par les onglets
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

interface IFilterOption {
  value: string;
  label: string;
  // Nombre de documents concernés; une option à 0 est grisée
  count?: number;
}

interface IFilterGroup {
  title: string;
  options: IFilterOption[];
  selected: string[];
  onToggle: (value: string) => void;
  // Sous-titre au-dessus d'une option (regroupement par catégorie)
  getSectionTitle?: (option: IFilterOption, index: number) => string | null;
}

const FilterGroup = ({
  title,
  options,
  selected,
  onToggle,
  getSectionTitle,
}: IFilterGroup) => {
  if (options.length === 0) {
    return null;
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-[10px] font-bold text-ui-textSubtle/80 uppercase tracking-wider">
        {title}
      </legend>
      <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
        {options.map((option, index) => {
          const isEmpty =
            option.count === 0 && !selected.includes(option.value);
          const sectionTitle = getSectionTitle?.(option, index);

          return (
            <div key={option.value} className="space-y-1.5">
              {sectionTitle && (
                <p className="pt-1 text-[10px] font-semibold text-ui-textSubtle/80">
                  {sectionTitle}
                </p>
              )}
              <label
                className={`flex items-center gap-2 text-xs ${isEmpty ? "text-ui-border cursor-not-allowed" : "text-ui-text/80 cursor-pointer"}`}
              >
                <Checkbox
                  checked={selected.includes(option.value)}
                  disabled={isEmpty}
                  onCheckedChange={() => onToggle(option.value)}
                  className="w-4 h-4 cursor-pointer data-checked:bg-ui-brand"
                />
                <span className="truncate flex-1">{option.label}</span>
                {option.count !== undefined && (
                  <span className="text-[10px] text-ui-textSubtle/80">
                    {option.count}
                  </span>
                )}
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
};

interface IDocumentsFilterPopover {
  documents: TTableDocumentType[];
  filters: IDocumentFilters;
  onChange: (filters: IDocumentFilters) => void;
  // Les modèles n'ont pas de tiers à filtrer
  isForTemplates: boolean;
}

export const DocumentsFilterPopover = ({
  documents,
  filters,
  onChange,
  isForTemplates,
}: IDocumentsFilterPopover) => {
  const activeCount = countActiveFilters(filters);
  const { types: contractTypes } = useContractTypes();

  // Statut: modèles uniquement (pour les contrats, ce sont les onglets)
  const statusOptions = isForTemplates
    ? uniqueSorted(documents.map((d) => d.status)).map((value) => ({
        value,
        label: traductContractStatus(value as TTableDocumentType["status"]),
      }))
    : [];

  // Tous les types connus, regroupés par catégorie, avec le nombre de contrats;
  // un code inconnu du front mais présent dans les données reste filtrable.
  const typeCounts = new Map<string, number>();
  documents.forEach((d) =>
    typeCounts.set(d.type, (typeCounts.get(d.type) ?? 0) + 1),
  );

  const knownTypes = sortByCategory(contractTypes);
  const knownCodes = new Set<string>(knownTypes.map((t) => t.code));
  const typeEntries = [
    ...knownTypes.map((t) => ({
      value: t.code as string,
      label: t.label,
      category: CATEGORY_LABELS[t.category],
    })),
    ...Array.from(typeCounts.keys())
      .filter((code) => !knownCodes.has(code))
      .map((code) => ({
        value: code,
        label: code === TEMPLATE_NO_TYPE ? "Type non précisé" : code,
        category: CATEGORY_LABELS.OTHER,
      })),
  ];
  const typeOptions = typeEntries.map((entry) => ({
    ...entry,
    count: typeCounts.get(entry.value) ?? 0,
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
      <PopoverTrigger className="px-3 py-1.5 border border-ui-separator bg-white hover:bg-ui-bg text-ui-textSubtle text-xs font-medium rounded-lg flex items-center gap-2 transition-all cursor-pointer shadow-sm">
        <Filter className="w-3.5 h-3.5" />
        Filtrer
        {activeCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-md bg-ui-brand/10 text-ui-brand text-[10px] font-bold">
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
          getSectionTitle={(option, index) =>
            index === 0 ||
            typeOptions[index - 1].category !== typeOptions[index].category
              ? typeOptions[index].category
              : null
          }
        />
        <FilterGroup
          title="Tiers"
          options={tierOptions}
          selected={filters.tiers}
          onToggle={(value) => toggle("tiers", value)}
        />

        {statusOptions.length === 0 &&
          typeOptions.length === 0 &&
          tierOptions.length === 0 && (
            <p className="text-xs text-ui-textSubtle/80">
              Rien à filtrer pour le moment.
            </p>
          )}

        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-ui-textSubtle hover:text-rose-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Réinitialiser les filtres
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
};
