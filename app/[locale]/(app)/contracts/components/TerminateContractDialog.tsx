"use client";

import { FC, useState } from "react";
import { Ban, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { useTerminateContractMutation } from "@/src/store/api/contractsSlice";
import { isFutureDate, sanitizeDate } from "@/src/helpers/generic";
import {
  buildTerminateRequest,
  MAX_TERMINATION_REASON_LENGTH,
} from "@/src/helpers/termination";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ITerminateContractDialog {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractName: string;
  // Fin déjà programmée (le contrat est encore en vigueur): la valider la remplace
  scheduledDate?: string | null;
}

const FIELD_CLASS =
  "w-full rounded-lg border border-ui-separator bg-white px-3 py-2 text-xs text-ui-text focus:outline-none focus:ring-2 focus:ring-ui-brand/30";

// Monté seulement quand le dialogue est ouvert: la saisie repart de zéro.
const DialogBody: FC<Omit<ITerminateContractDialog, "isOpen">> = ({
  onClose,
  contractId,
  contractName,
  scheduledDate,
}) => {
  const [terminateContract, { isLoading }] = useTerminateContractMutation();
  const [terminationDate, setTerminationDate] = useState("");
  const [reason, setReason] = useState("");

  const isScheduled = isFutureDate(terminationDate);

  const handleConfirm = async () => {
    try {
      await terminateContract({
        id: contractId,
        request: buildTerminateRequest(terminationDate, reason),
      }).unwrap();
      operationSuccess(
        isScheduled
          ? `La fin du contrat est programmée au ${sanitizeDate(terminationDate)}.`
          : "Le contrat a été résilié et archivé.",
      );
      onClose();
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <>
      <DialogHeader>
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2">
          <Ban className="w-6 h-6" />
        </div>
        <DialogTitle className="text-lg font-bold text-ui-text">
          {scheduledDate
            ? "Reprogrammer la fin du contrat ?"
            : "Résilier ce contrat ?"}
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          « {contractName} ». Le document signé reste consultable, mais une fois
          résilié le contrat est archivé et ne peut plus être réactivé ni
          désarchivé.
        </DialogDescription>
      </DialogHeader>

      {scheduledDate && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
          <Info className="w-4 h-4 shrink-0 mt-px" />
          Une fin est déjà programmée au {sanitizeDate(scheduledDate)}. Valider
          ce formulaire la remplace.
        </p>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="termination-date"
          className="text-[11px] font-semibold text-ui-text/80"
        >
          Date de fin du contrat (facultatif)
        </label>
        <input
          id="termination-date"
          type="date"
          value={terminationDate}
          onChange={(e) => setTerminationDate(e.target.value)}
          disabled={isLoading}
          className={FIELD_CLASS}
        />
        <p className="text-[11px] text-ui-textSubtle leading-relaxed">
          {isScheduled
            ? "La fin est programmée : le contrat reste en vigueur jusqu'à cette date, puis il est résilié et archivé automatiquement le lendemain."
            : terminationDate
              ? "Date passée ou du jour : le contrat est résilié tout de suite avec cette date de fin."
              : "Sans date, le contrat est résilié tout de suite. Choisissez une date future pour programmer la fin."}
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="termination-reason"
          className="text-[11px] font-semibold text-ui-text/80"
        >
          Motif (facultatif)
        </label>
        <Textarea
          id="termination-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={MAX_TERMINATION_REASON_LENGTH}
          disabled={isLoading}
          placeholder="Ex : prestation non conforme"
          className="text-xs min-h-20"
        />
        <p className="text-[10px] text-ui-textSubtle text-right">
          {reason.length}/{MAX_TERMINATION_REASON_LENGTH}
        </p>
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button
          variant="ghost"
          onClick={onClose}
          disabled={isLoading}
          className="text-xs font-semibold"
        >
          Annuler
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={isLoading}
          className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-6"
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : isScheduled ? (
            "Programmer la fin"
          ) : (
            "Résilier le contrat"
          )}
        </Button>
      </div>
    </>
  );
};

export const TerminateContractDialog: FC<ITerminateContractDialog> = ({
  isOpen,
  onClose,
  contractId,
  contractName,
  scheduledDate,
}) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogContent className="sm:max-w-md bg-white rounded-2xl">
      {isOpen && (
        <DialogBody
          onClose={onClose}
          contractId={contractId}
          contractName={contractName}
          scheduledDate={scheduledDate}
        />
      )}
    </DialogContent>
  </Dialog>
);
