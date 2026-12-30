"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  useGetFacturationInformationsQuery,
  useGetSubscriptionStatusQuery,
} from "@/src/store/api/subscriptionsApiSlice";
import { ESubscriptionStatus } from "@/src/types/apiResponseType";
import { FacturationDetailsForm } from "./FacturationDetailsForm";

export const FacturationDetailsSection = () => {
  const { data, isLoading, isError } = useGetFacturationInformationsQuery();
  const { data: subscription, isLoading: isLoadingSubscription } =
    useGetSubscriptionStatusQuery();
  const [isExpanded, setIsExpanded] = useState(false);

  // Saisie facultative ici: l'adresse n'est exigée qu'au moment de s'abonner
  const isOptional =
    subscription?.status === ESubscriptionStatus.TRIALING ||
    subscription?.status === ESubscriptionStatus.INACTIVE;
  const hasInformations = Boolean(data?.line1?.trim());

  if (isLoadingSubscription) {
    return null;
  }

  if (isOptional && !hasInformations && !isExpanded) {
    return (
      <div className="bg-white rounded-2xl border border-ui-separator shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-300">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 shrink-0 bg-ui-brand/5 rounded-full flex items-center justify-center border border-ui-brand/10">
            <Building2 className="w-5 h-5 text-ui-brand" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ui-text">
              Informations de facturation
            </h2>
            <p className="text-xs text-ui-textSubtle mt-1">
              Facultatif pour le moment. Elles vous seront demandées au moment
              de vous abonner et apparaîtront sur vos factures.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsExpanded(true)}
          className="shrink-0"
        >
          Ajouter mes informations de facturation
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-ui-separator shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* HEADER */}
      <div className="p-6 border-b border-ui-separator/60 flex items-center justify-between bg-ui-bg/50">
        <div>
          <h2 className="text-lg font-bold text-ui-text">
            Informations de facturation
          </h2>
          <p className="text-xs text-ui-textSubtle mt-1">
            {isOptional
              ? "Nécessaires pour vous abonner. Elles apparaîtront sur votre première facture PDF."
              : "Ces coordonnées apparaîtront sur vos prochaines factures PDF."}
          </p>
        </div>
        <div className="w-10 h-10 bg-ui-brand/5 rounded-full flex items-center justify-center border border-ui-brand/10">
          <Building2 className="w-5 h-5 text-ui-brand" />
        </div>
      </div>

      {isLoading ? (
        <div className="p-10 flex flex-col items-center justify-center gap-2 text-ui-textSubtle/80">
          <Spinner className="size-5 text-ui-brand" />
          <p className="text-xs">Chargement de vos coordonnées...</p>
        </div>
      ) : isError || !data ? (
        <div className="p-6">
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            Impossible de charger vos informations de facturation.
          </div>
        </div>
      ) : (
        /* La prop `key` réinitialise proprement le formulaire si `data` change après un PUT */
        <FacturationDetailsForm key={JSON.stringify(data)} initialData={data} />
      )}
    </div>
  );
};
