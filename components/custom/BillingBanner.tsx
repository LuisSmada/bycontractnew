"use client";

import { FC, useState } from "react";
import { AlertTriangle, Clock, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isSubscriptionReadOnly } from "@/src/store/api/subscriptionsApiSlice";
import { UpdatePaymentMethodDialog } from "@/app/[locale]/(app)/settings/UpdatePaymentMethodDialog";
import { SubscribeDialog } from "@/app/[locale]/(app)/settings/SubscribeDialog";
import { getEffectiveSubscriptionStatus } from "@/src/helpers/subscription";
import { AnimatePresence, motion } from "motion/react";
import {
  ESubscriptionStatus,
  ISubscriptionStatusResponse,
} from "@/src/types/apiResponseType";
import { calculateSubscriptionDaysLeft } from "@/src/helpers/generic";

interface IBillingBanner {
  subscriptionData: ISubscriptionStatusResponse;
}

export const BillingBanner: FC<IBillingBanner> = ({ subscriptionData }) => {
  const { trialEndDate } = subscriptionData;
  // Une résiliation dont la période payée court encore garde l'accès
  const status = getEffectiveSubscriptionStatus(subscriptionData);
  const trialDaysLeft = calculateSubscriptionDaysLeft(trialEndDate);

  const [isCardDialogOpen, setIsCardDialogOpen] = useState(false);
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false);

  const isReadOnly = isSubscriptionReadOnly(status, subscriptionData.readOnly);

  // Rien à afficher si l'abonnement est actif ou s'il reste plus de 7 jours d'essai
  if (
    !isReadOnly &&
    (status === ESubscriptionStatus.ACTIVE ||
      status === ESubscriptionStatus.CANCEL_AT_THE_END ||
      (status === ESubscriptionStatus.TRIALING && trialDaysLeft > 7))
  ) {
    return null;
  }

  // Tout se fait dans l'application: un abonné impayé change de carte, les autres
  // choisissent leur abonnement, sans redirection vers une page Stripe.
  const handleSubscribe = () => {
    if (status === ESubscriptionStatus.PAST_DUE) {
      setIsCardDialogOpen(true);
      return;
    }
    setIsSubscribeOpen(true);
  };

  // --- CONFIGURATION DE L'AFFICHAGE SELON LE STATUT ---
  let bannerConfig = {
    color: "",
    icon: <Clock className="w-5 h-5 shrink-0" />,
    message: "",
    subMessage: "",
    buttonText: "Choisir mon abonnement",
  };

  if (status === ESubscriptionStatus.PAST_DUE) {
    bannerConfig = {
      color: "bg-rose-50 border-rose-200 text-rose-800",
      icon: <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />,
      message: "Votre dernier paiement a échoué. L'édition est désactivée.",
      subMessage:
        "Vos contrats restent consultables. Mettez à jour votre moyen de paiement pour retrouver l'accès complet.",
      buttonText: "Mettre à jour mon paiement",
    };
  } else if (isReadOnly) {
    // INACTIVE, CANCELED, ou essai terminé (readOnly calculé par le back)
    bannerConfig = {
      color: "bg-rose-50 border-rose-200 text-rose-800",
      icon: <Lock className="w-5 h-5 text-rose-600 shrink-0" />,
      message: "Votre abonnement n'est plus actif. L'édition est désactivée.",
      subMessage:
        "Vos contrats restent consultables et exportables. Souscrivez pour créer et modifier à nouveau.",
      buttonText: "Choisir mon abonnement",
    };
  } else if (status === ESubscriptionStatus.TRIALING) {
    bannerConfig = {
      color: "bg-amber-50 border-amber-200 text-amber-800",
      icon: <Clock className="w-5 h-5 text-amber-600 shrink-0" />,
      message: `Votre période d'essai se termine dans ${trialDaysLeft} jour${trialDaysLeft > 1 ? "s" : ""}.`,
      subMessage:
        "Ajoutez un moyen de paiement pour ne pas perdre l'accès à la modification de vos contrats.",
      buttonText: "Choisir mon abonnement",
    };
  } else {
    return null;
  }

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="overflow-hidden"
        >
          <div
            className={cn(
              "w-full border-b px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all",
              bannerConfig.color,
            )}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5">{bannerConfig.icon}</div>
              <div>
                <p className="text-sm font-bold">{bannerConfig.message}</p>
                <p className="text-xs opacity-90 mt-0.5">
                  {bannerConfig.subMessage}
                </p>
              </div>
            </div>

            <Button
              onClick={handleSubscribe}
              className="shrink-0 bg-ui-text hover:bg-ui-text/90 text-white border-0 text-xs font-semibold px-4 h-9 shadow-sm"
            >
              {bannerConfig.buttonText}
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>

      <UpdatePaymentMethodDialog
        isOpen={isCardDialogOpen}
        onClose={() => setIsCardDialogOpen(false)}
        isPastDue
      />
      <SubscribeDialog
        isOpen={isSubscribeOpen}
        onClose={() => setIsSubscribeOpen(false)}
      />
    </>
  );
};
