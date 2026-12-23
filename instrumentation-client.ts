import * as Sentry from "@sentry/nextjs";
import { buildSentryOptions } from "./src/lib/sentryConfig";

// Suivi des erreurs côté navigateur. Sans NEXT_PUBLIC_SENTRY_DSN, rien n'est envoyé.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init(
    buildSentryOptions({
      dsn,
      environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT,
      release: process.env.NEXT_PUBLIC_APP_VERSION,
      tracesSampleRate: process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE,
    }),
  );
}
