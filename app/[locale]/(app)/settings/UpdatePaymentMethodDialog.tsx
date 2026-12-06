"use client";

import { FC, FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { AlertCircle, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getStripe } from "@/lib/stripe";
import {
  isSubscriptionReadOnly,
  useCreateSetupIntentMutation,
  useSetDefaultPaymentMethodMutation,
} from "@/src/store/api/subscriptionsApiSlice";
import { resolvePaymentMethodError } from "@/src/helpers/paymentMethodErrors";
import { buildLoginUrl } from "@/src/helpers/redirect";
import {
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface IUpdatePaymentMethodDialog {
  isOpen: boolean;
  onClose: () => void;
  // Abonnement impayé: le dernier paiement échoué est relancé avec la nouvelle carte
  isPastDue?: boolean;
}

interface IPaymentForm {
  isPastDue: boolean;
  initialMessage: string | null;
  onSuccess: () => void;
  onCancel: () => void;
  // Repart d'un nouveau SetupIntent (le précédent est consommé ou inutilisable)
  onRestart: (message: string) => void;
}

// Les données de carte sont saisies dans un iframe Stripe (PaymentElement):
// elles ne transitent jamais par notre front ni par notre backend (PCI SAQ A).
const PaymentForm: FC<IPaymentForm> = ({
  isPastDue,
  initialMessage,
  onSuccess,
  onCancel,
  onRestart,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [setDefaultPaymentMethod] = useSetDefaultPaymentMethodMutation();

  const [isReady, setIsReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialMessage,
  );
  // Carte déjà confirmée par Stripe dont le PUT a échoué (ex: Stripe indisponible):
  // on rappelle le PUT sans confirmer à nouveau.
  const [confirmedPaymentMethodId, setConfirmedPaymentMethodId] = useState<
    string | null
  >(null);

  const confirmCard = async (): Promise<string | null> => {
    if (confirmedPaymentMethodId) {
      return confirmedPaymentMethodId;
    }
    if (!stripe || !elements) {
      return null;
    }

    const { error, setupIntent } = await stripe.confirmSetup({
      elements,
      // Le 3D Secure s'affiche dans la fenêtre; une redirection n'a lieu que si la
      // méthode de paiement l'exige.
      redirect: "if_required",
      confirmParams: { return_url: `${window.location.origin}/fr/settings` },
    });

    // Pas de PUT quand Stripe signale une erreur: la carte n'est pas rattachée
    if (error) {
      setErrorMessage(error.message ?? "Votre carte a été refusée.");
      return null;
    }

    const paymentMethodId =
      typeof setupIntent.payment_method === "string"
        ? setupIntent.payment_method
        : setupIntent.payment_method?.id;

    if (!paymentMethodId) {
      setErrorMessage("La carte n'a pas pu être enregistrée. Réessayez.");
      return null;
    }

    setConfirmedPaymentMethodId(paymentMethodId);
    return paymentMethodId;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const paymentMethodId = await confirmCard();
    if (!paymentMethodId) {
      setIsSubmitting(false);
      return;
    }

    try {
      const subscription = await setDefaultPaymentMethod({
        paymentMethodId,
      }).unwrap();
      const isRegularized = !isSubscriptionReadOnly(
        subscription.status,
        subscription.readOnly,
      );
      operationSuccess(
        !isPastDue
          ? "Votre moyen de paiement a été mis à jour."
          : isRegularized
            ? "Carte mise à jour, votre paiement est régularisé."
            : "Carte mise à jour, le paiement sera régularisé dans quelques instants.",
      );
      onSuccess();
    } catch (e) {
      const { message, restart, requiresLogin } = resolvePaymentMethodError(e);
      if (requiresLogin) {
        operationWarning(message);
        router.replace(buildLoginUrl("/fr/settings"));
        return;
      }
      if (restart) {
        onRestart(message);
        return;
      }
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement onReady={() => setIsReady(true)} />

      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          {errorMessage}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-ui-textSubtle">
        <Lock className="w-3 h-3" />
        Saisie sécurisée par Stripe. Vos données de carte ne transitent pas par
        nos serveurs.
      </p>

      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isSubmitting}
          className="text-xs font-semibold"
        >
          Annuler
        </Button>
        <Button
          type="submit"
          disabled={!stripe || !isReady || isSubmitting}
          className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6"
        >
          {isSubmitting ? (
            <Spinner className="size-4" />
          ) : (
            "Enregistrer la carte"
          )}
        </Button>
      </div>
    </form>
  );
};

// Monté uniquement quand le dialogue est ouvert: chaque ouverture crée un nouveau
// SetupIntent, et la fermeture détruit tout l'état.
const DialogBody: FC<{
  isPastDue: boolean;
  onClose: () => void;
}> = ({ isPastDue, onClose }) => {
  const [createSetupIntent] = useCreateSetupIntentMutation();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [hasLoadError, setHasLoadError] = useState(false);
  // Un SetupIntent par formulaire: on en recrée un seulement après un échec du PUT
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const stripePromise = getStripe();

  useEffect(() => {
    let isCancelled = false;

    createSetupIntent()
      .unwrap()
      .then((response) => {
        if (!isCancelled) {
          setClientSecret(response.clientSecret);
        }
      })
      .catch((e) => {
        if (!isCancelled) {
          setHasLoadError(true);
          responseErrorApi(e);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [createSetupIntent, attempt]);

  const handleRestart = (message: string) => {
    setNotice(message);
    setClientSecret(null);
    setHasLoadError(false);
    setAttempt((value) => value + 1);
  };

  if (!stripePromise) {
    return (
      <p className="text-sm text-rose-700">
        Le paiement n&apos;est pas configuré (clé publique Stripe manquante).
      </p>
    );
  }

  if (hasLoadError) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-rose-700">
          Impossible d&apos;initialiser le formulaire de paiement. Réessayez
          dans un instant.
        </p>
        <Button variant="ghost" onClick={onClose} className="text-xs">
          Fermer
        </Button>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-sm text-ui-textSubtle">
        <Spinner className="size-4 text-ui-brand" />
        Chargement du formulaire sécurisé...
      </div>
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        locale: "fr",
        appearance: {
          theme: "stripe",
          variables: { colorPrimary: "#7440ef", borderRadius: "12px" },
        },
      }}
    >
      <PaymentForm
        isPastDue={isPastDue}
        initialMessage={notice}
        onSuccess={onClose}
        onCancel={onClose}
        onRestart={handleRestart}
      />
    </Elements>
  );
};

export const UpdatePaymentMethodDialog: FC<IUpdatePaymentMethodDialog> = ({
  isOpen,
  onClose,
  isPastDue = false,
}) => {
  return (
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
            {isPastDue ? "Régulariser mon paiement" : "Modifier ma carte"}
          </DialogTitle>
          <DialogDescription className="text-xs text-ui-textSubtle">
            {isPastDue
              ? "Votre dernier paiement a échoué. Enregistrez une carte valide : il sera relancé automatiquement."
              : "La nouvelle carte sera utilisée pour vos prochaines facturations."}
          </DialogDescription>
        </DialogHeader>

        {isOpen && <DialogBody isPastDue={isPastDue} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
};
