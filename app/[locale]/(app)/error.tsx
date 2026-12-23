"use client";

import { useEffect } from "react";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { reportError } from "@/src/lib/monitoring";

// Erreur de rendu dans une page de l'espace connecté: le menu et la barre du haut
// restent affichés, seule la page est remplacée.
export default function AppError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "app" });
  }, [error]);

  return (
    <div className="flex-1">
      <ErrorScreen
        title="Cette page a rencontré un problème"
        message={`Nous n'avons pas pu afficher cette page. Réessayez, ou revenez en arrière. Si le problème continue, contactez le support${error.digest ? ` en indiquant la référence ${error.digest}` : ""}.`}
        onRetry={unstable_retry}
      />
    </div>
  );
}
