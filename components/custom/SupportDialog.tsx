"use client";

import { FC, useState } from "react";
import { usePathname } from "next/navigation";
import { Copy, LifeBuoy, Mail } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useGetCurrentUserQuery } from "@/src/store/api/authApiSlice";
import {
  buildSupportMailto,
  MAX_SUPPORT_MESSAGE_LENGTH,
  SUPPORT_CATEGORIES,
  SUPPORT_EMAIL,
  TSupportCategory,
} from "@/src/helpers/support";
import { operationInfo, operationSuccess } from "@/src/utils/operationsToasts";

interface ISupportDialog {
  isOpen: boolean;
  onClose: () => void;
}

const FIELD_CLASS =
  "w-full text-xs font-medium border border-ui-border rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-ui-surface focus:border-ui-brand outline-none text-ui-text";

// Monté seulement quand le dialogue est ouvert: le formulaire repart de zéro
const DialogBody: FC<{ onClose: () => void }> = ({ onClose }) => {
  const pathname = usePathname();
  const { data: user } = useGetCurrentUserQuery();
  const [category, setCategory] = useState<TSupportCategory>("question");
  const [message, setMessage] = useState("");

  const canSend = message.trim().length > 0;

  const handleSend = () => {
    if (!canSend) {
      return;
    }
    window.location.href = buildSupportMailto({
      category,
      message,
      userName: user ? `${user.firstName} ${user.lastName}` : "",
      userEmail: user?.email ?? "",
      pagePath: pathname,
    });
    operationInfo(
      "Votre application de messagerie s'ouvre pour envoyer le message.",
    );
    onClose();
  };

  // Sans application de messagerie installée (webmail), le lien mailto n'ouvre rien
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      operationSuccess("Adresse copiée.");
    } catch {
      operationInfo(`Écrivez-nous à ${SUPPORT_EMAIL}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="support-category"
          className="text-[11px] font-semibold text-ui-text"
        >
          Votre demande concerne
        </label>
        <select
          id="support-category"
          value={category}
          onChange={(e) => setCategory(e.target.value as TSupportCategory)}
          className={FIELD_CLASS}
        >
          {SUPPORT_CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="support-message"
          className="text-[11px] font-semibold text-ui-text"
        >
          Votre message
        </label>
        <textarea
          id="support-message"
          rows={6}
          maxLength={MAX_SUPPORT_MESSAGE_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Décrivez votre question ou le problème rencontré (ce que vous avez fait, ce que vous attendiez)."
          className={FIELD_CLASS}
        />
        <p className="text-[10px] text-ui-textSubtle text-right">
          {message.length}/{MAX_SUPPORT_MESSAGE_LENGTH}
        </p>
      </div>

      <p className="text-[11px] text-ui-textSubtle leading-relaxed">
        Le message est préparé dans votre messagerie, avec votre adresse e-mail
        et la page où vous étiez. Aucun contenu de contrat n&apos;est joint.
      </p>

      <div className="rounded-lg bg-ui-bg border border-ui-separator px-3 py-2 flex items-center justify-between gap-2">
        <p className="text-[11px] text-ui-textSubtle">
          Ou écrivez-nous directement :{" "}
          <span className="font-semibold text-ui-text">{SUPPORT_EMAIL}</span>
        </p>
        <Button
          type="button"
          variant="ghost"
          onClick={handleCopy}
          className="h-7 px-2 gap-1.5 text-[11px] font-semibold text-ui-brand shrink-0"
        >
          <Copy className="w-3.5 h-3.5" />
          Copier
        </Button>
      </div>

      <div className="flex items-center justify-between pt-1">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className="text-xs font-semibold"
        >
          Annuler
        </Button>
        <Button
          type="button"
          onClick={handleSend}
          disabled={!canSend}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6 gap-2"
        >
          <Mail className="w-3.5 h-3.5" />
          Envoyer par e-mail
        </Button>
      </div>
    </div>
  );
};

export const SupportDialog: FC<ISupportDialog> = ({ isOpen, onClose }) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogContent className="sm:max-w-md bg-ui-surface rounded-2xl">
      <DialogHeader>
        <div className="w-12 h-12 rounded-2xl bg-ui-brand/10 text-ui-brand flex items-center justify-center mb-2">
          <LifeBuoy className="w-6 h-6" />
        </div>
        <DialogTitle className="text-lg font-bold text-ui-text">
          Contacter le support
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Une question, un problème ou une idée ? Écrivez-nous, nous vous
          répondons par e-mail.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} />}
    </DialogContent>
  </Dialog>
);
