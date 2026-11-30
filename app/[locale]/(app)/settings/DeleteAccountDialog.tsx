"use client";

import { FC, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { apiSlice } from "@/src/store/api/apiSlice";
import { useLogoutMutation } from "@/src/store/api/authApiSlice";
import { useDeleteUserMutation } from "@/src/store/api/usersApiSlice";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

const CONFIRMATION_WORD = "SUPPRIMER";

interface IDeleteAccountDialog {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

type TDialogBodyProps = Omit<IDeleteAccountDialog, "isOpen">;

// Monté seulement quand le dialogue est ouvert: la saisie repart de zéro.
const DialogBody: FC<TDialogBodyProps> = ({ onClose, userId }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const [deleteUser, { isLoading }] = useDeleteUserMutation();
  const [logout] = useLogoutMutation();
  const [confirmation, setConfirmation] = useState("");

  const isConfirmed = confirmation.trim() === CONFIRMATION_WORD;

  const handleDelete = async () => {
    if (!isConfirmed) {
      return;
    }

    try {
      await deleteUser(userId).unwrap();
    } catch (e) {
      // 403 (ni soi-même ni ADMIN), 404 (compte déjà supprimé), etc.
      responseErrorApi(e);
      return;
    }

    // Le compte n'existe plus: déconnexion (échec sans importance) puis retour au login
    await logout()
      .unwrap()
      .catch(() => undefined);
    dispatch(apiSlice.util.resetApiState());
    router.replace("/fr/login");
  };

  return (
    <div className="space-y-5">
      <div className="p-4 border border-rose-200 bg-rose-50 rounded-xl flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <p className="text-xs text-rose-800 leading-relaxed">
          Cette action est <strong>définitive</strong>. Vos contrats, parties,
          modèles et fichiers (dont les PDF signés) seront supprimés. Elle ne
          peut pas être annulée.
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="delete-account-confirmation"
          className="text-xs font-semibold text-ui-text/80"
        >
          Tapez <span className="font-bold">{CONFIRMATION_WORD}</span> pour
          confirmer
        </label>
        <Input
          id="delete-account-confirmation"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          disabled={isLoading}
          autoComplete="off"
          className="text-sm"
        />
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
          onClick={handleDelete}
          disabled={!isConfirmed || isLoading}
          className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-6"
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : (
            "Supprimer définitivement mon compte"
          )}
        </Button>
      </div>
    </div>
  );
};

export const DeleteAccountDialog: FC<IDeleteAccountDialog> = ({
  isOpen,
  onClose,
  userId,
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
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-ui-text">
          Supprimer mon compte
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Suppression définitive du compte et de toutes ses données.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} userId={userId} />}
    </DialogContent>
  </Dialog>
);
