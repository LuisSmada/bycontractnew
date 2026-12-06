"use client";

import { FC, useState } from "react";
import { AlertCircle, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useMarkLetterSentMutation } from "@/src/store/api/lettersApiSlice";
import { ESendingMethod } from "@/src/types/deadlineLetterTypes";
import { getTodayDateInputValue } from "@/src/helpers/generic";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { SENDING_METHOD_LABELS } from "./letterLabels";

interface IConfirmLetterSentDialog {
  isOpen: boolean;
  onClose: () => void;
  letterId: string;
  // Mode proposé par défaut
  defaultMethod?: ESendingMethod;
}

const FIELD_CLASS =
  "w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none text-ui-text/80";

// Monté seulement quand le dialogue est ouvert: le formulaire repart de zéro
const DialogBody: FC<Omit<IConfirmLetterSentDialog, "isOpen">> = ({
  onClose,
  letterId,
  defaultMethod = ESendingMethod.REGISTERED_LETTER,
}) => {
  const [markSent, { isLoading }] = useMarkLetterSentMutation();
  const today = getTodayDateInputValue();

  const [sentAt, setSentAt] = useState(today);
  const [sentMethod, setSentMethod] = useState<ESendingMethod>(defaultMethod);

  // Comparaison de chaînes YYYY-MM-DD: valide sans conversion de fuseau
  const isDateValid = sentAt !== "" && sentAt <= today;

  const handleSubmit = async () => {
    if (!isDateValid) {
      return;
    }
    try {
      await markSent({
        id: letterId,
        request: { sentAt, sentMethod },
      }).unwrap();
      operationSuccess("L'envoi de la lettre est confirmé.");
      onClose();
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-ui-textSubtle">
        Indiquez quand et comment la lettre a été envoyée au cocontractant.
        L&apos;échéance et le contrat seront mis à jour.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="letter-sent-at"
            className="text-[11px] font-semibold text-ui-text"
          >
            Date d&apos;envoi
          </label>
          <input
            id="letter-sent-at"
            type="date"
            value={sentAt}
            max={today}
            disabled={isLoading}
            onChange={(e) => setSentAt(e.target.value)}
            className={FIELD_CLASS}
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="letter-sent-method"
            className="text-[11px] font-semibold text-ui-text"
          >
            Mode d&apos;envoi
          </label>
          <select
            id="letter-sent-method"
            value={sentMethod}
            disabled={isLoading}
            onChange={(e) => setSentMethod(e.target.value as ESendingMethod)}
            className={FIELD_CLASS}
          >
            {Object.values(ESendingMethod).map((method) => (
              <option key={method} value={method}>
                {SENDING_METHOD_LABELS[method]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!isDateValid && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          La date d&apos;envoi ne peut pas être dans le futur.
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          disabled={isLoading}
          className="text-xs font-semibold"
        >
          Annuler
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isLoading || !isDateValid}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6 flex items-center gap-2"
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Confirmer l&apos;envoi
        </Button>
      </div>
    </div>
  );
};

export const ConfirmLetterSentDialog: FC<IConfirmLetterSentDialog> = ({
  isOpen,
  onClose,
  ...rest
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
          Confirmer l&apos;envoi de la lettre
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          À faire une fois la lettre réellement envoyée.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} {...rest} />}
    </DialogContent>
  </Dialog>
);
