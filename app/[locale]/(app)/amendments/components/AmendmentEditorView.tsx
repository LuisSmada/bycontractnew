"use client";

import { FC, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileSignature,
  FileUp,
  Save,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from "lucide-react";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Subscript from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ContractActor } from "@/components/custom/ContractActor";
import { ResizableImage } from "@/components/custom/ResizableImage";
import { Indent } from "@/components/editor/extensions/Indent";
import { PageBreak } from "@/components/editor/extensions/PageBreak";
import { TableWithBorders } from "@/components/editor/extensions/TableWithBorders";
import { UnsavedChangesDialog } from "@/app/[locale]/(app)/contracts/components/UnsavedChangesDialog";
import { SendForSignatureDialog } from "@/app/[locale]/(app)/contracts/components/SendForSignatureDialog";
import { MarkAsSignedDialog } from "@/app/[locale]/(app)/contracts/components/MarkAsSignedDialog";
import {
  AMENDMENT_AWAITING_SIGNATURE,
  AMENDMENT_DRAFT,
  AMENDMENT_SIGNED,
  useCancelAmendmentSignatureMutation,
  useDeleteAmendmentMutation,
  useUpdateAmendmentMutation,
} from "@/src/store/api/amendmentsApiSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { useGetContractByIdQuery } from "@/src/store/api/contractsSlice";
import {
  useGuardedRouter,
  useNavigationGuard,
} from "@/src/navigation/NavigationGuard";
import { isFutureDate, sanitizeDate } from "@/src/helpers/generic";
import { ESignerStatus } from "@/src/types/apiResponseType";
import { IAmendmentResponse } from "@/src/types/amendmentTypes";
import { downloadAmendmentPdf } from "@/src/utils/downloadFiles";
import {
  operationInfo,
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { AmendmentTermsDialog } from "./AmendmentTermsDialog";
import { LinkedDeadlineBanner } from "@/app/[locale]/(app)/deadlines/LinkedDeadlineBanner";
import { formatChangeValue, getAmendmentStatusLabel } from "./amendmentLabels";

interface IAmendmentEditorView {
  amendment: IAmendmentResponse;
}

const InfoRow: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 text-xs">
    <span className="text-ui-textSubtle shrink-0">{label}</span>
    <span className="font-medium text-ui-text/90 text-right">{value}</span>
  </div>
);

const SignerIcon: FC<{ status: ESignerStatus }> = ({ status }) => {
  if (status === ESignerStatus.COMPLETED) {
    return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />;
  }
  if (status === ESignerStatus.DECLINED) {
    return <XCircle className="w-3.5 h-3.5 text-rose-600" />;
  }
  return <Clock className="w-3.5 h-3.5 text-amber-600" />;
};

