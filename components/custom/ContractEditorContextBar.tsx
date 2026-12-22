import React, { FC } from "react";
import { Button } from "../ui/button";
import { ArrowLeft, FileSignature, Save } from "lucide-react";
import { Input } from "../ui/input";
import { usePathname } from "next/navigation";
import { useGuardedRouter } from "@/src/navigation/NavigationGuard";
import { downloadContractPdf } from "@/app/[locale]/(app)/contracts/downloadContractPdf";
import { TContractEditorDocument } from "@/src/types/apiResponseType";

export interface ISignatureAction {
  label: string;
  disabled: boolean;
  // Explique pourquoi l'action est désactivée
  title?: string;
  onClick: () => void;
}

interface IContractEditorContextBar {
  workingDocument: TContractEditorDocument | null;
  isDocumentModified: boolean;
  updateField: <K extends keyof TContractEditorDocument>(
    field: K,
    value: TContractEditorDocument[K],
  ) => void;
  cannotSave: boolean | null;
  // Contrôle le document puis ouvre le choix du statut d'enregistrement
  onRequestSave: () => void;
  // Erreur sur le nom (obligatoire pour enregistrer)
  nameError?: string;
  isProcessing: boolean;
  // Abonnement en lecture seule ou signature en cours: plus de modification
  isLocked: boolean;
  // Null quand l'envoi en signature n'est pas possible pour ce document
  signatureAction: ISignatureAction | null;
}

export const ContractEditorContextBar: FC<IContractEditorContextBar> = ({
  workingDocument,
  isDocumentModified,
  updateField,
  onRequestSave,
  nameError,
  cannotSave,
  isProcessing,
  isLocked,
  signatureAction,
}) => {
  const router = useGuardedRouter();

  const path = usePathname();
  const isNewDocument = path.includes("new");

  return (
    <div className="h-14 bg-white border-b border-ui-separator flex items-center justify-between px-6 shrink-0 z-20 shadow-sm">
      <div className="flex items-center gap-4">
        <Button
          onClick={() => router.back()}
          className="text-ui-textSubtle/80 hover:text-ui-brand transition-colors cursor-pointer bg-transparent hover:bg-transparent"
          title="Retour aux contrats"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="h-4 w-px bg-ui-separator"></div>

        {/* Titre éditable */}
        <Input
          type="text"
          value={workingDocument?.name || ""}
          placeholder="Nouveau document sans titre"
          onChange={(e) => updateField("name", e.target.value)}
          readOnly={isLocked}
          aria-invalid={!!nameError}
          title={nameError}
          className={`text-lg font-bold font-sans text-ui-text bg-transparent border-none outline-none focus-visible:ring-ui-brand rounded px-2 w-80 transition-all hover:bg-ui-bg ${nameError ? "ring-2 ring-red-500" : ""}`}
        />
      </div>

      <div className="flex items-center gap-3">
        {!isNewDocument && (
          <Button
            className="px-3 py-1.5 text-xs font-semibold text-ui-textSubtle bg-transparent hover:bg-ui-separator/60 rounded-lg transition-colors border border-transparent hover:border-ui-separator cursor-pointer hidden sm:block"
            onClick={() =>
              downloadContractPdf(
                workingDocument?.id ?? "",
                workingDocument?.isTemplate ?? false,
              )
            }
          >
            {"Télécharger"}
          </Button>
        )}

        {signatureAction && (
          <Button
            variant="outline"
            onClick={signatureAction.onClick}
            disabled={signatureAction.disabled}
            title={signatureAction.title}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <FileSignature className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{signatureAction.label}</span>
          </Button>
        )}

        {!isLocked && (
          <Button
            className="px-4 py-1.5 bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer flex items-center gap-2"
            onClick={onRequestSave}
            disabled={
              (cannotSave || !isDocumentModified || isProcessing) ?? false
            }
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isNewDocument ? "Sauvegarder" : "Mettre à jour"}
            </span>
          </Button>
        )}
      </div>
    </div>
  );
};
