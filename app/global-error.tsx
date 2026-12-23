"use client";

import { useEffect } from "react";
import { reportError } from "@/src/lib/monitoring";
import "./globals.css";

// Dernier filet de sécurité: erreur dans le layout racine lui-même. Ce fichier
// remplace tout le document, il définit donc ses propres <html> et <body>.
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "global" });
  }, [error]);

  return (
    <html lang="fr">
      <body>
        <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center bg-ui-bg">
          <h1 className="text-2xl font-bold text-ui-text">
            Une erreur est survenue
          </h1>
          <p className="text-sm text-ui-textSubtle max-w-md leading-relaxed">
            L&apos;application n&apos;a pas pu se charger. Réessayez dans un
            instant. Si le problème continue, écrivez-nous à
            contact@inbycontract.com
            {error.digest ? ` en indiquant la référence ${error.digest}` : ""}.
          </p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            className="px-5 py-2.5 bg-ui-brand hover:bg-ui-brandHover text-white rounded-xl text-sm font-bold cursor-pointer"
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
