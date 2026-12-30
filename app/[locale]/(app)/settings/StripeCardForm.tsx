"use client";

import { FC, FormEvent, ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import type { Stripe } from "@stripe/stripe-js";
import { AlertCircle, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getStripe } from "@/lib/stripe";
import { useCreateSetupIntentMutation } from "@/src/store/api/subscriptionsApiSlice";
import { buildLoginUrl } from "@/src/helpers/redirect";
import { operationWarning } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { TCardOutcome } from "@/src/model/entities";

interface IStripeCardForm {
  submitLabel: string;
  // Utilise la carte que Stripe vient de confirmer (enregistrement, abonnement...)
  onConfirmed: (
    paymentMethodId: string,
    stripe: Stripe,
  ) => Promise<TCardOutcome>;
  onDone: () => void;
  onCancel: () => void;
}

interface IPaymentForm extends IStripeCardForm {
  initialMessage: string | null;
  onRestart: (message: string) => void;
}

// Les données de carte sont saisies dans un iframe Stripe (PaymentElement):
// elles ne transitent jamais par notre front ni par notre backend (PCI SAQ A).
const PaymentForm: FC<IPaymentForm> = ({
  submitLabel,
  initialMessage,
  onConfirmed,
  onDone,
  onCancel,
  onRestart,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();

  const [isReady, setIsReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialMessage,
  );
  // Carte déjà confirmée par Stripe dont l'appel au back a échoué (ex: Stripe
  // indisponible): on rappelle le back sans confirmer à nouveau.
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

    // Pas d'appel au back quand Stripe signale une erreur: la carte n'est pas rattachée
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

    const outcome = await onConfirmed(paymentMethodId, stripe);
    setIsSubmitting(false);

    switch (outcome.kind) {
      case "done":
        onDone();
        return;
      case "login":
        operationWarning(outcome.message);
        router.replace(buildLoginUrl("/fr/settings"));
        return;
      case "restart":
        onRestart(outcome.message);
        return;
      case "error":
        setErrorMessage(outcome.message);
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
          {isSubmitting ? <Spinner className="size-4" /> : submitLabel}
        </Button>
      </div>
    </form>
  );
};

// À monter seulement quand le formulaire est visible: chaque montage crée un
// nouveau SetupIntent, et le démontage détruit tout l'état.
export const StripeCardForm: FC<IStripeCardForm & { header?: ReactNode }> = ({
  header,
  ...formProps
}) => {
  const [createSetupIntent] = useCreateSetupIntentMutation();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [hasLoadError, setHasLoadError] = useState(false);
  // Un SetupIntent par formulaire: on en recrée un seulement après un échec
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
      <div className="space-y-4">
        {header}
        <p className="text-sm text-rose-700">
          Le paiement n&apos;est pas configuré (clé publique Stripe manquante).
        </p>
      </div>
    );
  }

  if (hasLoadError) {
    return (
      <div className="space-y-4">
        {header}
        <p className="text-sm text-rose-700">
          Impossible d&apos;initialiser le formulaire de paiement. Réessayez
          dans un instant.
        </p>
        <Button
          variant="ghost"
          onClick={formProps.onCancel}
          className="text-xs"
        >
          Fermer
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {header}
      {!clientSecret ? (
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-ui-textSubtle">
          <Spinner className="size-4 text-ui-brand" />
          Chargement du formulaire sécurisé...
        </div>
      ) : (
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
            {...formProps}
            initialMessage={notice}
            onRestart={handleRestart}
          />
        </Elements>
      )}
    </div>
  );
};
