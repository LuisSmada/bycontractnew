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
  LucideIcon,
  PenTool,
  Trash2,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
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
import { downloadContractPdf } from "../downloadContractPdf";

const ITEMS_PER_PAGE = 5;

const HEAD_CLASS =
  "p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider";

export interface IDocumentRowAction {
  key: string;
  icon: LucideIcon;
  title: string;
  onClick: () => void;
  isNeutral?: boolean;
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
  onInspect?: (document: TTableDocumentType) => void;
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
  onInspect,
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

  // Ignore les lignes sélectionnées qui ont disparu (suppression, refetch)
  const selectedIds = useMemo(() => {
    const existingIds = new Set(documents.map((d) => d.id));
    return selection.filter((id) => existingIds.has(id));
  }, [selection, documents]);

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return documents
      .filter((d) => matchesDocumentTab(d, activeTab))
      .filter(
        (d) =>
          query === "" ||
          d.name.toLowerCase().includes(query) ||
          (!isTemplates && d.tier.toLowerCase().includes(query)),
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime(),
      );
  }, [documents, activeTab, searchQuery, isTemplates]);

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
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          setSelectedIds={setSelection}
          setCurrentPage={setCurrentPage}
          isForTemplates={isTemplates}
        />

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <Table className="w-full text-left border-collapse">
            <TableHeader>
              <TableRow className="bg-slate-50/70 border-b border-slate-200">
                <TableHead className="p-4 pl-6 w-12">
                  <Checkbox
                    checked={isAllSelected}
                    ref={globalCheckBoxRef}
                    onCheckedChange={(value) => handleSelectAll(value)}
                    className="w-4 h-4  border-slate-300 rounded cursor-pointer data-checked:bg-ui-brand"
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
                    className="p-12 text-center text-slate-400 text-sm"
                  >
                    Aucun document trouvé dans cette vue.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedDocuments.map((document) => {
                  const isSelected = selectedIds.includes(document.id);
                  const iconClass = isTemplates
                    ? "bg-indigo-100 text-indigo-600 group-hover:bg-indigo-200"
                    : "bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600";
                  const canEditDocument = canEdit ? canEdit(document) : true;

                  return (
                    <TableRow
                      key={document.id}
                      className={`border-b border-slate-100 hover:bg-slate-50/70 transition-colors group text-slate-800 h-16 ${isSelected ? "bg-indigo-50/30" : ""}`}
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
                            <span className="text-xs text-slate-400 mt-1 block">
                              {`Rédigé par ${document.author.firstName} ${document.author.lastName}`}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      {!isTemplates && (
                        <TableCell className="p-4 text-sm font-medium text-slate-600 align-middle">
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
                      <TableCell className="p-4 text-sm text-slate-500 align-middle">
                        {document.date}
                      </TableCell>

                      <TableCell className="p-4 pr-6 text-right align-middle">
                        {/* Boutons d'action : visibles uniquement au survol de la ligne */}
                        <div className="flex items-center justify-end">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 shadow-sm">
                            {(canEditDocument || isReadOnly) && (
                              <ActionBtn
                                icon={isReadOnly ? Eye : PenTool}
                                title={
                                  isReadOnly
                                    ? "Consulter"
                                    : isTemplates
                                      ? "Éditer le modèle"
                                      : "Éditer le contrat"
                                }
                                onClick={() =>
                                  router.push(
                                    `/fr/contracts/${kind}/${document.id}`,
                                  )
                                }
                              />
                            )}

                            {onInspect && (
                              <ActionBtn
                                icon={Eye}
                                title="Inspecter"
                                onClick={() => onInspect(document)}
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
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-white">
              <div className="text-xs font-medium text-slate-500">
                Affichage de{" "}
                <span className="font-bold text-slate-700">
                  {startIndex + 1}
                </span>{" "}
                à{" "}
                <span className="font-bold text-slate-700">
                  {Math.min(endIndex, filteredDocuments.length)}
                </span>{" "}
                sur{" "}
                <span className="font-bold text-slate-700">
                  {filteredDocuments.length}
                </span>{" "}
                documents
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(page - 1)}
                  disabled={page === 1}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Précédent
                </button>

                <div className="px-2 text-xs font-bold text-slate-400">
                  Page <span className="text-slate-700">{page}</span> /{" "}
                  {totalPages}
                </div>

                <button
                  onClick={() => setCurrentPage(page + 1)}
                  disabled={page === totalPages}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors"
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

      {children}
    </>
  );
};
