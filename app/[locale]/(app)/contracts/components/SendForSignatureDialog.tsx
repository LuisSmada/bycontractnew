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
import { useSendForSignatureMutation } from "@/src/store/api/contractsSlice";
import { useSendAmendmentForSignatureMutation } from "@/src/store/api/amendmentsApiSlice";
import {
  ISendSignatureRequestBody,
  ISigner,
} from "@/src/types/apiResponseType";
import {
  MAX_SIGNER_EMAIL_LENGTH,
  MAX_SIGNER_NAME_LENGTH,
  MAX_SIGNERS,
  validateSigners,
} from "@/src/helpers/signature";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ISendForSignatureDialog {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractName: string;
  // Cocontractant connu (particulier, ou contact principal de l'entreprise)
  defaultSigner?: ISigner | null;
  // Renseigné: l'envoi concerne cet avenant du contrat (même corps de requête)
  amendmentId?: string;
  // Texte propre à un avenant, affiché avant l'envoi
  warnings?: string[];
}

type TDialogBodyProps = Omit<ISendForSignatureDialog, "isOpen">;

const EMPTY_SIGNER: ISigner = { name: "", email: "" };

// Monté seulement quand le dialogue est ouvert: l'état repart de zéro à chaque ouverture.
const DialogBody: FC<TDialogBodyProps> = ({
  onClose,
  contractId,
  contractName,
  defaultSigner,
  amendmentId,
  warnings = [],
}) => {
  const [sendForSignature, { isLoading: isSendingContract }] =
    useSendForSignatureMutation();
  const [sendAmendment, { isLoading: isSendingAmendment }] =
    useSendAmendmentForSignatureMutation();
  const isLoading = isSendingContract || isSendingAmendment;
  const isAmendment = !!amendmentId;

  const [customize, setCustomize] = useState(false);
  const [signAsAuthor, setSignAsAuthor] = useState(false);
  const [signers, setSigners] = useState<ISigner[]>(
    defaultSigner ? [defaultSigner] : [EMPTY_SIGNER],
  );
  const [showErrors, setShowErrors] = useState(false);

  // Signer soi-même impose une liste explicite de signataires
  const isCustom = customize || signAsAuthor;
  const validationError = isCustom ? validateSigners(signers) : null;

  const updateSigner = (index: number, field: keyof ISigner, value: string) => {
    setSigners((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    );
  };

  const handleSubmit = async () => {
    if (validationError) {
      setShowErrors(true);
      return;
    }

    // Sans corps, le back fait signer le cocontractant du contrat
    const body: ISendSignatureRequestBody | undefined = isCustom
      ? {
          signers: signers.map((s) => ({
            name: s.name.trim(),
            email: s.email.trim(),
          })),
          signAsAuthor,
        }
      : undefined;

    try {
      if (amendmentId) {
        await sendAmendment({ id: amendmentId, body }).unwrap();
        operationSuccess("L'avenant a été envoyé en signature.");
      } else {
        await sendForSignature({ id: contractId, body }).unwrap();
        operationSuccess("La demande de signature a été envoyée.");
      }
      onClose();
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <div className="space-y-5">
      {warnings.length > 0 && (
        <div className="p-3 border border-amber-200 bg-amber-50 rounded-xl space-y-1.5">
          <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4" />À vérifier avant l&apos;envoi
          </p>
          <ul className="list-disc pl-5 text-xs text-amber-900 space-y-1">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-xs text-ui-textSubtle">
        {isAmendment
          ? `Le texte de l'avenant au contrat « ${contractName} » sera figé et envoyé pour signature électronique. `
          : `Le contenu de « ${contractName} » sera figé et envoyé pour signature électronique. `}
        Chaque signataire reçoit un lien par email, sans créer de compte.
      </p>

      <label className="flex items-start gap-3 cursor-pointer">
        <Checkbox
          checked={signAsAuthor}
          onCheckedChange={(value) => setSignAsAuthor(value)}
          disabled={isLoading}
          className="mt-0.5 w-4 h-4 cursor-pointer data-checked:bg-ui-brand"
        />
        <span>
          <span className="block text-xs font-semibold text-ui-text">
            Je signe aussi, en premier
          </span>
          <span className="block text-[10px] text-ui-textSubtle mt-0.5">
            Vous signerez avant les autres signataires.
          </span>
        </span>
      </label>

      <label className="flex items-start gap-3 cursor-pointer">
        <Checkbox
          checked={isCustom}
          onCheckedChange={(value) => setCustomize(value)}
          disabled={isLoading || signAsAuthor}
          className="mt-0.5 w-4 h-4 cursor-pointer data-checked:bg-ui-brand"
        />
        <span>
          <span className="block text-xs font-semibold text-ui-text">
            Choisir les signataires
          </span>
          <span className="block text-[10px] text-ui-textSubtle mt-0.5">
            {isCustom
              ? `1 à ${MAX_SIGNERS} signataires, avec des emails distincts.`
              : "Par défaut, le cocontractant du contrat (contact principal de l'entreprise ou particulier) reçoit le lien de signature."}
          </span>
        </span>
      </label>

      {isCustom && (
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
                  aria-label={`Nom du signataire ${index + 1}`}
                  className="text-xs"
                />
                <Input
                  type="email"
                  value={signer.email}
                  onChange={(e) => updateSigner(index, "email", e.target.value)}
                  placeholder="email@entreprise.fr"
                  maxLength={MAX_SIGNER_EMAIL_LENGTH}
                  disabled={isLoading}
                  aria-label={`Email du signataire ${index + 1}`}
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
                title="Retirer ce signataire"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}

          {signers.length < MAX_SIGNERS && (
            <Button
              type="button"
              variant="ghost"
              disabled={isLoading}
              onClick={() => setSigners((prev) => [...prev, EMPTY_SIGNER])}
              className="text-xs font-semibold text-ui-brand flex items-center gap-1.5 px-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter un signataire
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
          {isAmendment
            ? "Envoyer l'avenant en signature"
            : "Envoyer en signature"}
        </Button>
      </div>
    </div>
  );
};

export const SendForSignatureDialog: FC<ISendForSignatureDialog> = ({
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
    <DialogContent className="sm:max-w-lg bg-white rounded-2xl">
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-ui-text">
          Envoyer en signature
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Signature électronique simple.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} {...rest} />}
    </DialogContent>
  </Dialog>
);
