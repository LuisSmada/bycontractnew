"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getPageItems } from "@/src/helpers/pagination";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useGetAllMyCompaniesQuery } from "@/src/store/api/companiesApiSlice";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { StakeholderCard } from "./StakeholderCard";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { StakeholderForm } from "./StakeholderForm";
import { useGetAllParticularStakeholdersQuery } from "@/src/store/api/particularStakeholdersApiSlice";
import { ICompany, IParticularStakeholder } from "@/src/types/apiResponseType";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";

export type TStakeholder = ICompany | IParticularStakeholder;

// 3 colonnes x 2 lignes: la page garde une hauteur fixe quel que soit le nombre de tiers
const ITEMS_PER_PAGE = 6;

export const StakeholdersPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateSheetOpen, setIsCreateSheetOpen] = useState(false);
  const [sthToModify, setSthToModify] = useState<TStakeholder | null>(null);
  const [page, setPage] = useState(1);
  // Sens du glissement entre deux pages: 1 = vers la droite (page suivante)
  const [direction, setDirection] = useState(1);
  const { isReadOnly } = useSubscriptionAccess();

  const openSthFormSheet = !isReadOnly && (isCreateSheetOpen || !!sthToModify);

  const {
    data: companies,
    isLoading: isLoadingComapanies,
    isError: isErrorCompanies,
    refetch: refetchCompanies,
  } = useGetAllMyCompaniesQuery();

  const {
    data: particularStakeholders,
    isLoading: isLoadingParticularStakeholders,
    isError: isErrorParticularStakeholders,
    refetch: refetchParticularStakeholders,
  } = useGetAllParticularStakeholdersQuery();

  const handleRefetchall = () => {
    refetchCompanies();
    refetchParticularStakeholders();
  };

  const stakeholders: TStakeholder[] = [
    ...(companies ?? []),
    ...(particularStakeholders ?? []),
  ];

  if (isLoadingComapanies && isLoadingParticularStakeholders)
    return <LoadingScreen />;

  if (isErrorCompanies && isErrorParticularStakeholders) {
    return (
      <ErrorScreen
        title="Erreur de chargement"
        message="Certaines données n'ont pas pu être récupérées."
        onRetry={handleRefetchall}
      />
    );
  }

  // Filtrage local basé sur la recherche
  const filteredStakeholders = (stakeholders || []).filter((sth) => {
    const query = searchQuery.toLowerCase();

    if ("siret" in sth) {
      const company = sth as ICompany;
      return company.name.toLowerCase().includes(query);
    }

    const particular = sth as IParticularStakeholder;
    const fullName =
      `${particular.firstName} ${particular.lastName}`.toLowerCase();
    return fullName.includes(query);
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStakeholders.length / ITEMS_PER_PAGE),
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(
    startIndex + ITEMS_PER_PAGE,
    filteredStakeholders.length,
  );
  const visibleStakeholders = filteredStakeholders.slice(startIndex, endIndex);

  const goToPage = (target: number) => {
    setDirection(target > currentPage ? 1 : -1);
    setPage(Math.min(Math.max(1, target), totalPages));
  };
  const handleSheetOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setIsCreateSheetOpen(false);
      setSthToModify(null);
    } else {
      setIsCreateSheetOpen(true);
    }
  };

  return (
    <>
      <div
        id="view-parties"
        className="p-8 w-full mx-auto space-y-8 flex-1 overflow-y-auto no-scrollbar"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-display text-ui-text">
              Annuaire des Tiers
            </h1>
            <p className="text-sm text-ui-textSubtle mt-1">
              Gérez vos clients, fournisseurs et partenaires liés à vos
              contrats.
            </p>
          </div>

          {/* INTEGRATION DU SHEET SHADCN ICI */}
          {!isReadOnly && (
            <Sheet open={openSthFormSheet} onOpenChange={handleSheetOpenChange}>
              <SheetTrigger className="bg-ui-brand text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 hover:bg-ui-brandHover transition-colors cursor-pointer">
                <Plus className="w-4 h-4" />
                Ajouter un tiers
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-md overflow-y-auto border-l border-ui-separator p-0">
                {/* On passe la fonction de fermeture au formulaire pour le fermer après la sauvegarde */}
                <StakeholderForm
                  sthToModify={sthToModify}
                  setIsCreateSheetOpen={setIsCreateSheetOpen}
                  setSthToModify={setSthToModify}
                />
              </SheetContent>
            </Sheet>
          )}
        </div>

        <div className="relative max-w-md">
          <Input
            type="text"
            placeholder="Rechercher une entreprise ou un contact..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 border border-ui-separator bg-white rounded-xl text-sm outline-none focus:border-ui-brand focus:ring-2 focus:ring-ui-brand/10 transition-all"
          />
          <Search className="w-4 h-4 text-ui-textSubtle/80 absolute left-3.5 top-3" />
        </div>

        <div className="overflow-hidden -mx-2 px-2 -my-2 py-2">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={currentPage}
              custom={direction}
              variants={{
                enter: (dir: number) => ({ opacity: 0, x: dir * 48 }),
                center: { opacity: 1, x: 0 },
                exit: (dir: number) => ({ opacity: 0, x: dir * -48 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredStakeholders.length === 0 ? (
                <div className="col-span-full py-12 text-center text-ui-textSubtle">
                  {searchQuery
                    ? `Aucun tiers trouvé pour ${searchQuery}.`
                    : "Aucun tiers."}
                </div>
              ) : (
                visibleStakeholders.map((sth) => {
                  return (
                    <StakeholderCard
                      key={sth.id}
                      stakeholder={sth}
                      setSthToModify={setSthToModify}
                    />
                  );
                })
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {filteredStakeholders.length > ITEMS_PER_PAGE && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs font-medium text-ui-textSubtle">
              <span className="font-bold text-ui-text/80">
                {startIndex + 1} à {endIndex}
              </span>{" "}
              sur{" "}
              <span className="font-bold text-ui-text/80">
                {filteredStakeholders.length}
              </span>
            </p>

            <nav
              aria-label="Pagination des tiers"
              className="flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Page précédente"
                className="p-2 text-ui-textSubtle bg-white border border-ui-separator rounded-lg hover:bg-ui-bg disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {getPageItems(currentPage, totalPages).map((item, index) =>
                item === "..." ? (
                  <span
                    key={`gap-${index}`}
                    className="px-1.5 text-xs font-bold text-ui-textSubtle/80"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => goToPage(item)}
                    aria-label={`Page ${item}`}
                    aria-current={item === currentPage ? "page" : undefined}
                    className={`min-w-8 h-8 px-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                      item === currentPage
                        ? "bg-ui-brand border-ui-brand text-white"
                        : "bg-white border-ui-separator text-ui-textSubtle hover:bg-ui-bg"
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}

              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Page suivante"
                className="p-2 text-ui-textSubtle bg-white border border-ui-separator rounded-lg hover:bg-ui-bg disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          </div>
        )}
      </div>
    </>
  );
};
