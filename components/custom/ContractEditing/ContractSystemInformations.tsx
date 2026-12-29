import { sanitizeDate } from "@/src/helpers/generic";
import { EContractStatus, TContractEditorDocument } from "@/src/model/entities";
import {
  getAwaitingSignatureBadge,
  traductContractStatus,
} from "@/src/utils/documentsUtils";
import { Clock, FileBadge2, User } from "lucide-react";
import { usePathname } from "next/navigation";
import React from "react";

interface IContractSystemInformations {
  document: TContractEditorDocument | null;
  templateName?: string;
  // Modèle BYCONTRACT vu par un utilisateur: ses dates ne sont pas montrées
  hideDates?: boolean;
}

export const ContractSystemInformations = (
  props: IContractSystemInformations,
) => {
  const path = usePathname();
  const isNewDocument = path.includes("new");

  const status = props.document?.status ?? EContractStatus.DRAFT;
  // Le détail du contrat fournit le statut de la dernière demande de signature
  const isSavedAwaitingContract =
    !!props.document &&
    !props.document.isTemplate &&
    !!props.document.id &&
    status === EContractStatus.AWAITING_SIGNATURE;
  const statusLabel =
    isSavedAwaitingContract && props.document && !props.document.isTemplate
      ? getAwaitingSignatureBadge(props.document.signatureRequestStatus).label
      : traductContractStatus(status);

  return (
    <div className="space-y-3 pt-6 border-t border-ui-separator/60">
      <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
        Informations Système
      </h4>

      <div className="bg-ui-bg rounded-xl border border-ui-separator/60 p-3 space-y-3">
        <div className="flex items-center justify-between text-xs pb-2 border-b border-ui-separator/60">
          <span className="text-ui-textSubtle font-semibold">
            Statut actuel
          </span>
          <span className="font-bold text-amber-600 bg-amber-50 border border-amber-200/50 px-2 py-0.5 rounded-md">
            {statusLabel}
          </span>
        </div>

        {!isNewDocument && (
          <>
            <div className="flex items-center justify-between text-xs">
              <span className="text-ui-textSubtle flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Auteur
              </span>
              <span className="font-medium text-ui-text/90">{`${props.document?.author.firstName} ${props.document?.author.lastName}`}</span>
            </div>
            {!props.hideDates && (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ui-textSubtle flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Créé le
                  </span>
                  <span className="font-medium text-ui-text/90">
                    {sanitizeDate(props.document?.createdAt ?? "")}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ui-textSubtle flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Modifié le
                  </span>
                  <span className="font-medium text-ui-text/90">
                    {sanitizeDate(props.document?.modifiedAt ?? "")}
                  </span>
                </div>
              </>
            )}
          </>
        )}
        <div className="flex items-center justify-between text-xs">
          <span className="text-ui-textSubtle flex items-center gap-1.5">
            <FileBadge2 className="w-3.5 h-3.5" /> Modèle source
          </span>
          <span
            className="font-medium text-ui-brand bg-ui-brand/5 px-1.5 py-0.5 rounded cursor-pointer hover:bg-ui-brand/10 transition-colors truncate max-w-25"
            title="NDA Standard V2"
          >
            {props.templateName ? props.templateName : "Aucun"}
          </span>
        </div>
      </div>

      {/* Notes Internes */}
      {/* {!isReadOnly && (
              <div className="mt-4 space-y-1.5">
                <label className="text-[11px] font-semibold text-ui-textSubtle flex items-center gap-1.5">
                  <FileText className="w-3 h-3" /> Notes internes (privé)
                </label>
                <textarea
                  placeholder="Commentaire caché pour l'équipe..."
                  className="w-full text-xs border border-ui-separator rounded-lg p-2.5 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none resize-none min-h-[80px]"
                ></textarea>
              </div>
            )} */}
    </div>
  );
};
