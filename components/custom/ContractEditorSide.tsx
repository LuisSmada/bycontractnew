"use client";

import { useState } from "react";
import { useGetCurrentUserQuery } from "@/src/store/api/authApiSlice";
import { assertsNonNullable, sanitizeDate } from "@/src/helpers/generic";
import { useContractTypes } from "@/src/store/api/contractsSlice";
import { ContractModality } from "./ContractEditing/ContractModality";
import { ContractSystemInformations } from "./ContractEditing/ContractSystemInformations";
import { ContractClassification } from "./ContractEditing/ContractClassification";
import { SignatureRequestPanel } from "./ContractEditing/SignatureRequestPanel";
import {
  IParticularStakeholder,
  TCompanyInfos,
} from "@/src/types/apiResponseType";
import {
  EContractFieldMode,
  EContractStatus,
  EContractType,
  TContractEditorContract,
  TContractEditorDocument,
  TContractEditorTemplate,
} from "@/src/model/entities";
import { LettersPanel } from "./ContractEditing/LettersPanel";
import { AmendmentsPanel } from "./ContractEditing/AmendmentsPanel";
import { canSeeTemplateDates } from "@/src/helpers/templates";
import { getContractFieldRules } from "@/src/helpers/contractTypes";
import { TemplateVariablesPanel } from "./ContractEditing/TemplateVariablesPanel";
import { ContractEndPanel } from "./ContractEditing/ContractEndPanel";
import { CancelTerminationDialog } from "@/app/[locale]/(app)/contracts/components/CancelTerminationDialog";
import {
  isContractArchived,
  isContractLocked,
  isTerminationScheduled,
} from "@/src/utils/documentsUtils";

interface IContractEditorSide {
  document: TContractEditorDocument | null;
  templateName?: string;
  isSubscriptionReadOnly: boolean;
  isSignaturePending: boolean;
  // Modèle de l'application consulté par un utilisateur non SUPER_ADMIN
  isTemplateLocked: boolean;
  // Erreurs de validation des modalités du contrat (dates, montant, préavis)
  termsErrors?: Record<string, string>;
  // Modifications non enregistrées: elles bloquent les actions qui rechargent le contrat
  hasUnsavedChanges?: boolean;
  // Type du contrat à l'ouverture: tant qu'il ne change pas, une valeur déjà
  // enregistrée dans un champ masqué reste visible
  savedContractType?: EContractType | null;
  isSuperAdmin: boolean;
  // Insère {{clé}} à la position du curseur dans le texte
  onInsertVariable: (key: string) => void;
  updateField: <K extends keyof TContractEditorDocument>(
    field: K,
    value: TContractEditorDocument[K],
  ) => void;
}

