"use client";

import { FC, useEffect, useMemo, useRef, useState } from "react";
import { ContractActor } from "./ContractActor";
import { usePathname, useRouter } from "next/navigation";
import { ResizableImage } from "./ResizableImage";
import FileHandler from "@tiptap/extension-file-handler";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import StarterKit from "@tiptap/starter-kit";
import { Editor, useEditor, useEditorState } from "@tiptap/react";
import Subscript from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { SaveContractDialog } from "@/app/[locale]/(app)/contracts/components/SaveContractDialog";
import {
  useContractTypes,
  useCreateContractMutation,
  useCurrentSignatureRequest,
  useUpdateContractMutation,
} from "@/src/store/api/contractsSlice";
import { ContractEditorSide } from "./ContractEditorSide";
import { useGetCurrentUserQuery } from "@/src/store/api/authApiSlice";
import {
  assertsNonNullable,
  collectBlobUrls,
  replaceBlobUrls,
} from "@/src/helpers/generic";
import {
  ESignatureRequestStatus,
  ICreateContractRequest,
  ICreateTemplateRequest,
  IUpdateContractRequest,
  IUpdateTemplateRequest,
} from "@/src/types/apiResponseType";
import { ContractEditorContextBar } from "./ContractEditorContextBar";
import { UnsavedChangesDialog } from "@/app/[locale]/(app)/contracts/components/UnsavedChangesDialog";
import {
  EContractStatus,
  EContractType,
  ETemplateStatus,
  EUserRole,
  TDocumentStatus,
  TToastType,
  ISignatureAction,
  TContractEditorDocument,
} from "@/src/model/entities";
import { canModifyTemplate } from "@/src/helpers/templates";
import {
  applyVariableValues,
  normalizeVariable,
  toVariableRequest,
} from "@/src/helpers/templateVariables";
import { FillTemplateVariablesForm } from "./FillTemplateVariablesForm";
import { resolveTemplateContent } from "@/src/helpers/editorContent";
import {
  isContractLocked,
  isContractArchived,
  canBeSentForSignature,
} from "@/src/utils/documentsUtils";
import {
  getMissingRequiredFields,
  validateContractTerms,
} from "@/src/helpers/contractTerms";
import { getContractFieldRules } from "@/src/helpers/contractTypes";
import { getMediaUrl } from "@/src/helpers/media";
import { getDefaultSigner } from "@/src/helpers/signature";
import { useNavigationGuard } from "@/src/navigation/NavigationGuard";
import { SendForSignatureDialog } from "@/app/[locale]/(app)/contracts/components/SendForSignatureDialog";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import {
  operationInfo,
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import {
  useCreateTemplateMutation,
  useGetTemplateByIdQuery,
  useUpdateTemplateMutation,
} from "@/src/store/api/templatesApiSlice";
import { LoadingScreen } from "./LoadingScreen";
import { Indent } from "../editor/extensions/Indent";
import { PageBreak } from "../editor/extensions/PageBreak";
import { Pagination } from "../editor/extensions/Pagination";
import { TemplateVariableHighlight } from "../editor/extensions/TemplateVariableHighlight";
import { TableWithBorders } from "../editor/extensions/TableWithBorders";
import { useUploadMediaMutation } from "@/src/store/api/mediaApiSlice";

interface IContractEditorWrapper {
  document: TContractEditorDocument | null;
  idTemplate?: string | null;
  isForCreateTemplate?: boolean;
}

export const ContractEditorWrapper: FC<IContractEditorWrapper> = ({
  document,
  idTemplate,
  isForCreateTemplate,
}) => {
  const router = useRouter();
  const { data, isLoading } = useGetTemplateByIdQuery(idTemplate ?? "", {
    skip: !idTemplate,
  });
  // Texte du modèle dont les repères {{clé}} ont été remplacés (étape « Informations »)
  const [filledContent, setFilledContent] = useState<object | null>(null);
  const [isFormDone, setIsFormDone] = useState(false);

  const templateVariables = (data?.variables ?? []).map(normalizeVariable);
  // Seulement pour un nouveau contrat: un contrat existant garde son texte
  const needsVariablesForm =
    !!idTemplate &&
    !document &&
    !isForCreateTemplate &&
    templateVariables.length > 0 &&
    !isFormDone;

  const templateData = {
    id: data?.id,
    name: data?.name,
    content: resolveTemplateContent(!!document, filledContent, data?.body),
    contractType: data?.contractType ?? null,
  };

  if (isLoading) {
    return <LoadingScreen message="Chargement du modèle sélectionné..." />;
  }

  if (needsVariablesForm && data) {
    return (
      <FillTemplateVariablesForm
        templateName={data.name}
        variables={templateVariables}
        onSubmit={(values, currencies) => {
          setFilledContent(
            applyVariableValues(
              data.body,
              templateVariables,
              values,
              currencies,
            ),
          );
          setIsFormDone(true);
        }}
        onSkip={() => setIsFormDone(true)}
        onBack={() => router.back()}
      />
    );
  }

  return (
    <ContractEditor
      document={document}
      templateData={templateData}
      isForCreateTemplate={isForCreateTemplate}
    />
  );
};

interface IContractEditor {
  document: TContractEditorDocument | null;
  templateData?: {
    id?: string;
    name?: string;
    content?: object;
    contractType?: EContractType | null;
  };
  isForCreateTemplate?: boolean;
}

const ContractEditor = (props: IContractEditor) => {
  const initialDocument = props.document;
  const router = useRouter();
  const path = usePathname();
  const isNewDocument = path.includes("new");

  const { data: currentUser } = useGetCurrentUserQuery();
  assertsNonNullable(currentUser);
  const { types: contractTypes } = useContractTypes();

  const [createContract, { isLoading: isLoadingCreateContract }] =
    useCreateContractMutation();
  const [updateContrat, { isLoading: isUpdatingContract }] =
    useUpdateContractMutation();
  const [uploadMedia, { isLoading: isUploadingMedia }] =
    useUploadMediaMutation();
  const [createTemplate, { isLoading: isCreatingTemplate }] =
    useCreateTemplateMutation();
  const [updateTemplate, { isLoading: isUpdatingTemplate }] =
    useUpdateTemplateMutation();

  const [workingDocument, setWorkingDocument] =
    useState<TContractEditorDocument | null>(() => {
      if (props.isForCreateTemplate) {
        return {
          ...(initialDocument || {}),
          isTemplate: true,
          name: "",
          contractType: null,
          variables: [],
          author: {
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
          },
          body: {},
        } as unknown as TContractEditorDocument;
      }

      if (isNewDocument) {
        return {
          ...(initialDocument || {}),
          isTemplate: false,
          // Le type du modèle choisi est proposé par défaut
          ...(props.templateData?.contractType
            ? { contractType: props.templateData.contractType }
            : {}),
          author: {
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
          },
          body: props.templateData?.content ?? {},
          idTemplate: props.templateData?.id ?? null,
        } as TContractEditorDocument;
      }

      return initialDocument;
    });

  const [isSaveModalOpened, setIsSaveModalOpened] = useState(false);
  const [isUnsavedModalOpened, setIsUnsavedModalOpened] = useState(false);
  const [isSignatureModalOpened, setIsSignatureModalOpened] = useState(false);
  const [baselineBody, setBaselineBody] = useState<string | null>(null);
  // Navigation en attente de la réponse de l'utilisateur (rester ou quitter)
  const pendingNavigationRef = useRef<(() => void) | null>(null);
  const [pendingFiles, setPendingFiles] = useState(() => new Map());

  // Ref utilisée uniquement dans les useEffect pour libérer les blob URLs au démontage
  const pendingFilesCleanupRef = useRef(pendingFiles);

  const documentContent = workingDocument?.body ?? "";

  const isProcessing =
    isLoadingCreateContract ||
    isUpdatingContract ||
    isCreatingTemplate ||
    isUpdatingTemplate ||
    isUploadingMedia;

  const updateField = <K extends keyof TContractEditorDocument>(
    field: K,
    value: TContractEditorDocument[K],
  ) => {
    setWorkingDocument((prev) => {
      if (!prev) {
        return {} as TContractEditorDocument;
      }

      return {
        ...prev,
        [field]: value,
      };
    });
  };

  // 3. Détecter si des modifications ont été faites (Dirty State).
  // Le corps est comparé à l'instantané pris à la création de l'éditeur: Tiptap
  // normalise légèrement le JSON, ce qui ne doit pas compter comme une modification.
  const isDocumentModified = useMemo(() => {
    if (!initialDocument || !workingDocument) {
      return !!workingDocument;
    }

    const { body: initialBody, ...initialRest } = initialDocument;
    const { body: workingBody, ...workingRest } = workingDocument;

    if (JSON.stringify(initialRest) !== JSON.stringify(workingRest)) {
      return true;
    }
    if (workingBody === initialBody) {
      return false;
    }
    return (
      JSON.stringify(workingBody) !==
      (baselineBody ?? JSON.stringify(initialBody))
    );
  }, [initialDocument, workingDocument, baselineBody]);

  const { isReadOnly: isSubscriptionReadOnly } = useSubscriptionAccess();

  // Contrat déjà enregistré (ni modèle, ni nouveau document)
  const savedContract =
    !isNewDocument && workingDocument && !workingDocument.isTemplate
      ? workingDocument
      : null;

  // Tant qu'une demande de signature est en cours, le contenu est verrouillé
  // (le back refuse aussi toute modification avec un 409).
  const { data: signatureRequest } = useCurrentSignatureRequest(
    savedContract?.id ?? null,
  );
  const isSignaturePending =
    signatureRequest?.status === ESignatureRequestStatus.PENDING;

  // Modèle global: seul un SUPER_ADMIN le modifie (`editable`, calculé par le back)
  const isTemplateLocked =
    !!workingDocument?.isTemplate &&
    !canModifyTemplate(workingDocument, currentUser.role);

  const isNotEditable =
    isSubscriptionReadOnly ||
    isSignaturePending ||
    isTemplateLocked ||
    (!workingDocument?.isTemplate &&
      !!workingDocument?.status &&
      (isContractLocked(workingDocument.status) ||
        isContractArchived(workingDocument.status, workingDocument.archived)));

  // Contrôles avant enregistrement: nom, cohérence des dates, montant, préavis.
  // Un modèle n'a que son nom à contrôler.
  const [hasTriedSave, setHasTriedSave] = useState(false);
  const validationErrors = useMemo(() => {
    if (!workingDocument) {
      return {};
    }
    return workingDocument.isTemplate
      ? validateContractTerms({ name: workingDocument.name })
      : validateContractTerms(
          workingDocument,
          getContractFieldRules(workingDocument.contractType, contractTypes),
        );
  }, [workingDocument, contractTypes]);
  // Le nom n'est signalé qu'après une tentative d'enregistrement
  const visibleErrors = hasTriedSave
    ? validationErrors
    : Object.fromEntries(
        Object.entries(validationErrors).filter(([field]) => field !== "name"),
      );

  const handleRequestSave = () => {
    setHasTriedSave(true);
    const [firstError] = Object.values(validationErrors);
    if (firstError) {
      operationWarning(firstError);
      return;
    }
    setIsSaveModalOpened(true);
  };

  const insertLocalImage = (
    currentEditor: Editor,
    file: File,
    pos?: number,
  ) => {
    const blobUrl = URL.createObjectURL(file);
    setPendingFiles((prev) => {
      const next = new Map(prev);
      next.set(blobUrl, file);
      return next;
    });

    const targetPos = pos ?? currentEditor.state.selection.anchor;
    currentEditor
      .chain()
      .insertContentAt(targetPos, {
        type: "image",
        attrs: { src: blobUrl },
      })
      .focus()
      .run();
  };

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
      Pagination,
      // Surbrillance des repères {{clé}}: uniquement dans les modèles (création et consultation)
      ...(workingDocument?.isTemplate ? [TemplateVariableHighlight] : []),
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      TableKit.configure({ table: false }),
      TableWithBorders.configure({ resizable: true }),
      FileHandler.configure({
        allowedMimeTypes: [
          "image/png",
          "image/jpeg",
          "image/gif",
          "image/webp",
        ],
        onDrop: (currentEditor, files, pos) => {
          files.forEach((file) => insertLocalImage(currentEditor, file, pos));
        },
        onPaste: (currentEditor, files, htmlContent) => {
          files.forEach((file) => {
            if (htmlContent) {
              return false;
            }
            insertLocalImage(currentEditor, file);
          });
        },
      }),
    ],
    content: props.templateData?.content ?? documentContent,
    editable: !isNotEditable,
    onCreate: ({ editor }) => {
      setBaselineBody(JSON.stringify(editor.getJSON()));
    },
    onUpdate: ({ editor }) => {
      updateField("body", editor.getJSON());
    },
    editorProps: {
      attributes: {
        lang: "fr",
        spellcheck: "true",
        // Classes Tailwind appliquées directement à la zone de saisie pour correspondre à la maquette
        class:
          "outline-none font-serif text-sm leading-relaxed text-ui-text/90 min-h-[800px] prose prose-slate max-w-none prose-headings:font-sans prose-headings:font-bold",
      },
    },
    // Don't render immediately on the server to avoid SSR issues
    immediatelyRender: false,
  });

  const cannotSave = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) {
        return documentContent === "" ? true : false;
      }
      return editor.isEmpty;
    },
  });

  // emitUpdate=false: changer l'état éditable n'est pas une modification du document
  useEffect(() => {
    editor?.setEditable(!isNotEditable, false);
  }, [editor, isNotEditable]);

  // Modifications à perdre si l'utilisateur quitte: un nouveau document n'en a
  // que s'il contient quelque chose; un document verrouillé n'en a jamais.
  const hasUnsavedChanges =
    !isNotEditable &&
    (isNewDocument
      ? !cannotSave || !!workingDocument?.name?.trim()
      : isDocumentModified);

  useNavigationGuard(hasUnsavedChanges, (proceed) => {
    pendingNavigationRef.current = proceed;
    setIsUnsavedModalOpened(true);
  });

  const handleConfirmLeave = () => {
    const proceed = pendingNavigationRef.current;
    pendingNavigationRef.current = null;
    if (proceed) {
      proceed();
    } else {
      router.back();
    }
  };

  // Champs obligatoires pour ce type de contrat, exigés à l'envoi en signature
  const missingRequiredFields = savedContract
    ? getMissingRequiredFields(
        savedContract,
        getContractFieldRules(savedContract.contractType, contractTypes),
      )
    : [];

  const signatureAction: ISignatureAction | null =
    savedContract &&
    !savedContract.archived &&
    !isSubscriptionReadOnly &&
    !isSignaturePending &&
    canBeSentForSignature(savedContract.status)
      ? {
          label: signatureRequest
            ? "Renvoyer en signature"
            : "Envoyer en signature",
          disabled: isDocumentModified || isProcessing,
          title: isDocumentModified
            ? "Enregistrez vos modifications avant l'envoi : c'est la version enregistrée qui sera signée."
            : undefined,
          // Un bouton inactif n'expliquerait rien: on avertit au clic
          onClick: () => {
            if (missingRequiredFields.length > 0) {
              operationWarning(
                `Renseignez avant l'envoi en signature : ${missingRequiredFields.join(", ")}.`,
              );
              return;
            }
            setIsSignatureModalOpened(true);
          },
        }
      : null;

  const resolvePendingImages = async (bodyJson: unknown): Promise<unknown> => {
    const activeBlobUrls = new Set<string>();
    collectBlobUrls(bodyJson, activeBlobUrls);

    const filesToUpload = Array.from(activeBlobUrls)
      .map((blobUrl) => ({
        blobUrl,
        file: pendingFiles.get(blobUrl),
      }))
      .filter(
        (entry): entry is { blobUrl: string; file: File } => !!entry.file,
      );

    if (filesToUpload.length === 0) {
      return bodyJson;
    }

    const uploadedMap = new Map<string, string>();
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "";

    await Promise.all(
      filesToUpload.map(async ({ blobUrl, file }) => {
        const formData = new FormData();
        formData.append("file", file);

        const res = await uploadMedia(formData).unwrap();

        // Construit l'URL permanente pointant vers GET /media/view (NEXT_PUBLIC_API_URL porte déjà /api/v1)
        const permanentUrl = getMediaUrl(res, apiBaseUrl);

        uploadedMap.set(blobUrl, permanentUrl);
        URL.revokeObjectURL(blobUrl);
      }),
    );

    // Retire les fichiers déjà uploadés du state (évite un double upload si createContract échoue)
    setPendingFiles((prev) => {
      const next = new Map(prev);
      uploadedMap.forEach((_, blobUrl) => next.delete(blobUrl));
      return next;
    });

    const resolvedBody = replaceBlobUrls(bodyJson, uploadedMap);

    editor?.commands.setContent(resolvedBody as Record<string, unknown>, {
      emitUpdate: false,
    });

    return resolvedBody;
  };

  const handleSaveContract = async (
    status: TDocumentStatus,
    message: string,
    toastType: TToastType = "info",
  ) => {
    try {
      if (!workingDocument) {
        setIsSaveModalOpened(false);
        operationWarning(
          "Les données ne sont pas complètes pour la sauvegarde.",
        );
        return; // On arrête la fonction ici
      }

      const rawBody = editor ? editor.getJSON() : workingDocument.body;
      const resolvedBody = await resolvePendingImages(rawBody);

      // Optionnel : Gérer ici la logique spécifique aux templates si besoin
      if (workingDocument.isTemplate) {
        const variables = (workingDocument.variables ?? []).map(
          toVariableRequest,
        );

        if (!initialDocument) {
          const createTemplatePayload: ICreateTemplateRequest = {
            name: workingDocument.name,
            status: status as ETemplateStatus,
            body: resolvedBody as object,
            ...(workingDocument.contractType
              ? { contractType: workingDocument.contractType }
              : {}),
            variables,
          };
          await createTemplate(createTemplatePayload).unwrap();
        } else {
          // Type absent = inchangé côté back: pour revenir à « tous les types »,
          // il faut demander explicitement l'effacement.
          const contractTypePatch = workingDocument.contractType
            ? { contractType: workingDocument.contractType }
            : initialDocument.contractType
              ? { clearContractType: true }
              : {};
          const updateTemplatePayload: Partial<IUpdateTemplateRequest> = {
            name: workingDocument.name,
            status: status as ETemplateStatus,
            body: resolvedBody as object,
            ...contractTypePatch,
            // Remplace toute la liste côté back
            variables,
          };
          await updateTemplate({
            id: workingDocument.id ?? "",
            request: updateTemplatePayload,
          }).unwrap();
        }
      } else {
        const basePayload = {
          autoRenew: workingDocument.autoRenew ?? false,
          contractType: workingDocument.contractType,
          effectiveDate: workingDocument.effectiveDate,
          expirationDate: workingDocument.expirationDate,
          noticePeriodDays: workingDocument.noticePeriodDays ?? null,
          name: workingDocument.name,
          value: workingDocument?.value,
          // Absente tant que l'utilisateur n'y touche pas (et que le back ne la renvoie pas)
          currency: workingDocument.currency ?? undefined,
          idCompany: workingDocument.company
            ? workingDocument.company.id
            : null,
          idParticularStakeholder: workingDocument.particularStakeholder
            ? workingDocument.particularStakeholder.id
            : null,
          bodyJson: resolvedBody as object,
          bodyText: editor?.getText() ?? "",
          status: status as EContractStatus,
        };

        if (!initialDocument) {
          const createPayload: ICreateContractRequest = {
            ...basePayload,
            idTemplate: workingDocument.idTemplate,
          };
          await createContract(createPayload).unwrap();
        } else {
          await updateContrat({
            id: workingDocument.id ?? "",
            request: basePayload as Partial<IUpdateContractRequest>,
          }).unwrap();
        }
      }

      // 4. Succès de l'opération
      setIsSaveModalOpened(false);

      if (toastType === "success") {
        operationSuccess(message);
      } else {
        operationInfo(message);
      }

      router.back();
    } catch (e: unknown) {
      setIsSaveModalOpened(false);
      responseErrorApi(e);
    }
  };

  useEffect(() => {
    pendingFilesCleanupRef.current = pendingFiles;
  }, [pendingFiles]);

  useEffect(() => {
    return () => {
      pendingFilesCleanupRef.current.forEach((_, blobUrl) =>
        URL.revokeObjectURL(blobUrl),
      );
    };
  }, []);

  // Hauteur = écran moins la Topbar (h-14): l'éditeur défile en interne, jamais la page.
  return (
    <>
      <div className="flex flex-col h-[calc(100dvh-3.5rem)] overflow-hidden">
        <ContractEditorContextBar
          workingDocument={workingDocument}
          isDocumentModified={isDocumentModified}
          onRequestSave={handleRequestSave}
          updateField={updateField}
          cannotSave={cannotSave}
          isProcessing={isProcessing}
          isLocked={isNotEditable}
          nameError={visibleErrors.name}
          signatureAction={signatureAction}
        />

        <div className="flex-1 min-h-0 flex overflow-hidden">
          <ContractActor
            editor={editor}
            onInsertImage={(file) => {
              if (editor) {
                insertLocalImage(editor, file);
              }
            }}
          />
          <ContractEditorSide
            document={workingDocument}
            updateField={updateField}
            templateName={props.templateData?.name}
            isSubscriptionReadOnly={isSubscriptionReadOnly}
            isSignaturePending={isSignaturePending}
            isTemplateLocked={isTemplateLocked}
            termsErrors={visibleErrors}
            hasUnsavedChanges={isDocumentModified}
            savedContractType={
              initialDocument && !initialDocument.isTemplate
                ? initialDocument.contractType
                : null
            }
            isSuperAdmin={currentUser.role === EUserRole.SUPER_ADMIN}
            onInsertVariable={(key) =>
              editor?.chain().focus().insertContent(`{{${key}}}`).run()
            }
          />
        </div>
      </div>

      <SaveContractDialog
        isSaveModalOpened={isSaveModalOpened}
        setIsSaveModalOpened={setIsSaveModalOpened}
        onContractSave={handleSaveContract}
      />

      {savedContract?.id && (
        <SendForSignatureDialog
          isOpen={isSignatureModalOpened}
          onClose={() => setIsSignatureModalOpened(false)}
          contractId={savedContract.id}
          contractName={savedContract.name}
          defaultSigner={getDefaultSigner(
            savedContract.company,
            savedContract.particularStakeholder,
          )}
        />
      )}

      <UnsavedChangesDialog
        isUnsavedModalOpened={isUnsavedModalOpened}
        setIsUnsavedModalOpened={setIsUnsavedModalOpened}
        onConfirmLeave={handleConfirmLeave}
      />
    </>
  );
};
