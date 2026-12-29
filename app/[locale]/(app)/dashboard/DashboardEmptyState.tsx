"use client";

import { FileText, Compass, LayoutTemplate } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useGuidedTour } from "@/components/custom/GuidedTour";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";

const STEPS = [
  "Créez un contrat, à partir d'un document vierge ou d'un modèle.",
  "Faites-le signer, ou marquez-le comme signé en joignant le PDF.",
  "Renseignez l'échéance et le préavis : les rappels partent tout seuls.",
];

// Premier écran d'un compte sans contrat: à la place de chiffres à zéro
export const DashboardEmptyState = () => {
  const router = useRouter();
  const { isReadOnly } = useSubscriptionAccess();
  const { start: startTour } = useGuidedTour();

  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-ui-separator/60 bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ui-brand/10 bg-ui-brand/5">
        <FileText className="h-6 w-6 text-ui-brand" />
      </div>

      <div className="space-y-2">
        <h2 className="font-display text-xl font-bold text-ui-text">
          Créez votre premier contrat
        </h2>
        <p className="text-sm leading-relaxed text-ui-textSubtle">
          BYCONTRACT suit vos échéances et vous alerte avant chaque reconduction
          ou fin de préavis. Pour cela, il lui faut un premier contrat.
        </p>
      </div>

      <ol className="mx-auto max-w-md space-y-3 text-left">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-start gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ui-brand/10 text-xs font-bold text-ui-brand">
              {index + 1}
            </span>
            <span className="text-ui-text/80">{step}</span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button
          type="button"
          disabled={isReadOnly}
          title={
            isReadOnly
              ? "Votre abonnement n'est plus actif : création désactivée."
              : undefined
          }
          onClick={() => router.push("/fr/contracts/new/contract")}
          className="cursor-pointer gap-2 bg-ui-brand px-5 text-xs font-bold text-white hover:bg-ui-brandHover"
        >
          <FileText className="h-4 w-4" />
          Créer un contrat
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/fr/templates")}
          className="cursor-pointer gap-2 text-xs font-bold"
        >
          <LayoutTemplate className="h-4 w-4" />
          Voir les modèles
        </Button>
      </div>

      <button
        type="button"
        onClick={startTour}
        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ui-textSubtle hover:text-ui-brand"
      >
        <Compass className="h-3.5 w-3.5" />
        Revoir la visite guidée
      </button>
    </div>
  );
};
