"use client";

import { FC, useState } from "react";
import { CheckCircle2, EyeOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useUpdateDeadlineMutation } from "@/src/store/api/deadlinesApiSlice";
import {
  DISMISS_OUTCOME_CHOICES,
  DONE_OUTCOME_CHOICES,
  suggestOutcome,
} from "@/src/helpers/deadlineWorkflow";
import {
  IDeadlineResponse,
  TDeadlineOutcome,
} from "@/src/types/deadlineLetterTypes";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { TCloseMode } from "@/src/model/entities";

const MAX_NOTE_LENGTH = 500;

interface ICloseDeadlineDialog {
  isOpen: boolean;
  onClose: () => void;
  deadline: IDeadlineResponse | null;
  mode: TCloseMode;
}

// Monté seulement quand le dialogue est ouvert: le formulaire repart de zéro
const DialogBody: FC<{
  deadline: IDeadlineResponse;
  mode: TCloseMode;
  onClose: () => void;
}> = ({ deadline, mode, onClose }) => {
  const [updateDeadline, { isLoading }] = useUpdateDeadlineMutation();
  const choices =
    mode === "done" ? DONE_OUTCOME_CHOICES : DISMISS_OUTCOME_CHOICES;

  const [outcome, setOutcome] = useState<TDeadlineOutcome>(
    mode === "done" ? suggestOutcome(deadline) : choices[0].value,
  );
  const [note, setNote] = useState("");

  const handleSubmit = async () => {
    try {
      await updateDeadline({
        id: deadline.id,
        request: {
          status: mode === "done" ? "DONE" : "DISMISSED",
          outcome,
          ...(note.trim() ? { outcomeNote: note.trim() } : {}),
        },
      }).unwrap();
      operationSuccess(
        mode === "done"
          ? "Échéance marquée comme traitée."
          : "Échéance ignorée.",
      );
      onClose();
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-ui-textSubtle">
        {deadline.contractName} · {deadline.title}
      </p>

      <div className="space-y-2" role="radiogroup" aria-label="Résultat">
        {choices.map((choice) => {
          const isSelected = outcome === choice.value;
          return (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setOutcome(choice.value)}
              disabled={isLoading}
              className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? "border-ui-brand bg-ui-brand/5"
                  : "border-ui-separator bg-white hover:bg-ui-bg"
              }`}
            >
              <span className="block text-xs font-semibold text-ui-text">
                {choice.label}
              </span>
              <span className="block text-[11px] text-ui-textSubtle mt-0.5">
                {choice.hint}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="deadline-note"
          className="text-[11px] font-semibold text-ui-text"
        >
          Note (facultatif)
        </label>
        <textarea
          id="deadline-note"
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={isLoading}
          placeholder="Ex : résilié par courrier recommandé le 12/01"
          className="w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none text-ui-text/80"
        />
        <p className="text-[10px] text-ui-textSubtle text-right">
          {note.length}/{MAX_NOTE_LENGTH}
        </p>
      </div>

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
          disabled={isLoading}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6 flex items-center gap-2"
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : mode === "done" ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <EyeOff className="w-3.5 h-3.5" />
          )}
          {mode === "done" ? "Marquer comme traitée" : "Ignorer l'échéance"}
        </Button>
      </div>
    </div>
  );
};

export const CloseDeadlineDialog: FC<ICloseDeadlineDialog> = ({
  isOpen,
  onClose,
  deadline,
  mode,
}) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogContent className="sm:max-w-md bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-ui-text">
          {mode === "done" ? "Marquer comme traitée" : "Ignorer l'échéance"}
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          {mode === "done"
            ? "Indiquez comment cette échéance a été traitée. Vous pourrez la rouvrir ensuite."
            : "L'échéance quitte votre liste mais reste consultable dans « Traitées »."}
        </DialogDescription>
      </DialogHeader>

      {isOpen && deadline && (
        <DialogBody deadline={deadline} mode={mode} onClose={onClose} />
      )}
    </DialogContent>
  </Dialog>
);
