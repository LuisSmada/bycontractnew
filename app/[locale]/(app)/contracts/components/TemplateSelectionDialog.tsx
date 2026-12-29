"use client";

import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { sanitizeDate } from "@/src/helpers/generic";
import { getContractTypeLabel } from "@/src/helpers/contractTypes";
import { canSeeTemplateDates, isGlobalTemplate } from "@/src/helpers/templates";
import { ETemplateStatus, EUserRole } from "@/src/model/entities";
import { useGetCurrentUserQuery } from "@/src/store/api/authApiSlice";
import { useContractTypes } from "@/src/store/api/contractsSlice";
import { useGetAllTemplatesQuery } from "@/src/store/api/templatesApiSlice";
import {
  ChevronRight,
  Clock,
  FileCode2,
  FileText,
  LayoutTemplate,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

interface ITemplateSelectionDialog {
  isTemplateModalOpened: boolean;
  setIsTemplateModalOpened: (value: boolean) => void;
}

type TTemplatesTab = "mine" | "global";

const ALL_TYPES = "";
const NO_TYPE = "NONE";

export const TemplateSelectionDialog = ({
  isTemplateModalOpened,
  setIsTemplateModalOpened,
}: ITemplateSelectionDialog) => {
  const router = useRouter();

  const {
    data,
    isLoading: isLoadingTemplates,
    isError: isErrorTemplates,
    refetch: refetchTemplates,
  } = useGetAllTemplatesQuery();
  const { types: contractTypes } = useContractTypes();
  const { data: currentUser } = useGetCurrentUserQuery();
  const isSuperAdmin = currentUser?.role === EUserRole.SUPER_ADMIN;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState<TTemplatesTab | null>(null);
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);

  const activeTemplates = useMemo(
    () => data?.filter((t) => t.status === ETemplateStatus.ACTIVE) ?? [],
    [data],
  );

  // Par défaut: les modèles personnels, ou ceux de l'application si l'utilisateur n'en a pas
  const hasPersonal = activeTemplates.some((t) => !isGlobalTemplate(t));
  const hasGlobal = activeTemplates.some(isGlobalTemplate);
  const activeTab: TTemplatesTab =
    selectedTab ?? (hasPersonal || !hasGlobal ? "mine" : "global");

  const matchesFilters = (template: (typeof activeTemplates)[number]) => {
    const query = searchQuery.trim().toLowerCase();
    const type = template.contractType ?? NO_TYPE;
    return (
      (typeFilter === ALL_TYPES || type === typeFilter) &&
      (query === "" || template.name.toLowerCase().includes(query))
    );
  };

  // Les compteurs des onglets suivent la recherche et le filtre de type
  const counts = {
    mine: activeTemplates.filter(
      (t) => !isGlobalTemplate(t) && matchesFilters(t),
    ).length,
    global: activeTemplates.filter(
      (t) => isGlobalTemplate(t) && matchesFilters(t),
    ).length,
  };

  const filteredTemplates = activeTemplates.filter(
    (t) =>
      (activeTab === "global") === isGlobalTemplate(t) && matchesFilters(t),
  );

  // Types réellement présents dans l'onglet courant
  const typeOptions = useMemo(() => {
    const inTab = activeTemplates.filter(
      (t) => (activeTab === "global") === isGlobalTemplate(t),
    );
    const codes = Array.from(
      new Set(inTab.map((t) => t.contractType ?? NO_TYPE)),
    );
    return codes
      .map((code) => ({
        code,
        label:
          code === NO_TYPE
            ? "Type non précisé"
            : getContractTypeLabel(code, contractTypes),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "fr"));
  }, [activeTemplates, activeTab, contractTypes]);

  const selectTab = (tab: TTemplatesTab) => {
    setSelectedTab(tab);
    setTypeFilter(ALL_TYPES);
  };

  const TABS: { id: TTemplatesTab; label: string; count: number }[] = [
    { id: "mine", label: "Mes modèles", count: counts.mine },
    { id: "global", label: "Modèles BYCONTRACT", count: counts.global },
  ];

  return (
    <Dialog
      open={isTemplateModalOpened}
      onOpenChange={setIsTemplateModalOpened}
    >
      {/* 
        Modification clé : max-w-[1080px] w-[90vw] 
        Cela force le modal à prendre une grande largeur tout en gardant des marges sur les petits écrans.
      */}
      <DialogContent className="flex flex-col w-[95vw] max-w-270 sm:max-w-270  h-[72vh] max-h-[72vh]  p-0 gap-0 bg-ui-bg border-ui-separator shadow-2xl rounded-3xl overflow-hidden text-left">
        {/* HEADER & RECHERCHE (Plus aéré avec p-8) */}
        <DialogHeader className="bg-white border-b border-ui-separator/60 p-8 relative overflow-hidden shrink-0 ">
          <div className="absolute top-0 right-0 w-96 h-96 bg-ui-brand/50 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>

          <div className="flex items-start justify-between relative z-10">
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 bg-ui-brand/5 rounded-2xl border border-ui-brand/10 flex items-center justify-center text-ui-brand shadow-sm shrink-0">
                <LayoutTemplate className="w-7 h-7" />
              </div>
              <div className="text-left">
                <DialogTitle className="text-2xl font-bold font-display text-ui-text">
                  Bibliothèque de Modèles
                </DialogTitle>
                <p className="text-sm text-ui-textSubtle mt-1">
                  Explorez et sélectionnez une base pré-configurée pour générer
                  votre document plus rapidement.
                </p>
              </div>
            </div>
          </div>

          {/* BARRE DE RECHERCHE ET FILTRE DE TYPE */}
          <div className="mt-8 z-10 flex flex-col sm:flex-row gap-3 max-w-3xl relative">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ui-textSubtle/80" />
              <input
                type="text"
                placeholder="Rechercher par nom de modèle..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-ui-bg border border-ui-separator rounded-xl pl-12 pr-4 py-4 text-sm outline-none focus:bg-white focus:border-ui-brand focus:ring-4 focus:ring-ui-brand/5 transition-all text-ui-text/90 font-medium placeholder-ui-textSubtle/80 shadow-inner"
                autoFocus
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filtrer par type de contrat"
              className="bg-ui-bg border border-ui-separator rounded-xl px-4 py-4 text-sm outline-none focus:bg-white focus:border-ui-brand text-ui-text/80 font-medium sm:w-60"
            >
              <option value={ALL_TYPES}>Tous les types</option>
              {typeOptions.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* ONGLETS : MODÈLES PERSONNELS / MODÈLES DE L'APPLICATION */}
          <div
            role="tablist"
            className="mt-6 z-10 relative flex items-center gap-1 bg-ui-separator/80 p-1 rounded-xl border border-ui-separator/40 self-start w-fit"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(tab.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? "bg-white shadow-sm border border-ui-separator/50 text-ui-brand"
                      : "text-ui-textSubtle hover:text-ui-text"
                  }`}
                >
                  {tab.id === "global" && <ShieldCheck className="w-4 h-4" />}
                  {tab.label}
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-xs font-semibold ${
                      isActive
                        ? "bg-ui-brand/5 text-ui-brand"
                        : "bg-ui-separator/60 text-ui-textSubtle"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </DialogHeader>

        {/* CONTENU (GRILLE DE MODÈLES) */}
        {/* On utilise grid-cols-1 md:grid-cols-2 lg:grid-cols-3 pour aérer et gap-6 */}
        {isLoadingTemplates && (
          <div>
            <LoadingScreen
              className="min-h-0"
              message="Chargement des modèles..."
            />
          </div>
        )}

        {isErrorTemplates && (
          <div>
            <ErrorScreen
              className="min-h-0"
              message="Chargement des modèles..."
              onRetry={refetchTemplates}
              showBackButton={false}
            />
          </div>
        )}

        {!isLoadingTemplates && (
          <div className="py-7 px-8 overflow-y-auto max-h-[65vh] custom-scrollbar bg-ui-bg/50 ">
            {filteredTemplates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 bg-white shadow-sm border border-ui-separator/60 rounded-full flex items-center justify-center text-ui-border mb-5">
                  <FileText className="w-10 h-10" />
                </div>
                <h3 className="text-lg font-bold text-ui-text">
                  Aucun modèle trouvé
                </h3>
                <p className="text-sm text-ui-textSubtle mt-2 max-w-md mx-auto">
                  {searchQuery.trim() || typeFilter !== ALL_TYPES
                    ? "Aucun modèle ne correspond à votre recherche ou au type choisi."
                    : activeTab === "mine"
                      ? "Vous n'avez pas encore de modèle personnel actif. Créez-en un depuis la bibliothèque de modèles, ou utilisez un modèle BYCONTRACT."
                      : "Aucun modèle BYCONTRACT n'est disponible pour le moment."}
                </p>
                <Button
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter(ALL_TYPES);
                  }}
                  className="mt-6 px-5 py-2.5 bg-white border border-ui-separator text-ui-textSubtle font-semibold rounded-xl hover:bg-ui-bg transition-colors cursor-pointer shadow-sm"
                >
                  Réinitialiser les filtres
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTemplates.map((template) => (
                  <div
                    key={template.id}
                    onClick={() => {
                      setIsTemplateModalOpened(false);
                      router.push(
                        `/fr/contracts/new/contract?templateId=${template.id}`,
                      );
                    }}
                    className="group bg-white border border-ui-separator hover:border-ui-brand hover:shadow-lg hover:shadow-ui-brand/10 rounded-2xl p-6 flex flex-col justify-between cursor-pointer transition-all duration-300 relative overflow-hidden h-48"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="mt-1 w-12 h-12 rounded-xl bg-ui-bg border border-ui-separator/60 group-hover:bg-ui-brand/5 group-hover:text-ui-brand group-hover:border-ui-brand/10 flex items-center justify-center text-ui-textSubtle/80 transition-colors shrink-0">
                          <FileCode2 className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-ui-brand mb-1.5 block">
                            {template.contractType
                              ? getContractTypeLabel(
                                  template.contractType,
                                  contractTypes,
                                )
                              : "Modèle"}
                          </span>
                          <h3 className="text-[15px] font-bold text-ui-text leading-tight pr-2">
                            {template.name}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-ui-separator/60 pt-4">
                      <div className="flex items-center gap-5 text-[11px] font-medium text-ui-textSubtle">
                        <div className="flex items-center gap-1.5">
                          {isGlobalTemplate(template) ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5 text-ui-brand" />
                              <span className="truncate max-w-24">
                                BYCONTRACT
                              </span>
                            </>
                          ) : (
                            <>
                              <User className="w-3.5 h-3.5 text-ui-textSubtle/80" />
                              <span className="truncate max-w-20">
                                {`${template.author.firstName} ${template.author.lastName}`}
                              </span>
                            </>
                          )}
                        </div>
                        {canSeeTemplateDates(template, isSuperAdmin) && (
                          <div className="flex items-center gap-1.5 -ml-1">
                            <Clock className="w-3.5 h-3.5 text-ui-textSubtle/80" />
                            {`Modifié le ${sanitizeDate(template.modifiedAt)}`}
                          </div>
                        )}
                      </div>

                      <div className="w-7 h-7 rounded-full bg-ui-bg border border-ui-separator/60 group-hover:bg-ui-brand group-hover:border-ui-brand flex items-center justify-center transition-all duration-300">
                        <ChevronRight className="w-4 h-4 text-ui-textSubtle/80 group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
