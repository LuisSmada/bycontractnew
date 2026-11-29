"use client";

import { FC } from "react";
import { Ban } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useTerminateContractMutation } from "@/src/store/api/contractsSlice";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ITerminateContractDialog {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractName: string;
}

export const TerminateContractDialog: FC<ITerminateContractDialog> = ({
  isOpen,
  onClose,
  contractId,
  contractName,
}) => {
  const [terminateContract, { isLoading }] = useTerminateContractMutation();

  const handleConfirm = async () => {
    try {
      await terminateContract(contractId).unwrap();
      operationSuccess("Le contrat a été résilié.");
      onClose();
    } catch (e) {
      responseErrorApi(e);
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
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2">
            <Ban className="w-6 h-6" />
          </div>
          <DialogTitle className="text-lg font-bold text-ui-text">
            Résilier ce contrat ?
          </DialogTitle>
          <DialogDescription className="text-xs text-ui-textSubtle">
            « {contractName} » passera au statut Résilié. Cette action est
            irréversible : le document signé reste consultable, mais le contrat
            ne pourra plus être réactivé.
          </DialogDescription>
        </DialogHeader>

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
            {isLoading ? <Spinner className="size-4" /> : "Résilier le contrat"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
