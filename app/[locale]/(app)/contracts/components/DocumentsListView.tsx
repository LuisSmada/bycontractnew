"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileBadge2,
  Info,
  LucideIcon,
  PenTool,
  Trash2,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { ConfirmationDeleteModal } from "@/components/custom/ConfirmationDeleteModal";
import { EContractsListTabs, TTableDocumentType } from "@/src/model/entities";
import {
  matchesDocumentTab,
  traductContractStatus,
} from "@/src/utils/documentsUtils";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { ActionBtn } from "./ActionBtn";
import { CustomContractsTableTabs } from "./CustomContractsTableTabs";
import {
  applyDocumentFilters,
  EMPTY_FILTERS,
  IDocumentFilters,
} from "./DocumentsFilterPopover";
import { downloadContractPdf } from "../downloadContractPdf";

const ITEMS_PER_PAGE = 5;

const HEAD_CLASS =
  "p-4 text-xs font-semibold text-ui-textSubtle/80 uppercase tracking-wider";

export interface IDocumentRowAction {
  key: string;
  icon: LucideIcon;
  title: string;
  onClick: () => void;
  isNeutral?: boolean;
}

export interface IInspectDetail {
  label: string;
  value: string;
}

interface IDocumentsListView {
  kind: "contract" | "template";
  title: string;
  description: string;
  dateColumnLabel: string;
  documents: TTableDocumentType[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  // Bouton de création affiché à droite du titre
  headerAction: ReactNode;
  // Modification impossible (ex: contrat verrouillé): défaut = toujours possible
  canEdit?: (document: TTableDocumentType) => boolean;
  // Masque la suppression (le back répond 409 pour un contrat signé ou actif)
  canDelete?: (document: TTableDocumentType) => boolean;
  // Informations essentielles affichées dans le tiroir "Inspecter"
  getInspectDetails?: (document: TTableDocumentType) => IInspectDetail[];
  // Actions propres à la page, insérées avant le téléchargement
  getExtraActions?: (document: TTableDocumentType) => IDocumentRowAction[];
  // Remplace le téléchargement PDF par défaut
  onDownload?: (document: TTableDocumentType) => void;
  // Barre d'actions groupées, affichée dès qu'une ligne est cochée
  renderSelectionBar?: (selectedIds: string[]) => ReactNode;
  // Modales et tiroirs propres à la page
  children?: ReactNode;
}

export const DocumentsListView = ({
  kind,
  title,
  description,
  dateColumnLabel,
  documents,
  isLoading,
  isError,
  onRetry,
  headerAction,
  canEdit,
  canDelete,
  getInspectDetails,
  getExtraActions,
  onDownload,
  renderSelectionBar,
  children,
}: IDocumentsListView) => {
  const router = useRouter();
  const { isReadOnly } = useSubscriptionAccess();
  const isTemplates = kind === "template";

  const globalCheckBoxRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<EContractsListTabs | string>(
    EContractsListTabs.ALL,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selection, setSelection] = useState<string[]>([]);
  const [documentToDelete, setDocumentToDelete] =
    useState<TTableDocumentType | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [filters, setFilters] = useState<IDocumentFilters>(EMPTY_FILTERS);
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  const inspectedDocument = documents.find((d) => d.id === inspectedId);

  // Ignore les lignes sélectionnées qui ont disparu (suppression, refetch)
  const selectedIds = useMemo(() => {
    const existingIds = new Set(documents.map((d) => d.id));
    return selection.filter((id) => existingIds.has(id));
  }, [selection, documents]);

  // Les compteurs des onglets suivent les filtres et la recherche en cours
  const scopedDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return documents
      .filter((d) => applyDocumentFilters(d, filters))
      .filter(
        (d) =>
          query === "" ||
          d.name.toLowerCase().includes(query) ||
          (!isTemplates && d.tier.toLowerCase().includes(query)),
      );
  }, [documents, searchQuery, isTemplates, filters]);

  const filteredDocuments = useMemo(
    () =>
      scopedDocuments
        .filter((d) => matchesDocumentTab(d, activeTab))
        .sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() -
            new Date(a.createdAt ?? 0).getTime(),
        ),
    [scopedDocuments, activeTab],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDocuments.length / ITEMS_PER_PAGE),
  );
  const page = Math.min(currentPage, totalPages);
  const startIndex = (page - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedDocuments = filteredDocuments.slice(startIndex, endIndex);

  const isAllSelected =
    filteredDocuments.length > 0 &&
    selectedIds.length === filteredDocuments.length;
  const isSomeSelected =
    selectedIds.length > 0 && selectedIds.length < filteredDocuments.length;

  useEffect(() => {
    if (globalCheckBoxRef.current) {
      globalCheckBoxRef.current.indeterminate = isSomeSelected;
    }
  }, [isSomeSelected]);

  const handleSelectAll = (value: boolean) => {
    setSelection(value ? filteredDocuments.map((d) => d.id) : []);
  };

  const handleSelectOne = (id: string) => {
    setSelection((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isError) {
    return (
      <ErrorScreen
        title="Erreur de chargement"
        message="Certaines données n'ont pas pu être récupérées."
        onRetry={onRetry}
      />
    );
  }

  const columnsCount = isTemplates ? 5 : 6;

  return (
    <>
      <div className="p-8 w-full mx-auto space-y-8 flex-1 pb-32 ">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-ui-text">
              {title}
            </h1>
            <p className="text-sm text-ui-textSubtle mt-1">{description}</p>
          </div>

          {headerAction}
        </div>

        <CustomContractsTableTabs
          documents={documents}
          countedDocuments={scopedDocuments}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          setSelectedIds={setSelection}
          setCurrentPage={setCurrentPage}
          isForTemplates={isTemplates}
          filters={filters}
          onFiltersChange={setFilters}
        />

        <div className="bg-white rounded-2xl border border-ui-separator shadow-sm overflow-hidden">
          <Table className="w-full text-left border-collapse">
            <TableHeader>
              <TableRow className="bg-ui-bg/70 border-b border-ui-separator">
                <TableHead className="p-4 pl-6 w-12">
                  <Checkbox
                    checked={isAllSelected}
                    ref={globalCheckBoxRef}
                    onCheckedChange={(value) => handleSelectAll(value)}
                    className="w-4 h-4  border-ui-border rounded cursor-pointer data-checked:bg-ui-brand"
                  />
                </TableHead>
                <TableHead className={HEAD_CLASS}>Nom du document</TableHead>
                {!isTemplates && (
                  <TableHead className={HEAD_CLASS}>Tiers</TableHead>
                )}
                <TableHead className={HEAD_CLASS}>Statut</TableHead>
                <TableHead className={HEAD_CLASS}>{dateColumnLabel}</TableHead>
                <TableHead className={`${HEAD_CLASS} pr-6 text-right`}>
                  Actions rapides
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedDocuments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columnsCount}
                    className="p-12 text-center text-ui-textSubtle/80 text-sm"
                  >
                    Aucun document trouvé dans cette vue.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedDocuments.map((document) => {
                  const isSelected = selectedIds.includes(document.id);
                  const iconClass = isTemplates
                    ? "bg-ui-brand/10 text-ui-brand group-hover:bg-ui-brand/20"
                    : "bg-ui-separator/60 text-ui-textSubtle group-hover:bg-ui-brand/5 group-hover:text-ui-brand";
                  const canEditDocument =
                    !isReadOnly && (canEdit ? canEdit(document) : true);

                  return (
                    <TableRow
                      key={document.id}
                      className={`border-b border-ui-separator/60 hover:bg-ui-bg/70 transition-colors group text-ui-text/90 h-16 ${isSelected ? "bg-ui-brand/30" : ""}`}
                    >
                      <TableCell className="p-4 pl-6 align-middle">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleSelectOne(document.id)}
                          className="w-4 h-4  cursor-pointer data-checked:bg-ui-brand"
                        />
                      </TableCell>
                      <TableCell className="p-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center font-semibold text-xs transition-colors shrink-0 ${iconClass}`}
                          >
                            {isTemplates ? (
                              <FileBadge2 className="w-5 h-5" />
                            ) : (
                              document.type.slice(0, 4).toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-ui-text leading-none">
                              {document.name}
                            </p>
                            <span className="text-xs text-ui-textSubtle/80 mt-1 block">
                              {document.isGlobal
                                ? "Modèle BYCONTRACT"
                                : `Rédigé par ${document.author.firstName} ${document.author.lastName}`}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      {!isTemplates && (
                        <TableCell className="p-4 text-sm font-medium text-ui-textSubtle align-middle">
                          {document.tier}
                        </TableCell>
                      )}
                      <TableCell className="p-4 align-middle">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${document.color}`}
                        >
                          {traductContractStatus(document.status)}
                        </span>
                      </TableCell>
                      <TableCell className="p-4 text-sm text-ui-textSubtle align-middle">
                        {document.date}
                      </TableCell>

                      <TableCell className="p-4 pr-6 text-right align-middle">
                        {/* Boutons d'action : visibles uniquement au survol de la ligne */}
                        <div className="flex items-center justify-end">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 bg-ui-separator/60 p-1 rounded-lg border border-ui-separator shadow-sm">
                            <ActionBtn
                              icon={canEditDocument ? PenTool : Eye}
                              title={
                                canEditDocument
                                  ? isTemplates
                                    ? "Éditer le modèle"
                                    : "Éditer le contrat"
                                  : "Consulter"
                              }
                              onClick={() =>
                                router.push(
                                  `/fr/contracts/${kind}/${document.id}`,
                                )
                              }
                            />

                            {getInspectDetails && (
                              <ActionBtn
                                icon={Info}
                                title="Inspecter"
                                onClick={() => setInspectedId(document.id)}
                              />
                            )}

                            {!isReadOnly &&
                              (canDelete ? canDelete(document) : true) && (
                                <ActionBtn
                                  icon={Trash2}
                                  title="Supprimer le document"
                                  onClick={() => {
                                    setDocumentToDelete(document);
                                    setIsDeleteOpen(true);
                                  }}
                                />
                              )}

                            {getExtraActions?.(document).map((action) => (
                              <ActionBtn
                                key={action.key}
                                icon={action.icon}
                                title={action.title}
                                isNeutral={action.isNeutral}
                                onClick={action.onClick}
                              />
                            ))}

                            <ActionBtn
                              icon={Download}
                              title="Télécharger PDF"
                              isNeutral
                              onClick={() =>
                                onDownload
                                  ? onDownload(document)
                                  : downloadContractPdf(
                                      document.id,
                                      isTemplates,
                                    )
                              }
                            />
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {filteredDocuments.length > 0 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-ui-separator/60 bg-white">
              <div className="text-xs font-medium text-ui-textSubtle">
                Affichage de{" "}
                <span className="font-bold text-ui-text/80">
                  {startIndex + 1}
                </span>{" "}
                à{" "}
                <span className="font-bold text-ui-text/80">
                  {Math.min(endIndex, filteredDocuments.length)}
                </span>{" "}
                sur{" "}
                <span className="font-bold text-ui-text/80">
                  {filteredDocuments.length}
                </span>{" "}
                documents
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(page - 1)}
                  disabled={page === 1}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-ui-textSubtle bg-white border border-ui-separator rounded-lg hover:bg-ui-bg disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Précédent
                </button>

                <div className="px-2 text-xs font-bold text-ui-textSubtle/80">
                  Page <span className="text-ui-text/80">{page}</span> /{" "}
                  {totalPages}
                </div>

                <button
                  onClick={() => setCurrentPage(page + 1)}
                  disabled={page === totalPages}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-ui-textSubtle bg-white border border-ui-separator rounded-lg hover:bg-ui-bg disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors"
                >
                  Suivant
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {renderSelectionBar && (
          <AnimatePresence>
            {selectedIds.length > 0 && renderSelectionBar(selectedIds)}
          </AnimatePresence>
        )}
      </div>

      <ConfirmationDeleteModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        documentName={documentToDelete?.name ?? ""}
        idDocumentToDelete={documentToDelete?.id ?? ""}
        isTemplate={isTemplates}
      />

      <Drawer
        direction="right"
        open={!!inspectedDocument}
        onOpenChange={(open) => {
          if (!open) {
            setInspectedId(null);
          }
        }}
      >
        <DrawerContent className="w-125 h-full ml-auto rounded-l-2xl">
          <DrawerHeader>
            <DrawerTitle className="text-lg font-bold">
              {inspectedDocument?.name}
            </DrawerTitle>
            <DrawerDescription>
              {isTemplates
                ? "Informations essentielles du modèle."
                : "Informations essentielles du contrat."}
            </DrawerDescription>
          </DrawerHeader>

          {inspectedDocument && getInspectDetails && (
            <dl className="px-4 divide-y divide-ui-separator/60 overflow-y-auto">
              <div className="flex items-center justify-between py-3 text-sm">
                <dt className="text-ui-textSubtle">Statut</dt>
                <dd>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${inspectedDocument.color}`}
                  >
                    {traductContractStatus(inspectedDocument.status)}
                  </span>
                </dd>
              </div>
              {getInspectDetails(inspectedDocument).map((detail) => (
                <div
                  key={detail.label}
                  className="flex items-start justify-between gap-6 py-3 text-sm"
                >
                  <dt className="text-ui-textSubtle shrink-0">
                    {detail.label}
                  </dt>
                  <dd className="font-medium text-ui-text text-right">
                    {detail.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <DrawerFooter>
            <Button
              onClick={() => {
                if (inspectedDocument) {
                  router.push(`/fr/contracts/${kind}/${inspectedDocument.id}`);
                }
              }}
              className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold"
            >
              Ouvrir
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {children}
    </>
  );
};