export const ContractEditorSide = ({
  document,
  updateField,
  templateName,
  isSubscriptionReadOnly,
  isSignaturePending,
  isTemplateLocked,
  termsErrors,
  hasUnsavedChanges = false,
  savedContractType = null,
  isSuperAdmin,
  onInsertVariable,
}: IContractEditorSide) => {
  const { data: currentUser } = useGetCurrentUserQuery();
  assertsNonNullable(currentUser);
  assertsNonNullable(document);
  assertsNonNullable(document?.author);

  const [activeTab, setActiveTab] = useState<"parametres" | "assistants">(
    "parametres",
  );
  // État pour afficher/masquer la barre de recherche
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isCancelTerminationOpen, setIsCancelTerminationOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const { types: contractTypes, isFromServer } = useContractTypes();

  const updateContractField = updateField as <
    K extends keyof TContractEditorContract,
  >(
    field: K,
    value: TContractEditorContract[K],
  ) => void;

  const updateTemplateField = updateField as <
    K extends keyof TContractEditorTemplate,
  >(
    field: K,
    value: TContractEditorTemplate[K],
  ) => void;

  const isDocumentContract = !document.isTemplate;
  const isDocumentTemplate = document.isTemplate;

  const fieldRules = getContractFieldRules(
    document.contractType,
    contractTypes,
  );

  const isReadOnly =
    isSubscriptionReadOnly ||
    isSignaturePending ||
    isTemplateLocked ||
    (isDocumentContract &&
      (isContractLocked(document.status) ||
        isContractArchived(document.status, document.archived)));

  // Lettres de non-reconduction / résiliation: contrat signé ou actif, non archivé
  const canPrepareLetters =
    isDocumentContract &&
    !document.archived &&
    (document.status === EContractStatus.SIGNED ||
      document.status === EContractStatus.ACTIVE);

  return (
    <div className="w-80 bg-white border-l border-ui-separator flex flex-col shrink-0 z-10 shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)] md:flex h-full min-h-0">
      {/* ONGLETS DU PANNEAU */}
      <div className="flex border-b border-ui-separator/60 shrink-0 h-12.5">
        <button
          onClick={() => setActiveTab("parametres")}
          className={`flex-1 py-3 text-xs font-bold border-b-2 transition-colors ${activeTab === "parametres" ? "text-ui-brand border-ui-brand" : "text-ui-textSubtle hover:text-ui-text/90 border-transparent"}`}
        >
          Paramètres
        </button>
        {/* <button
          onClick={() => setActiveTab("assistants")}
          className={`flex-1 py-3 text-xs font-bold border-b-2 transition-colors ${activeTab === "assistants" ? "text-ui-brand border-ui-brand" : "text-ui-textSubtle hover:text-ui-text/90 border-transparent"}`}
        >
          Variables & IA
        </button> */}
      </div>

      {/* CONTENU : PARAMÈTRES */}
      {activeTab === "parametres" && (
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-8 pb-20">
          {/* BLOC 1 : CLASSIFICATION (contrats et modèles) */}
          {isDocumentTemplate && (
            <p
              className={`text-[11px] rounded-lg border p-2.5 ${
                isTemplateLocked
                  ? "bg-ui-bg border-ui-separator text-ui-textSubtle"
                  : "bg-ui-brand/5 border-ui-brand/10 text-ui-brandHover"
              }`}
            >
              {isTemplateLocked
                ? "Modèle fourni par BYCONTRACT : vous pouvez l'utiliser pour créer un contrat, mais pas le modifier."
                : (document.scope ? document.scope === "GLOBAL" : isSuperAdmin)
                  ? "Ce modèle est partagé : il est visible et utilisable par tous les utilisateurs."
                  : "Ce modèle est personnel : vous seul pouvez le voir et l'utiliser."}
            </p>
          )}

          <ContractClassification
            document={document}
            isReadOnly={isReadOnly}
            setSearchQuery={setSearchQuery}
            setIsSearching={setIsSearching}
            searchQuery={searchQuery}
            isSearching={isSearching}
            contractTypes={contractTypes}
            onContractTypeClear={() =>
              updateTemplateField("contractType", null)
            }
            onContractTypeChange={(value: EContractType) => {
              updateContractField("contractType", value);
              const nextRules = getContractFieldRules(value, contractTypes);
              const { HIDDEN } = EContractFieldMode;
              // Nouveau contrat uniquement: on retire les valeurs des champs masqués
              // par ce type (le back les ignore, et il efface celles d'un contrat
              // déjà enregistré dont le type change).
              if (isDocumentContract && !document.id) {
                if (nextRules.value.mode === HIDDEN) {
                  updateContractField("value", "");
                }
                if (nextRules.expirationDate.mode === HIDDEN) {
                  updateContractField("expirationDate", null);
                }
                if (nextRules.noticePeriodDays.mode === HIDDEN) {
                  updateContractField("noticePeriodDays", null);
                }
                if (nextRules.autoRenew.mode === HIDDEN) {
                  updateContractField("autoRenew", false);
                }
              }
              // Nouveau contrat uniquement: on propose la reconduction tacite
              // pour les types généralement reconduits (indication du back).
              const info = contractTypes.find((t) => t.code === value);
              if (
                isDocumentContract &&
                isFromServer &&
                !document.id &&
                info?.typicallyRenewable &&
                nextRules.autoRenew.mode !== HIDDEN
              ) {
                updateContractField("autoRenew", true);
              }
            }}
            onContractCompanyChange={(value: TCompanyInfos | null) =>
              updateContractField("company", value)
            }
            onParticularStakeholderChange={(
              value: IParticularStakeholder | null,
            ) => updateContractField("particularStakeholder", value)}
          />

          {}
          {/* BLOC VARIABLES (modèles uniquement) */}
          {document.isTemplate && (
            <TemplateVariablesPanel
              variables={document.variables ?? []}
              body={document.body}
              isReadOnly={isReadOnly}
              onChange={(variables) =>
                updateTemplateField("variables", variables)
              }
              onInsertVariable={onInsertVariable}
            />
          )}

          {/* BLOC 2 : FINANCIER ET CALENDRIER (Masqué si Template) */}

          {isDocumentContract && (
            <ContractModality
              document={document}
              fields={fieldRules}
              showStoredHidden={
                !!document.id && document.contractType === savedContractType
              }
              isReadOnly={isReadOnly}
              errors={termsErrors}
              onContractValueChange={(value: string) =>
                updateContractField("value", value)
              }
              onContractCurrencyChange={(value: string) =>
                updateContractField("currency", value)
              }
              onContractEffectiveDateChange={(date: string) =>
                updateContractField("effectiveDate", date)
              }
              onContractExpirationDateChange={(date: string) =>
                updateContractField("expirationDate", date)
              }
              onContractAutoRenewChange={(value: boolean) =>
                updateContractField("autoRenew", value)
              }
              onContractNoticePeriodChange={(value: number | null) =>
                updateContractField("noticePeriodDays", value)
              }
            />
          )}

          {}
          {/* BLOC 3 : SIGNATURE ÉLECTRONIQUE (contrats déjà enregistrés) */}

          {isDocumentContract && document.id && (
            <SignatureRequestPanel
              contractId={document.id}
              isSubscriptionReadOnly={isSubscriptionReadOnly}
            />
          )}

          {isDocumentContract &&
            document.id &&
            (document.nonRenewalNotifiedAt || document.terminationDate) && (
              <div className="p-3 border border-teal-200 bg-teal-50 rounded-xl space-y-1">
                {document.nonRenewalNotifiedAt && (
                  <p className="text-xs text-teal-900">
                    Non-reconduction notifiée le{" "}
                    <span className="font-bold">
                      {sanitizeDate(document.nonRenewalNotifiedAt)}
                    </span>
                  </p>
                )}
                {document.terminationDate && (
                  <p className="text-xs text-teal-900">
                    {isTerminationScheduled(
                      document.status,
                      document.terminationDate,
                    )
                      ? "Fin du contrat programmée le "
                      : "Fin du contrat annoncée le "}
                    <span className="font-bold">
                      {sanitizeDate(document.terminationDate)}
                    </span>
                  </p>
                )}
                {document.terminationReason && (
                  <p className="text-xs text-teal-900">
                    Motif : {document.terminationReason}
                  </p>
                )}
                {!isSubscriptionReadOnly &&
                  isTerminationScheduled(
                    document.status,
                    document.terminationDate,
                  ) && (
                    <button
                      type="button"
                      onClick={() => setIsCancelTerminationOpen(true)}
                      disabled={hasUnsavedChanges}
                      title={
                        hasUnsavedChanges
                          ? "Enregistrez vos modifications avant d'annuler la fin du contrat."
                          : undefined
                      }
                      className="text-xs font-semibold text-ui-brand hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Annuler la fin du contrat
                    </button>
                  )}
              </div>
            )}

          {isDocumentContract && document.id && (
            <CancelTerminationDialog
              isOpen={isCancelTerminationOpen}
              onClose={() => setIsCancelTerminationOpen(false)}
              contractId={document.id}
              contractName={document.name}
              scheduledDate={document.terminationDate ?? null}
            />
          )}

          {isDocumentContract && document.id && canPrepareLetters && (
            <AmendmentsPanel
              contractId={document.id}
              contractName={document.name}
              isSubscriptionReadOnly={isSubscriptionReadOnly}
            />
          )}

          {isDocumentContract && document.id && canPrepareLetters && (
            <LettersPanel
              contractId={document.id}
              contractName={document.name}
              isSubscriptionReadOnly={isSubscriptionReadOnly}
            />
          )}

          {isDocumentContract && document.id && (
            <ContractEndPanel
              contract={document}
              isSubscriptionReadOnly={isSubscriptionReadOnly}
              hasUnsavedChanges={hasUnsavedChanges}
            />
          )}

          {}
          {/* BLOC 4 : MÉTA-INFORMATIONS SYSTÈME */}

          {document?.author && (
            <ContractSystemInformations
              hideDates={
                document.isTemplate &&
                !canSeeTemplateDates(document, isSuperAdmin)
              }
              document={document}
              templateName={templateName}
            />
          )}
        </div>
      )}

      {}
      {/* CONTENU : VARIABLES & ASSISTANTS */}
      {activeTab === "assistants" && (
        <div className=" overflow-y-auto p-5 space-y-6 h-screen">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
                {isDocumentTemplate
                  ? "Définition des Variables"
                  : "Variables Détectées"}
              </h4>
              <span className="text-[9px] bg-ui-separator/60 text-ui-textSubtle px-1.5 rounded font-bold">
                0
              </span>
            </div>

            {isDocumentTemplate ? (
              <div className="p-4 border border-dashed border-ui-brand/20 rounded-xl bg-ui-brand/50 text-center">
                <p className="text-[11px] text-ui-brandHover font-medium">
                  Utilisez le bouton <b>{"{}"}</b> dans la barre {"d'outils"}{" "}
                  pour insérer des champs dynamiques dans votre matrice.
                </p>
              </div>
            ) : (
              <div className="text-center p-4 border border-dashed border-ui-separator rounded-xl bg-ui-bg">
                <p className="text-[10px] text-ui-textSubtle">
                  Aucune variable dynamique <code>{"{{...}}"}</code> détectée
                  dans le texte pour le moment.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
