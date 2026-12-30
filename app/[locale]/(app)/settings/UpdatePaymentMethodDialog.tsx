"use client";

import { FC } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  isSubscriptionReadOnly,
  useSetDefaultPaymentMethodMutation,
} from "@/src/store/api/subscriptionsApiSlice";
import { toCardOutcome } from "@/src/helpers/paymentMethodErrors";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { TCardOutcome } from "@/src/model/entities";
import { StripeCardForm } from "./StripeCardForm";

interface IUpdatePaymentMethodDialog {
  isOpen: boolean;
  onClose: () => void;
  // Abonnement impayé: le dernier paiement échoué est relancé avec la nouvelle carte
  isPastDue?: boolean;
}

const DialogBody: FC<{ isPastDue: boolean; onClose: () => void }> = ({
  isPastDue,
  onClose,
}) => {
  const [setDefaultPaymentMethod] = useSetDefaultPaymentMethodMutation();

  const saveCard = async (paymentMethodId: string): Promise<TCardOutcome> => {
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
      return { kind: "done" };
    } catch (e) {
      return toCardOutcome(e);
    }
  };

  return (
    <StripeCardForm
      submitLabel="Enregistrer la carte"
      onConfirmed={saveCard}
      onDone={onClose}
      onCancel={onClose}
    />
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
