"use client";

import { FC, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileSignature,
  Save,
  Send,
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
import {
  useCancelLetterSignatureMutation,
  useDeleteLetterMutation,
  useUpdateLetterMutation,
} from "@/src/store/api/lettersApiSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import {
  useGuardedRouter,
  useNavigationGuard,
} from "@/src/navigation/NavigationGuard";
import { sanitizeDate } from "@/src/helpers/generic";
import { ESignerStatus } from "@/src/types/apiResponseType";
import {
  ELetterStatus,
  ESendingMethod,
  ILetterResponse,
} from "@/src/types/deadlineLetterTypes";
import { downloadLetterPdf } from "@/src/utils/downloadFiles";
import {
  operationInfo,
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { SendLetterSignatureDialog } from "./SendLetterSignatureDialog";
import { ConfirmLetterSentDialog } from "./ConfirmLetterSentDialog";
import { LinkedDeadlineBanner } from "@/app/[locale]/(app)/deadlines/LinkedDeadlineBanner";
import {
  LETTER_KIND_LABELS,
  LETTER_STATUS_LABELS,
  SENDING_METHOD_LABELS,
} from "./letterLabels";

interface ILetterEditorView {
  letter: ILetterResponse;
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
export const LetterEditorView: FC<ILetterEditorView> = ({ letter }) => {
  const router = useGuardedRouter();
  const { isReadOnly: isSubscriptionReadOnly } = useSubscriptionAccess();
  const [updateLetter, { isLoading: isSaving }] = useUpdateLetterMutation();
  const [deleteLetter, { isLoading: isDeleting }] = useDeleteLetterMutation();
  const [cancelSignature, { isLoading: isCanceling }] =
    useCancelLetterSignatureMutation();

  const isDraft = letter.status === ELetterStatus.DRAFT;
  const isEditable = isDraft && !isSubscriptionReadOnly;

  const [title, setTitle] = useState(letter.title);
  const [savedTitle, setSavedTitle] = useState(letter.title);
  const [isBodyDirty, setIsBodyDirty] = useState(false);
  const baselineBodyRef = useRef<string | null>(null);

  const [isSendOpen, setIsSendOpen] = useState(false);
  const [isSentOpen, setIsSentOpen] = useState(false);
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
    content: letter.bodyJson,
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
    router.push(`/fr/contracts/contract/${letter.contractId}`);

  const handleSave = async () => {
    if (!editor) {
      return;
    }
    try {
      await updateLetter({
        id: letter.id,
        request: {
          title: title.trim() || letter.title,
          bodyJson: editor.getJSON(),
          bodyText: editor.getText(),
        },
      }).unwrap();
      baselineBodyRef.current = JSON.stringify(editor.getJSON());
      setIsBodyDirty(false);
      setSavedTitle(title);
      operationSuccess("Lettre enregistrée.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleCancelSignature = async () => {
    try {
      await cancelSignature(letter.id).unwrap();
      operationInfo("L'envoi en signature a été annulé.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteLetter(letter.id).unwrap();
      operationSuccess("Lettre supprimée.");
      setIsLeaving(true);
      setIsDeleteOpen(false);
      router.push(`/fr/contracts/contract/${letter.contractId}`);
    } catch (e) {
      setIsDeleteOpen(false);
      responseErrorApi(e);
    }
  };

  const statusLabel = LETTER_STATUS_LABELS[letter.status];
  const signature = letter.signature;
  const canWrite = isDraft && !isSubscriptionReadOnly;
  const isSigned = letter.status === ELetterStatus.SIGNED;
  // Lettre signée, ou brouillon posté par courrier (sans signature électronique)
  const canConfirmSent = !isSubscriptionReadOnly && (isSigned || isDraft);
  const linkedDeadlineHint = isSigned
    ? "La lettre est signée : envoyez-la au cocontractant, puis cliquez sur « Confirmer l'envoi ». L'échéance est clôturée automatiquement si l'envoi est dans les délais."
    : letter.status === ELetterStatus.SENT
      ? "Lettre envoyée mais échéance restée ouverte : l'envoi est hors délai. Marquez-la comme traitée une fois la situation réglée avec le cocontractant."
      : undefined;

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
              placeholder="Titre de la lettre"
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
              onClick={() => downloadLetterPdf(letter.id, letter.title)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {letter.hasSignedPdf ? "PDF signé" : "Télécharger"}
              </span>
            </Button>

            {canConfirmSent && (
              <Button
                variant={isSigned ? "default" : "outline"}
                onClick={() => setIsSentOpen(true)}
                disabled={isDirty || isSaving}
                title={
                  isDirty
                    ? "Enregistrez vos modifications avant de confirmer l'envoi."
                    : isSigned
                      ? undefined
                      : "À utiliser si vous avez envoyé cette lettre par courrier, sans signature électronique."
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer ${
                  isSigned
                    ? "bg-ui-brand hover:bg-ui-brandHover text-white font-bold"
                    : ""
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Confirmer l&apos;envoi</span>
              </Button>
            )}

            {canWrite && (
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

            {letter.status === ELetterStatus.AWAITING_SIGNATURE &&
              !isSubscriptionReadOnly && (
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
                "Les images ne sont pas prises en charge dans les lettres.",
              )
            }
          />

          <aside className="w-80 bg-white border-l border-ui-separator flex flex-col shrink-0 z-10 h-full min-h-0 overflow-y-auto p-5 space-y-5">
            <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
              Lettre
            </h4>

            <div className="bg-ui-bg rounded-xl border border-ui-separator/60 p-3 space-y-2.5">
              <InfoRow label="Type" value={LETTER_KIND_LABELS[letter.kind]} />
              <InfoRow label="Contrat" value={letter.contractName} />
              {letter.letterDate && (
                <InfoRow
                  label="Date de la lettre"
                  value={sanitizeDate(letter.letterDate)}
                />
              )}
              {letter.noticeDeadline && (
                <InfoRow
                  label="Date limite de préavis"
                  value={`${sanitizeDate(letter.noticeDeadline)}${
                    letter.daysUntilNoticeDeadline !== null
                      ? ` (${letter.daysUntilNoticeDeadline} j)`
                      : ""
                  }`}
                />
              )}
              {letter.endDate && (
                <InfoRow
                  label="Fin du contrat"
                  value={sanitizeDate(letter.endDate)}
                />
              )}
            </div>

            <LinkedDeadlineBanner
              deadlineId={letter.deadlineId ?? null}
              canClose={letter.status === ELetterStatus.SENT}
              hint={linkedDeadlineHint}
            />

            {letter.status === ELetterStatus.SENT && (
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 space-y-2">
                <p className="flex items-center gap-2 text-xs font-bold text-teal-800">
                  <Send className="w-4 h-4" />
                  Lettre envoyée
                </p>
                {letter.sentAt && (
                  <InfoRow
                    label="Envoyée le"
                    value={sanitizeDate(letter.sentAt)}
                  />
                )}
                {letter.sentMethod && (
                  <InfoRow
                    label="Mode d'envoi"
                    value={SENDING_METHOD_LABELS[letter.sentMethod]}
                  />
                )}
              </div>
            )}

            {letter.warnings.length > 0 && (
              <div className="p-3 border border-amber-200 bg-amber-50 rounded-xl space-y-1.5">
                <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <AlertTriangle className="w-4 h-4" />À vérifier
                </p>
                <ul className="list-disc pl-5 text-xs text-amber-900 space-y-1">
                  {letter.warnings.map((warning) => (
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
                {letter.status === ELetterStatus.AWAITING_SIGNATURE && (
                  <p className="text-[10px] text-ui-textSubtle">
                    La lettre est verrouillée tant que la signature est en
                    cours. Vérifiez vos emails pour signer.
                  </p>
                )}
              </div>
            )}

            <p className="text-[11px] text-ui-textSubtle italic leading-relaxed">
              {letter.disclaimer}
            </p>
          </aside>
        </div>
      </div>

      <SendLetterSignatureDialog
        isOpen={isSendOpen}
        onClose={() => setIsSendOpen(false)}
        letter={letter}
      />

      <ConfirmLetterSentDialog
        isOpen={isSentOpen}
        onClose={() => setIsSentOpen(false)}
        letterId={letter.id}
        defaultMethod={isSigned ? ESendingMethod.REGISTERED_EMAIL : undefined}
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
              Supprimer cette lettre ?
            </DialogTitle>
            <DialogDescription className="text-xs text-ui-textSubtle">
              Le brouillon « {letter.title} » sera supprimé définitivement.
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
