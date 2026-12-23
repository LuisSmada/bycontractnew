"use client";

import { FC, useState } from "react";
import { Ban, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TerminateContractDialog } from "@/app/[locale]/(app)/contracts/components/TerminateContractDialog";
import {
  canBeTerminated,
  getTerminationNote,
  isTerminationScheduled,
} from "@/src/utils/documentsUtils";
import { TContractEditorContract } from "@/src/types/apiResponseType";

interface IContractEndPanel {
  contract: TContractEditorContract;
  isSubscriptionReadOnly: boolean;
  // Des modifications non enregistrées seraient perdues au rechargement du contrat
  hasUnsavedChanges: boolean;
}

// Fin du contrat: résiliation pour un contrat signé ou actif, explication sinon
export const ContractEndPanel: FC<IContractEndPanel> = ({
  contract,
  isSubscriptionReadOnly,
  hasUnsavedChanges,
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  if (!contract.id) {
    return null;
  }

  const canTerminate = canBeTerminated(contract.status, contract.archived);
  const note = getTerminationNote(contract.status, contract.archived);
  if (!canTerminate && !note) {
    return null;
  }

  const scheduledDate = isTerminationScheduled(
    contract.status,
    contract.terminationDate,
  )
    ? (contract.terminationDate ?? null)
    : null;

  return (
    <div className="space-y-3">
      <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest border-t border-ui-separator/60 pt-6">
        Fin du contrat
      </h4>

      {note && (
        <p className="flex items-start gap-2 text-[11px] text-ui-textSubtle leading-relaxed bg-ui-bg border border-ui-separator rounded-xl p-3">
          <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
          {note}
        </p>
      )}

      {canTerminate && (
        <>
          <p className="text-[11px] text-ui-textSubtle leading-relaxed">
            Mettez fin au contrat tout de suite, ou programmez sa fin à une date
            future. Une fois résilié, il est archivé et ne peut plus être
            modifié, réactivé ni désarchivé.
          </p>
          {isSubscriptionReadOnly ? (
            <p className="text-[11px] text-ui-textSubtle">
              Modification indisponible : abonnement inactif.
            </p>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(true)}
                disabled={hasUnsavedChanges}
                className="w-full text-xs font-semibold text-rose-700 border-rose-200 hover:bg-rose-50 gap-2"
              >
                <Ban className="w-3.5 h-3.5" />
                {scheduledDate
                  ? "Reprogrammer la fin du contrat"
                  : "Résilier le contrat"}
              </Button>
              {hasUnsavedChanges && (
                <p className="text-[10px] text-ui-textSubtle">
                  Enregistrez vos modifications avant de résilier le contrat.
                </p>
              )}
            </>
          )}
        </>
      )}

      <TerminateContractDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        contractId={contract.id}
        contractName={contract.name}
        scheduledDate={scheduledDate}
      />
    </div>
  );
};
