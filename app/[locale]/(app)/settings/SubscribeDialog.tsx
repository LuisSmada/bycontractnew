"use client";

import { FC, useState } from "react";
import type { Stripe } from "@stripe/stripe-js";
import { Check, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  useCreateSubscriptionMutation,
  useGetFacturationInformationsQuery,
  useGetSubscriptionPlansQuery,
  useGetSubscriptionStatusQuery,
} from "@/src/store/api/subscriptionsApiSlice";
import { toCardOutcome } from "@/src/helpers/paymentMethodErrors";
import { isBillingComplete } from "@/src/helpers/subscription";
import { formatMoney, getCurrencyInfo } from "@/src/helpers/currency";
import { sanitizeDate } from "@/src/helpers/generic";
import {
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import {
  getApiErrorCode,
  getApiErrorMessage,
} from "@/src/utils/responseErrorApi";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { TCardOutcome } from "@/src/model/entities";
import {
  ESubscriptionStatus,
  ISubscriptionPlan,
} from "@/src/types/apiResponseType";
import { StripeCardForm } from "./StripeCardForm";
import { FacturationDetailsForm } from "./FacturationDetailsForm";

interface ISubscribeDialog {
  isOpen: boolean;
  onClose: () => void;
}

const INTERVAL_LABELS: Record<ISubscriptionPlan["interval"], string> = {
  month: "mois",
  year: "an",
};

const formatPlanPrice = (plan: ISubscriptionPlan): string =>
  `${formatMoney(plan.amount, plan.currency)} ${getCurrencyInfo(plan.currency).tax.short} / ${INTERVAL_LABELS[plan.interval] ?? plan.interval}`;

const BILLING_INFO_REQUIRED_CODE = "BILLING_INFO_REQUIRED";
// Le back programme le prélèvement à la fin de l'essai s'il reste plus d'une heure
const MIN_DEFERRED_TRIAL_MS = 60 * 60 * 1000;

const DialogBody: FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    data: plans,
    isLoading,
    isError,
    refetch,
  } = useGetSubscriptionPlansQuery();
  const { data: subscription, refetch: refetchStatus } =
    useGetSubscriptionStatusQuery();
  const [createSubscription] = useCreateSubscriptionMutation();
  const [selectedPriceId, setSelectedPriceId] = useState<string | null>(null);
  const {
    data: billing,
    isLoading: isLoadingBilling,
    isError: isBillingError,
    refetch: refetchBilling,
  } = useGetFacturationInformationsQuery();
  const [isEditingBilling, setIsEditingBilling] = useState(false);
  // Adresse refusée par le back au moment de l'abonnement
  const [billingError, setBillingError] = useState<string | null>(null);
  const [openedAt] = useState(() => Date.now());

  if (isLoading || isLoadingBilling) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-sm text-ui-textSubtle">
        <Spinner className="size-4 text-ui-brand" />
        Chargement des offres...
      </div>
    );
  }

  if (isError || isBillingError || !billing || !plans || plans.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-rose-700">
          Les informations d&apos;abonnement n&apos;ont pas pu être chargées.
          Réessayez dans un instant.
        </p>
        <div className="flex justify-between">
          <Button variant="ghost" onClick={onClose} className="text-xs">
            Fermer
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              refetch();
              refetchBilling();
            }}
            className="text-xs"
          >
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  const plan =
    plans.find((item) => item.priceId === selectedPriceId) ?? plans[0];
  const trialEndDate = subscription?.trialEndDate ?? "";
  const isTrialing =
    subscription?.status === ESubscriptionStatus.TRIALING &&
    new Date(trialEndDate).getTime() - openedAt > MIN_DEFERRED_TRIAL_MS;
  const trialEnd = sanitizeDate(trialEndDate);
  const needsBilling =
    isEditingBilling || billingError !== null || !isBillingComplete(billing);

  const subscribe = async (
    paymentMethodId: string,
    stripe: Stripe,
  ): Promise<TCardOutcome> => {
    try {
      const result = await createSubscription({
        priceId: plan.priceId,
        paymentMethodId,
      }).unwrap();

      // La banque demande une authentification du premier paiement (3D Secure)
      if (result.paymentClientSecret) {
        const { error } = await stripe.confirmCardPayment(
          result.paymentClientSecret,
        );
        // Le back relit Stripe: le statut est à jour sans attendre le webhook
        await refetchStatus();
        if (error) {
          // Nouvelle saisie: la personne peut changer de carte
          return {
            kind: "restart",
            message:
              error.message ??
              "Le paiement n'a pas été authentifié. Réessayez ou utilisez une autre carte.",
          };
        }
      }

      operationSuccess(
        isTrialing
          ? "Abonnement enregistré : il prendra le relais à la fin de votre essai."
          : "Votre abonnement est actif.",
      );
      return { kind: "done" };
    } catch (e) {
      const status = (e as FetchBaseQueryError | undefined)?.status;
      const message = getApiErrorMessage(e);
      if (getApiErrorCode(e) === BILLING_INFO_REQUIRED_CODE) {
        setBillingError(
          message ??
            "Renseignez votre adresse de facturation pour vous abonner.",
        );
        // Le formulaire de carte vient d'être remplacé par celui de l'adresse
        return { kind: "error", message: "" };
      }
      // Un abonnement existe déjà (actif, en fin de période ou impayé)
      if (status === 409) {
        operationWarning(message ?? "Vous avez déjà un abonnement.");
        refetchStatus();
        return { kind: "done" };
      }
      // Offre retirée entre-temps: on relit la liste
      if (status === 400 && !getApiErrorCode(e)) {
        refetch();
      }
      return toCardOutcome(e);
    }
  };

  const planSummary = (
    <div className="space-y-3">
      <div className="space-y-2" role="radiogroup" aria-label="Offre">
        {plans.map((item) => {
          const isSelected = item.priceId === plan.priceId;
          return (
            <button
              key={item.priceId}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedPriceId(item.priceId)}
              className={cn(
                "w-full flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer",
                isSelected
                  ? "border-ui-brand bg-ui-brand/5"
                  : "border-ui-separator hover:border-ui-brand/40",
              )}
            >
              <div>
                <p className="text-sm font-bold text-ui-text flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-ui-brand" />
                  {item.name}
                </p>
                {item.description && (
                  <p className="text-xs text-ui-textSubtle mt-1">
                    {item.description}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-ui-text">
                  {formatPlanPrice(item)}
                </p>
                {isSelected && (
                  <Check className="w-4 h-4 text-ui-brand ml-auto mt-1" />
                )}
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-ui-textSubtle leading-relaxed">
        {isTrialing && trialEnd
          ? `Aucun prélèvement avant la fin de votre essai, le ${trialEnd}. Ensuite ${formatPlanPrice(plan)}, sans engagement : résiliable à tout moment depuis cette page.`
          : `Premier prélèvement aujourd'hui, puis ${formatPlanPrice(plan)}, sans engagement : résiliable à tout moment depuis cette page.`}
      </p>
    </div>
  );

  if (needsBilling) {
    return (
      <div className="space-y-4">
        {planSummary}
        <div>
          <h3 className="text-sm font-bold text-ui-text">
            Adresse de facturation
          </h3>
          <p className="text-xs text-ui-textSubtle mt-1">
            Elle figurera sur vos factures. Elle est nécessaire pour vous
            abonner.
          </p>
        </div>
        {billingError && (
          <p
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium"
          >
            {billingError}
          </p>
        )}
        <div className="rounded-xl border border-ui-separator overflow-hidden">
          <FacturationDetailsForm
            key={JSON.stringify(billing)}
            initialData={billing}
            submitLabel="Continuer vers le paiement"
            onSaved={() => {
              setIsEditingBilling(false);
              setBillingError(null);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <StripeCardForm
      header={
        <div className="space-y-3">
          {planSummary}
          <p className="text-[11px] text-ui-textSubtle">
            Facturation : {billing.name}, {billing.line1}, {billing.postalCode}{" "}
            {billing.city}.{" "}
            <button
              type="button"
              onClick={() => setIsEditingBilling(true)}
              className="font-semibold text-ui-brand hover:underline cursor-pointer"
            >
              Modifier
            </button>
          </p>
        </div>
      }
      submitLabel={
        isTrialing
          ? "Confirmer l'abonnement"
          : `S'abonner — ${formatPlanPrice(plan)}`
      }
      onConfirmed={subscribe}
      onDone={onClose}
      onCancel={onClose}
    />
  );
};

// Abonnement depuis l'application, sans redirection vers une page Stripe
export const SubscribeDialog: FC<ISubscribeDialog> = ({ isOpen, onClose }) => (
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
          Choisir mon abonnement
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Choisissez votre offre puis saisissez votre carte. Tout se fait ici,
          sans quitter BYCONTRACT.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} />}
    </DialogContent>
  </Dialog>
);
