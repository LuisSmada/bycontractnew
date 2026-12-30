"use client";

import { FC, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Copy, LifeBuoy, Mail, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { SimpleSelect } from "@/components/custom/SimpleSelect";
import { useGetCurrentUserQuery } from "@/src/store/api/authApiSlice";
import { useSendSupportMessageMutation } from "@/src/store/api/supportApiSlice";
import {
  buildSupportMailto,
  MAX_SUPPORT_MESSAGE_LENGTH,
  resolveSupportError,
  SUPPORT_CATEGORIES,
  SUPPORT_EMAIL,
} from "@/src/helpers/support";
import { TSupportCategory } from "@/src/types/apiResponseType";
import { buildLoginUrl } from "@/src/helpers/redirect";
import {
  operationInfo,
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";

interface ISupportDialog {
  isOpen: boolean;
  onClose: () => void;
}

const FIELD_CLASS =
  "w-full text-xs font-medium border border-ui-border rounded-lg px-2.5 py-2 bg-ui-bg focus:bg-ui-surface focus:border-ui-brand outline-none text-ui-text";

// Monté seulement quand le dialogue est ouvert: le formulaire repart de zéro
const DialogBody: FC<{ onClose: () => void }> = ({ onClose }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user } = useGetCurrentUserQuery();
  const [sendSupportMessage, { isLoading }] = useSendSupportMessageMutation();
  const [category, setCategory] = useState<TSupportCategory>("QUESTION");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // API indisponible (5xx, réseau): on propose d'envoyer depuis la messagerie
  const [useMailFallback, setUseMailFallback] = useState(false);

  const canSend = message.trim().length > 0 && !isLoading;

  const openMailClient = () => {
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

  const handleSend = async () => {
    if (!canSend) {
      return;
    }
    if (useMailFallback) {
      openMailClient();
      return;
    }

    setErrorMessage(null);
    try {
      await sendSupportMessage({
        category,
        message: message.trim(),
        pagePath: pathname,
      }).unwrap();
      operationSuccess("Message envoyé. Nous vous répondons par e-mail.");
      onClose();
    } catch (e) {
      const { kind, message: errorText } = resolveSupportError(e);
      if (kind === "login") {
        operationWarning(errorText);
        router.replace(buildLoginUrl(pathname));
        return;
      }
      setErrorMessage(errorText);
      setUseMailFallback(kind === "unavailable");
    }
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
        <SimpleSelect
          id="support-category"
          value={category}
          onChange={(value) => setCategory(value as TSupportCategory)}
          disabled={isLoading}
          options={SUPPORT_CATEGORIES}
        />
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
          disabled={isLoading}
          onChange={(e) => {
            setMessage(e.target.value);
            setErrorMessage(null);
          }}
          placeholder="Décrivez votre question ou le problème rencontré (ce que vous avez fait, ce que vous attendiez)."
          className={FIELD_CLASS}
        />
        <p className="text-[10px] text-ui-textSubtle text-right">
          {message.length}/{MAX_SUPPORT_MESSAGE_LENGTH}
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium"
        >
          {errorMessage}
        </div>
      )}

      <p className="text-[11px] text-ui-textSubtle leading-relaxed">
        Nous vous répondons à l&apos;adresse e-mail de votre compte
        {user?.email ? ` (${user.email})` : ""}. La page où vous étiez est
        jointe ; aucun contenu de contrat ne l&apos;est.
      </p>

      {/* L'adresse n'est utile que si l'envoi depuis l'application est impossible */}
      {useMailFallback && (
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
      )}

      <div className="flex items-center justify-between pt-1">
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
          onClick={handleSend}
          disabled={!canSend}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6 gap-2"
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : useMailFallback ? (
            <>
              <Mail className="w-3.5 h-3.5" />
              Ouvrir ma messagerie
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              Envoyer
            </>
          )}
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
