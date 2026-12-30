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
  useGetSubscriptionPlansQuery,
  useGetSubscriptionStatusQuery,
} from "@/src/store/api/subscriptionsApiSlice";
import { toCardOutcome } from "@/src/helpers/paymentMethodErrors";
import { formatMoney, getCurrencyInfo } from "@/src/helpers/currency";
import { sanitizeDate } from "@/src/helpers/generic";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { TCardOutcome } from "@/src/model/entities";
import {
  ESubscriptionStatus,
  ISubscriptionPlan,
} from "@/src/types/apiResponseType";
import { StripeCardForm } from "./StripeCardForm";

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

  if (isLoading) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-sm text-ui-textSubtle">
        <Spinner className="size-4 text-ui-brand" />
        Chargement des offres...
      </div>
    );
  }

  if (isError || !plans || plans.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-rose-700">
          Les offres n&apos;ont pas pu être chargées. Réessayez dans un instant.
        </p>
        <div className="flex justify-between">
          <Button variant="ghost" onClick={onClose} className="text-xs">
            Fermer
          </Button>
          <Button
            variant="outline"
            onClick={() => refetch()}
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
  const isTrialing = subscription?.status === ESubscriptionStatus.TRIALING;
  const trialEnd = sanitizeDate(subscription?.trialEndDate ?? "");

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
        refetchStatus();
        if (error) {
          return {
            kind: "error",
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

  return (
    <StripeCardForm
      header={planSummary}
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
