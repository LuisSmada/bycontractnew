"use client";

import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";
import { FC, useState } from "react";
import { UpdatePaymentMethodDialog } from "./UpdatePaymentMethodDialog";

interface ISubscriptionEnd {
  // Impayé: l'abonnement existe encore, il faut changer de carte (pas se réabonner)
  isPastDue: boolean;
  // Premier paiement pas encore authentifié (3D Secure): on peut réessayer
  isIncomplete: boolean;
  handleSubscribe: VoidFunction;
}

export const SubscriptionEnd: FC<ISubscriptionEnd> = ({
  isPastDue,
  isIncomplete,
  handleSubscribe,
}) => {
  const [isCardDialogOpen, setIsCardDialogOpen] = useState(false);

  return (
    <>
      <div className="p-6 bg-white space-y-6">
        <div className="p-4 border border-rose-200 bg-rose-50 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-900">
              {isPastDue
                ? "Paiement en échec"
                : isIncomplete
                  ? "Paiement à confirmer"
                  : "Accès restreint"}
            </p>
            <p className="text-xs text-rose-700 mt-1">
              {isPastDue
                ? "Votre dernier paiement a échoué. Vous pouvez consulter vos contrats existants, mais la création et l'édition sont bloquées jusqu'à la régularisation."
                : isIncomplete
                  ? "Le premier paiement n'a pas été confirmé par votre banque. Choisissez à nouveau votre abonnement pour le finaliser."
                  : "Vous n'avez plus d'abonnement en cours. Vous pouvez consulter vos contrats existants, mais la création et l'édition sont bloquées jusqu'à votre nouvel abonnement."}
            </p>
          </div>
        </div>
      </div>
      <div className="p-4 border-t border-ui-separator/60 bg-ui-bg flex justify-end">
        {isPastDue ? (
          <Button
            onClick={() => setIsCardDialogOpen(true)}
            className="bg-ui-text hover:bg-ui-text/90 text-white"
          >
            Mettre à jour ma carte
          </Button>
        ) : (
          <Button
            onClick={handleSubscribe}
            className="bg-ui-text hover:bg-ui-text/90 text-white"
          >
            Choisir mon abonnement
          </Button>
        )}
      </div>

      <UpdatePaymentMethodDialog
        isOpen={isCardDialogOpen}
        onClose={() => setIsCardDialogOpen(false)}
        isPastDue={isPastDue}
      />
    </>
  );
};
