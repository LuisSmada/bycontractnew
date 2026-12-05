"use client";

import { FC, useState } from "react";
import { AlertCircle, FilePen } from "lucide-react";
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
import { useCreateLetterMutation } from "@/src/store/api/lettersApiSlice";
import { useGuardedRouter } from "@/src/navigation/NavigationGuard";
import {
  ELetterKind,
  ESendingMethod,
  ICreateLetterRequest,
} from "@/src/types/deadlineLetterTypes";
import { getTodayDateInputValue } from "@/src/helpers/generic";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { LETTER_KIND_LABELS, SENDING_METHOD_LABELS } from "./letterLabels";

interface ICreateLetterDialog {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractName: string;
  defaultKind?: ELetterKind;
  // Échéance à laquelle répond la lettre
  deadlineId?: string;
}

const FIELD_CLASS =
  "w-full text-xs font-medium border border-ui-separator rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-white focus:border-ui-brand outline-none text-ui-text/80";

// Les champs facultatifs vides ne sont pas envoyés: le back applique ses valeurs par défaut
const compact = (request: ICreateLetterRequest): ICreateLetterRequest =>
  Object.fromEntries(
    Object.entries(request).filter(
      ([, value]) => typeof value !== "string" || value.trim() !== "",
    ),
  ) as unknown as ICreateLetterRequest;

// Monté seulement quand le dialogue est ouvert: le formulaire repart de zéro
const DialogBody: FC<Omit<ICreateLetterDialog, "isOpen">> = ({
  onClose,
  contractId,
  contractName,
  defaultKind = ELetterKind.NON_RENEWAL,
  deadlineId,
}) => {
  const router = useGuardedRouter();
  const [createLetter, { isLoading }] = useCreateLetterMutation();
  const today = getTodayDateInputValue();

  const [kind, setKind] = useState<ELetterKind>(defaultKind);
  const [letterDate, setLetterDate] = useState("");
  const [terminationDate, setTerminationDate] = useState("");
  const [sendingMethod, setSendingMethod] = useState<ESendingMethod>(
    ESendingMethod.REGISTERED_LETTER,
  );
  const [senderName, setSenderName] = useState("");
  const [senderAddress, setSenderAddress] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [place, setPlace] = useState("");
  const [reason, setReason] = useState("");

  const isTermination = kind === ELetterKind.TERMINATION;
  // Le back refuse une date de lettre passée (400)
  const isDateInvalid =
    (letterDate !== "" && letterDate < today) ||
    (isTermination && terminationDate !== "" && terminationDate < today);

  const handleSubmit = async () => {
    if (isDateInvalid) {
      return;
    }

    const request = compact({
      kind,
      letterDate,
      terminationDate: isTermination ? terminationDate : "",
      senderName,
      senderAddress,
      recipientAddress,
      place,
      sendingMethod,
      reason: isTermination ? reason : "",
      deadlineId,
    });

    try {
      const letter = await createLetter({ contractId, request }).unwrap();
      onClose();
      router.push(`/fr/letters/${letter.id}`);
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-ui-textSubtle">
        Une lettre pré-remplie sera générée à partir du contrat « {contractName}{" "}
        ». Vous pourrez la relire et la modifier avant de la signer.
      </p>

      <div className="grid grid-cols-2 gap-2">
        {Object.values(ELetterKind).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            disabled={isLoading}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              kind === value
                ? "border-ui-brand bg-ui-brand/5 text-ui-brand"
                : "border-ui-separator bg-white text-ui-textSubtle hover:bg-ui-bg"
            }`}
          >
            {LETTER_KIND_LABELS[value]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="letter-date"
            className="text-[11px] font-semibold text-ui-text/80"
          >
            Date de la lettre
          </label>
          <input
            id="letter-date"
            type="date"
            min={today}
            value={letterDate}
            onChange={(e) => setLetterDate(e.target.value)}
            disabled={isLoading}
            className={FIELD_CLASS}
          />
        </div>

        {isTermination && (
          <div className="space-y-1.5">
            <label
              htmlFor="termination-date"
              className="text-[11px] font-semibold text-ui-text/80"
            >
              Date de résiliation
            </label>
            <input
              id="termination-date"
              type="date"
              min={today}
              value={terminationDate}
              onChange={(e) => setTerminationDate(e.target.value)}
              disabled={isLoading}
              className={FIELD_CLASS}
            />
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="sending-method"
          className="text-[11px] font-semibold text-ui-text/80"
        >
          Mode d&apos;envoi prévu
        </label>
        <select
          id="sending-method"
          value={sendingMethod}
          onChange={(e) => setSendingMethod(e.target.value as ESendingMethod)}
          disabled={isLoading}
          className={FIELD_CLASS}
        >
          {Object.values(ESendingMethod).map((value) => (
            <option key={value} value={value}>
              {SENDING_METHOD_LABELS[value]}
            </option>
          ))}
        </select>
      </div>

      <details className="rounded-lg border border-ui-separator p-3">
        <summary className="text-xs font-semibold text-ui-text/80 cursor-pointer">
          Informations complémentaires (facultatif)
        </summary>
        <div className="space-y-3 mt-3">
          <Input
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="Nom de l'expéditeur"
            disabled={isLoading}
            className="text-xs"
          />
          <Input
            value={senderAddress}
            onChange={(e) => setSenderAddress(e.target.value)}
            placeholder="Adresse de l'expéditeur"
            disabled={isLoading}
            className="text-xs"
          />
          <Input
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            placeholder="Adresse du destinataire"
            disabled={isLoading}
            className="text-xs"
          />
          <Input
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="Lieu"
            disabled={isLoading}
            className="text-xs"
          />
          {isTermination && (
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Motif de la résiliation"
              disabled={isLoading}
              className="text-xs"
            />
          )}
        </div>
      </details>

      {isDateInvalid && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          Les dates ne peuvent pas être dans le passé.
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
          disabled={isLoading || isDateInvalid}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6 flex items-center gap-2"
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : (
            <FilePen className="w-3.5 h-3.5" />
          )}
          Générer la lettre
        </Button>
      </div>
    </div>
  );
};

export const CreateLetterDialog: FC<ICreateLetterDialog> = ({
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
    <DialogContent className="sm:max-w-lg bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-ui-text">
          Préparer une lettre
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Non-reconduction ou résiliation du contrat.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} {...rest} />}
    </DialogContent>
  </Dialog>
);
