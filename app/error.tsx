"use client";

import { useEffect } from "react";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { reportError } from "@/src/lib/monitoring";

// Erreur de rendu hors de l'espace connecté (connexion, inscription, pages publiques)
export default function RootError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "root" });
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <ErrorScreen
        title="Une erreur est survenue"
        message="Nous n'avons pas pu afficher cette page. Réessayez dans un instant."
        onRetry={unstable_retry}
      />
    </div>
  );
}
