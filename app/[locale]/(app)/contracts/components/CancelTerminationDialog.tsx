"use client";

import { FC } from "react";
import { Undo2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCancelContractTerminationMutation } from "@/src/store/api/contractsSlice";
import { sanitizeDate } from "@/src/helpers/generic";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ICancelTerminationDialog {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractName: string;
  scheduledDate: string | null;
}

export const CancelTerminationDialog: FC<ICancelTerminationDialog> = ({
  isOpen,
  onClose,
  contractId,
  contractName,
  scheduledDate,
}) => {
  const [cancelTermination, { isLoading }] =
    useCancelContractTerminationMutation();

  const handleConfirm = async () => {
    try {
      await cancelTermination(contractId).unwrap();
      operationSuccess("La fin du contrat est annulée.");
    } catch (e) {
      // 409: fin annoncée par une lettre envoyée, ou plus de fin à annuler
      // (le contrat est relu pour masquer le bouton)
      responseErrorApi(e);
    } finally {
      onClose();
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isLoading) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md bg-white rounded-2xl">
        <DialogHeader>
          <div className="w-12 h-12 rounded-2xl bg-ui-brand/10 text-ui-brand flex items-center justify-center mb-2">
            <Undo2 className="w-6 h-6" />
          </div>
          <DialogTitle className="text-lg font-bold text-ui-text">
            Annuler la fin du contrat ?
          </DialogTitle>
          <DialogDescription className="text-xs text-ui-textSubtle">
            « {contractName} » ne sera plus résilié
            {scheduledDate ? ` le ${sanitizeDate(scheduledDate)}` : ""}. Il
            reste en vigueur et ses échéances de préavis et de reconduction
            reviennent à leurs dates normales. L&apos;annulation est possible
            jusqu&apos;au jour de la date de fin inclus.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between pt-2">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
            className="text-xs font-semibold"
          >
            Conserver la fin
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6"
          >
            {isLoading ? (
              <Spinner className="size-4" />
            ) : (
              "Annuler la fin du contrat"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