// Monté avec une clé (id + statut): un changement de statut recharge l'éditeur
export const AmendmentEditorView: FC<IAmendmentEditorView> = ({
  amendment,
}) => {
  const router = useGuardedRouter();
  const { isReadOnly: isSubscriptionReadOnly } = useSubscriptionAccess();
  const [updateAmendment, { isLoading: isSaving }] =
    useUpdateAmendmentMutation();
  const [deleteAmendment, { isLoading: isDeleting }] =
    useDeleteAmendmentMutation();
  const [cancelSignature, { isLoading: isCanceling }] =
    useCancelAmendmentSignatureMutation();

  const { data: contract } = useGetContractByIdQuery(amendment.contractId);
  const isDraft = amendment.status === AMENDMENT_DRAFT;
  const isAwaiting = amendment.status === AMENDMENT_AWAITING_SIGNATURE;
  const isEditable = isDraft && !isSubscriptionReadOnly;
  const canWrite = !isSubscriptionReadOnly && (isDraft || isAwaiting);

  const [title, setTitle] = useState(amendment.title);
  const [savedTitle, setSavedTitle] = useState(amendment.title);
  const [isBodyDirty, setIsBodyDirty] = useState(false);
  const baselineBodyRef = useRef<string | null>(null);

  const [isSendOpen, setIsSendOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isUnsavedOpen, setIsUnsavedOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const pendingNavigationRef = useRef<(() => void) | null>(null);

  const editor = useEditor({
    extensions: [
      ResizableImage,
      TextAlign.configure({
        types: ["heading", "paragraph"],
        alignments: ["left", "center", "right", "justify"],
        defaultAlignment: "left",
      }),
      Subscript,
      Superscript,
      Indent,
      PageBreak,
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TableKit.configure({ table: false }),
      TableWithBorders.configure({ resizable: true }),
    ],
    content: amendment.bodyJson,
    editable: isEditable,
    // Tiptap normalise légèrement le JSON: on compare à l'instantané pris à la création
    onCreate: ({ editor }) => {
      baselineBodyRef.current = JSON.stringify(editor.getJSON());
    },
    onUpdate: ({ editor }) => {
      setIsBodyDirty(
        JSON.stringify(editor.getJSON()) !== baselineBodyRef.current,
      );
    },
    editorProps: {
      attributes: {
        lang: "fr",
        spellcheck: "true",
        class:
          "outline-none font-serif text-sm leading-relaxed text-ui-text/90 min-h-[800px] prose prose-slate max-w-none prose-headings:font-sans prose-headings:font-bold",
      },
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    editor?.setEditable(isEditable, false);
  }, [editor, isEditable]);

  const isDirty = isEditable && (isBodyDirty || title !== savedTitle);

  useNavigationGuard(isDirty && !isLeaving, (proceed) => {
    pendingNavigationRef.current = proceed;
    setIsUnsavedOpen(true);
  });

  const backToContract = () =>
    router.push(`/fr/contracts/contract/${amendment.contractId}`);

  const handleSave = async () => {
    if (!editor) {
      return;
    }
    try {
      await updateAmendment({
        id: amendment.id,
        request: {
          title: title.trim() || amendment.title,
          bodyJson: editor.getJSON(),
          bodyText: editor.getText(),
        },
      }).unwrap();
      baselineBodyRef.current = JSON.stringify(editor.getJSON());
      setIsBodyDirty(false);
      setSavedTitle(title);
      operationSuccess("Avenant enregistré.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleCancelSignature = async () => {
    try {
      await cancelSignature(amendment.id).unwrap();
      operationInfo("L'envoi en signature a été annulé.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteAmendment(amendment.id).unwrap();
      operationSuccess("Avenant supprimé.");
      setIsLeaving(true);
      setIsDeleteOpen(false);
      backToContract();
    } catch (e) {
      setIsDeleteOpen(false);
      responseErrorApi(e);
    }
  };

  const statusLabel = getAmendmentStatusLabel(amendment.status);
  const signature = amendment.signature;

  return (
    <>
      <div className="flex flex-col h-[calc(100dvh-3.5rem)] overflow-hidden">
        <div className="h-14 bg-white border-b border-ui-separator flex items-center justify-between px-6 shrink-0 z-20 shadow-sm">
          <div className="flex items-center gap-4">
            <Button
              onClick={backToContract}
              className="text-ui-textSubtle/80 hover:text-ui-brand transition-colors cursor-pointer bg-transparent hover:bg-transparent"
              title="Retour au contrat"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="h-4 w-px bg-ui-separator"></div>
            <Input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              readOnly={!isEditable}
              maxLength={200}
              placeholder="Titre de l'avenant"
              className="text-lg font-bold font-sans text-ui-text bg-transparent border-none outline-none focus-visible:ring-ui-brand rounded px-2 w-80 transition-all hover:bg-ui-bg"
            />
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusLabel.className}`}
            >
              {statusLabel.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() =>
                downloadAmendmentPdf(amendment.id, amendment.title)
              }
              className="px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {amendment.hasSignedPdf ? "PDF signé" : "Télécharger"}
              </span>
            </Button>

            {canWrite && (
              <Button
                variant="outline"
                onClick={() => setIsImportOpen(true)}
                disabled={isDirty || isSaving}
                title="Importer l'avenant signé (PDF)"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Importer le signé</span>
              </Button>
            )}

            {canWrite && isDraft && (
              <>
                <Button
                  variant="ghost"
                  onClick={() => setIsDeleteOpen(true)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Supprimer</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsSendOpen(true)}
                  disabled={isDirty || isSaving}
                  title={
                    isDirty
                      ? "Enregistrez vos modifications avant l'envoi : c'est la version enregistrée qui sera signée."
                      : undefined
                  }
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <FileSignature className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Envoyer en signature</span>
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={!isDirty || isSaving}
                  className="px-4 py-1.5 bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer flex items-center gap-2"
                >
                  {isSaving ? (
                    <Spinner className="size-3.5" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">Mettre à jour</span>
                </Button>
              </>
            )}

            {canWrite && isAwaiting && (
              <Button
                variant="outline"
                onClick={handleCancelSignature}
                disabled={isCanceling}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
              >
                {isCanceling ? (
                  <Spinner className="size-3.5" />
                ) : (
                  "Annuler l'envoi"
                )}
              </Button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 flex overflow-hidden">
          <ContractActor
            editor={editor}
            onInsertImage={() =>
              operationWarning(
                "Les images ne sont pas prises en charge dans les avenants.",
              )
            }
          />

          <aside className="w-80 bg-white border-l border-ui-separator flex flex-col shrink-0 z-10 h-full min-h-0 overflow-y-auto p-5 space-y-5">
            <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
              Avenant n°{amendment.number}
            </h4>

            <div className="bg-ui-bg rounded-xl border border-ui-separator/60 p-3 space-y-2.5">
              <InfoRow label="Contrat" value={amendment.contractName} />
              <InfoRow
                label="Date d'effet"
                value={
                  amendment.effectiveDate
                    ? sanitizeDate(amendment.effectiveDate)
                    : "À la signature"
                }
              />
              {amendment.signedAt && (
                <InfoRow
                  label="Signé le"
                  value={sanitizeDate(amendment.signedAt)}
                />
              )}
              {amendment.appliedAt && (
                <InfoRow
                  label="Appliqué le"
                  value={sanitizeDate(amendment.appliedAt)}
                />
              )}
            </div>

            {amendment.summary && (
              <p className="text-xs text-ui-textSubtle leading-relaxed">
                {amendment.summary}
              </p>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
                  {amendment.appliedAt
                    ? "Modifications appliquées"
                    : "Modifications proposées"}
                </h4>
                {isEditable && (
                  <Button
                    variant="ghost"
                    onClick={() => setIsTermsOpen(true)}
                    className="h-6 px-2 text-[11px] font-semibold text-ui-brand flex items-center gap-1"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    Modifier
                  </Button>
                )}
              </div>
              {amendment.changes.length === 0 ? (
                <p className="text-[11px] text-ui-textSubtle">
                  Aucune modification de conditions.
                </p>
              ) : (
                <ul className="space-y-2">
                  {amendment.changes.map((change) => (
                    <li
                      key={change.field}
                      className="p-2.5 rounded-xl border border-ui-separator/60 bg-ui-bg text-xs"
                    >
                      <p className="font-semibold text-ui-text/90">
                        {change.label}
                      </p>
                      <p className="text-ui-textSubtle mt-0.5">
                        {formatChangeValue(
                          change.before,
                          change.field,
                          contract?.currency,
                        )}
                        <span className="mx-1.5 text-ui-border">→</span>
                        <span className="font-semibold text-ui-text/90">
                          {formatChangeValue(
                            change.after,
                            change.field,
                            contract?.currency,
                          )}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {amendment.status === AMENDMENT_SIGNED && (
              <p className="text-[11px] font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
                {isFutureDate(amendment.effectiveDate)
                  ? `Signé, pas encore en vigueur : les modifications s'appliqueront au contrat le ${sanitizeDate(amendment.effectiveDate as string)}.`
                  : "Signé, mais pas appliqué : le contrat n'est peut-être plus modifiable (expiré, résilié ou archivé). Vérifiez son état."}
              </p>
            )}

            <LinkedDeadlineBanner
              deadlineId={amendment.deadlineId ?? null}
              canClose={false}
              hint={
                !isDraft && !isAwaiting
                  ? "L'avenant est signé : l'échéance est clôturée automatiquement quand ses modifications sont appliquées au contrat (elle passe alors dans « Traitées »)."
                  : undefined
              }
            />

            {amendment.warnings.length > 0 && (
              <div className="p-3 border border-amber-200 bg-amber-50 rounded-xl space-y-1.5">
                <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <AlertTriangle className="w-4 h-4" />À vérifier
                </p>
                <ul className="list-disc pl-5 text-xs text-amber-900 space-y-1">
                  {amendment.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {signature && signature.signers.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
                  Signature électronique
                </h4>
                <ul className="space-y-1.5">
                  {signature.signers.map((signer) => (
                    <li
                      key={signer.email}
                      className="flex items-center gap-2 text-xs text-ui-text/80"
                    >
                      <SignerIcon status={signer.status} />
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{signer.name}</span>
                        <span className="text-ui-textSubtle/80">
                          {" "}
                          · {signer.email}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                {isAwaiting && (
                  <p className="text-[10px] text-ui-textSubtle">
                    L&apos;avenant est verrouillé tant que la signature est en
                    cours.
                  </p>
                )}
              </div>
            )}

            <p className="text-[11px] text-ui-textSubtle italic leading-relaxed">
              {amendment.disclaimer ??
                "Modèle de texte indicatif : faites-le relire par un juriste avant de le faire signer."}
            </p>
          </aside>
        </div>
      </div>

      <SendForSignatureDialog
        isOpen={isSendOpen}
        onClose={() => setIsSendOpen(false)}
        contractId={amendment.contractId}
        contractName={amendment.contractName}
        amendmentId={amendment.id}
        warnings={amendment.warnings}
      />

      <MarkAsSignedDialog
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        contractName={`${amendment.title} - ${amendment.contractName}`}
        idContract={amendment.contractId}
        idAmendment={amendment.id}
      />

      <AmendmentTermsDialog
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        contractId={amendment.contractId}
        contractName={amendment.contractName}
        amendment={amendment}
      />

      <Dialog
        open={isDeleteOpen}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setIsDeleteOpen(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-white rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-ui-text">
              Supprimer cet avenant ?
            </DialogTitle>
            <DialogDescription className="text-xs text-ui-textSubtle">
              Le brouillon « {amendment.title} » sera supprimé définitivement.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="ghost"
              onClick={() => setIsDeleteOpen(false)}
              disabled={isDeleting}
              className="text-xs font-semibold"
            >
              Annuler
            </Button>
            <Button
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-6"
            >
              {isDeleting ? <Spinner className="size-4" /> : "Supprimer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <UnsavedChangesDialog
        isUnsavedModalOpened={isUnsavedOpen}
        setIsUnsavedModalOpened={setIsUnsavedOpen}
        onConfirmLeave={() => {
          const proceed = pendingNavigationRef.current;
          pendingNavigationRef.current = null;
          setIsLeaving(true);
          proceed?.();
        }}
      />
    </>
  );
};
