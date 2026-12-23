import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

// Un rapport d'erreur ne doit jamais contenir de contenu de contrat, de cookie,
// de jeton ni d'e-mail: on ne garde que l'identifiant technique de l'utilisateur.

const stripQuery = (url: string): string => {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return url.split("?")[0].split("#")[0];
  }
};

// Les identifiants (UUID, numéros) sont remplacés pour regrouper les erreurs
// d'une même route: /contracts/3f2a... devient /contracts/:id
export const normalizeApiPath = (path: string): string =>
  stripQuery(path)
    .replace(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
      ":id",
    )
    .replace(/\/\d+(?=\/|$)/g, "/:id");

export const scrubEvent = <T extends ErrorEvent>(event: T): T => {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.data;
    delete event.request.headers;
    delete event.request.query_string;
    if (event.request.url) {
      event.request.url = stripQuery(event.request.url);
    }
  }
  event.user = event.user?.id ? { id: event.user.id } : undefined;
  return event;
};

// Les messages de la console peuvent contenir des données saisies: ils sont écartés
export const scrubBreadcrumb = (breadcrumb: Breadcrumb): Breadcrumb | null => {
  if (breadcrumb.category === "console") {
    return null;
  }
  if (breadcrumb.data) {
    const data = { ...breadcrumb.data };
    for (const key of ["url", "from", "to"]) {
      if (typeof data[key] === "string") {
        data[key] = stripQuery(data[key]);
      }
    }
    return { ...breadcrumb, data };
  }
  return breadcrumb;
};

// Bruit sans intérêt pour le suivi
export const IGNORED_ERRORS = [
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  "Non-Error promise rejection captured",
  /^Load failed$/,
  /^Failed to fetch$/,
  /^NetworkError/,
  "AbortError",
];

const toSampleRate = (value: string | undefined): number => {
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : 0;
};

interface ISentryEnv {
  dsn: string;
  environment?: string;
  release?: string;
  tracesSampleRate?: string;
}

export const buildSentryOptions = ({
  dsn,
  environment,
  release,
  tracesSampleRate,
}: ISentryEnv) => ({
  dsn,
  environment: environment || "production",
  release: release || undefined,
  sendDefaultPii: false,
  // Pas de suivi de performance tant qu'il n'est pas demandé (taux entre 0 et 1)
  tracesSampleRate: toSampleRate(tracesSampleRate),
  ignoreErrors: IGNORED_ERRORS,
  maxBreadcrumbs: 30,
  beforeSend: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
});
