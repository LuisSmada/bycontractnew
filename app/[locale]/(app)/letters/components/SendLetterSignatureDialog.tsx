"use client";

import { FC, useState } from "react";
import { AlertCircle, AlertTriangle, Plus, Send, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useSendLetterForSignatureMutation } from "@/src/store/api/lettersApiSlice";
import { ISigner } from "@/src/types/apiResponseType";
import { ILetterResponse } from "@/src/types/deadlineLetterTypes";
import {
  MAX_SIGNER_EMAIL_LENGTH,
  MAX_SIGNER_NAME_LENGTH,
  validateSigners,
} from "@/src/helpers/signature";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

// L'utilisateur signe toujours: on peut ajouter 4 cosignataires au plus
const MAX_COSIGNERS = 4;
const EMPTY_SIGNER: ISigner = { name: "", email: "" };

interface ISendLetterSignatureDialog {
  isOpen: boolean;
  onClose: () => void;
  letter: ILetterResponse;
}

const DialogBody: FC<Omit<ISendLetterSignatureDialog, "isOpen">> = ({
  onClose,
  letter,
}) => {
  const [sendLetter, { isLoading }] = useSendLetterForSignatureMutation();
  const [withCosigners, setWithCosigners] = useState(false);
  const [signers, setSigners] = useState<ISigner[]>([EMPTY_SIGNER]);
  const [showErrors, setShowErrors] = useState(false);

  const validationError = withCosigners
    ? validateSigners(signers, MAX_COSIGNERS)
    : null;

  const updateSigner = (index: number, field: keyof ISigner, value: string) =>
    setSigners((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    );

  const handleSubmit = async () => {
    if (validationError) {
      setShowErrors(true);
      return;
    }

    try {
      await sendLetter({
        id: letter.id,
        body: withCosigners
          ? {
              signers: signers.map((s) => ({
                name: s.name.trim(),
                email: s.email.trim(),
              })),
            }
          : undefined,
      }).unwrap();
      operationSuccess(
        "La lettre a été envoyée en signature. Vérifiez votre boîte email.",
      );
      onClose();
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <div className="space-y-4">
      {letter.warnings.length > 0 && (
        <div className="p-3 border border-amber-200 bg-amber-50 rounded-xl space-y-1.5">
          <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4" />À vérifier avant l&apos;envoi
          </p>
          <ul className="list-disc pl-5 text-xs text-amber-900 space-y-1">
            {letter.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-xs text-ui-textSubtle">
        Vous recevrez un email pour signer la lettre. Une fois envoyée en
        signature, elle ne peut plus être modifiée (sauf en annulant
        l&apos;envoi).
      </p>

      <label className="flex items-start gap-3 cursor-pointer">
        <Checkbox
          checked={withCosigners}
          onCheckedChange={(value) => setWithCosigners(value)}
          disabled={isLoading}
          className="mt-0.5 w-4 h-4 cursor-pointer data-checked:bg-ui-brand"
        />
        <span>
          <span className="block text-xs font-semibold text-ui-text">
            Ajouter des cosignataires
          </span>
          <span className="block text-[10px] text-ui-textSubtle mt-0.5">
            Jusqu&apos;à {MAX_COSIGNERS}, en plus de vous.
          </span>
        </span>
      </label>

      {withCosigners && (
        <div className="space-y-3">
          {signers.map((signer, index) => (
            <div key={index} className="flex items-start gap-2">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  value={signer.name}
                  onChange={(e) => updateSigner(index, "name", e.target.value)}
                  placeholder="Nom complet"
                  maxLength={MAX_SIGNER_NAME_LENGTH}
                  disabled={isLoading}
                  aria-label={`Nom du cosignataire ${index + 1}`}
                  className="text-xs"
                />
                <Input
                  type="email"
                  value={signer.email}
                  onChange={(e) => updateSigner(index, "email", e.target.value)}
                  placeholder="email@entreprise.fr"
                  maxLength={MAX_SIGNER_EMAIL_LENGTH}
                  disabled={isLoading}
                  aria-label={`Email du cosignataire ${index + 1}`}
                  className="text-xs"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                disabled={signers.length === 1 || isLoading}
                onClick={() =>
                  setSigners((prev) => prev.filter((_, i) => i !== index))
                }
                className="h-8 w-8 p-0 text-ui-textSubtle/80 hover:text-rose-600"
                title="Retirer ce cosignataire"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}

          {signers.length < MAX_COSIGNERS && (
            <Button
              type="button"
              variant="ghost"
              disabled={isLoading}
              onClick={() => setSigners((prev) => [...prev, EMPTY_SIGNER])}
              className="text-xs font-semibold text-ui-brand flex items-center gap-1.5 px-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter un cosignataire
            </Button>
          )}
        </div>
      )}

      {showErrors && validationError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          {validationError}
        </div>
      )}

      <p className="text-[11px] text-ui-textSubtle italic">
        {letter.disclaimer}
      </p>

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
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Envoyer en signature
        </Button>
      </div>
    </div>
  );
};

export const SendLetterSignatureDialog: FC<ISendLetterSignatureDialog> = ({
  isOpen,
  onClose,
  letter,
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
          Envoyer la lettre en signature
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Signature électronique simple.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} letter={letter} />}
    </DialogContent>
  </Dialog>
);
