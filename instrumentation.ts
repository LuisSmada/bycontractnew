import * as Sentry from "@sentry/nextjs";
import { buildSentryOptions } from "./src/lib/sentryConfig";

// Suivi des erreurs côté serveur (rendu, route d'export PDF). Sans DSN, rien n'est envoyé.
export function register() {
  const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;

  if (dsn && process.env.NEXT_RUNTIME === "nodejs") {
    Sentry.init(
      buildSentryOptions({
        dsn,
        environment:
          process.env.SENTRY_ENVIRONMENT ??
          process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT,
        release: process.env.NEXT_PUBLIC_APP_VERSION,
        tracesSampleRate: process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE,
      }),
    );
  }
}

export const onRequestError = Sentry.captureRequestError;
