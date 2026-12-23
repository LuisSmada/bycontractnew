import * as Sentry from "@sentry/nextjs";
import { normalizeApiPath } from "./sentryConfig";

// Point d'entrée unique du suivi d'erreurs: le reste de l'application n'importe
// pas Sentry directement, ce qui permet de le remplacer. Sans DSN configuré,
// Sentry n'est pas initialisé et ces appels ne font rien.

export const reportError = (
  error: unknown,
  context?: Record<string, string>,
): void => {
  Sentry.captureException(error, { tags: context });
};

// Réponse 5xx du backend: regroupée par méthode, statut et route (sans identifiants)
export const reportApiFailure = (
  status: number,
  method: string,
  url: string,
): void => {
  const path = normalizeApiPath(url);
  Sentry.captureMessage(`API ${status} ${method} ${path}`, {
    level: "error",
    tags: { kind: "api", status: String(status) },
    fingerprint: ["api-failure", String(status), method, path],
  });
};

// Seul l'identifiant technique est transmis, jamais l'e-mail ni le nom
export const identifyUser = (id: string | null): void => {
  Sentry.setUser(id ? { id } : null);
};
