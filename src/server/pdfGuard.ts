import type { JSONContent } from "@tiptap/core";

// Garde de la route d'export PDF (app/api/contracts/[id]/export-pdf).
// Cette route lance un navigateur sur du contenu envoyé par le client: elle doit
// être réservée aux utilisateurs connectés, limitée en débit et en taille, et le
// navigateur ne doit pouvoir charger que des ressources de confiance.

export const MAX_PDF_BODY_BYTES = 2 * 1024 * 1024;
export const MAX_PDF_NAME_LENGTH = 200;

// Nom de fichier sûr pour l'en-tête Content-Disposition (pas de guillemet ni de saut de ligne)
export const sanitizeFileNamePart = (value: string): string => {
  const cleaned = value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60);
  return cleaned || "document";
};

const toHostname = (entry: string): string => {
  if (!entry.includes("://")) {
    return entry;
  }
  try {
    return new URL(entry).hostname.toLowerCase();
  } catch {
    return "";
  }
};

// Accepte des noms d'hôte (« cdn.example.com »), des jokers (« *.amazonaws.com »)
// ou des URL complètes, séparés par des virgules.
export const parseHostList = (...values: (string | undefined)[]): string[] =>
  values
    .flatMap((value) => (value ?? "").split(","))
    .map((entry) => toHostname(entry.trim().toLowerCase()))
    .filter(Boolean);

export const isHostAllowed = (hostname: string, allowed: string[]): boolean =>
  allowed.some((pattern) =>
    pattern.startsWith("*.")
      ? hostname.endsWith(pattern.slice(1))
      : hostname === pattern,
  );

// Seules ces requêtes sont autorisées dans le navigateur de rendu: le HTML est
// intégré (about:blank), les images en data:, et les images distantes viennent
// d'hôtes déclarés. Tout le reste (file:, réseau interne, métadonnées du cloud,
// hôtes inconnus) est refusé, y compris après une redirection.
export const isAllowedPdfRequest = (
  rawUrl: string,
  allowedHosts: string[],
): boolean => {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }
  if (url.protocol === "data:" || url.protocol === "about:") {
    return true;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return false;
  }
  return isHostAllowed(url.hostname.toLowerCase(), allowedHosts);
};

// Refuse un appel venu d'un autre site (le cookie de session partirait avec)
export const isCrossSiteRequest = (headers: Headers): boolean => {
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite) {
    return fetchSite === "cross-site";
  }

  const origin = headers.get("origin");
  if (!origin) {
    return false;
  }
  const host = (headers.get("x-forwarded-host") ?? headers.get("host") ?? "")
    .split(",")[0]
    .trim();
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
};

// Limiteur en mémoire: valable pour une instance. Derrière plusieurs instances,
// chacune applique sa propre limite.
export const createRateLimiter = (
  max: number,
  windowMs: number,
  now: () => number = Date.now,
) => {
  const hits = new Map<string, number[]>();

  return {
    check(key: string): { allowed: boolean; retryAfterSeconds: number } {
      const current = now();
      const recent = (hits.get(key) ?? []).filter(
        (time) => current - time < windowMs,
      );

      if (recent.length >= max) {
        hits.set(key, recent);
        return {
          allowed: false,
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((recent[0] + windowMs - current) / 1000),
          ),
        };
      }

      recent.push(current);
      hits.set(key, recent);

      // Nettoyage: évite que la table grossisse avec des utilisateurs inactifs
      if (hits.size > 1000) {
        for (const [otherKey, times] of hits) {
          if (times.every((time) => current - time >= windowMs)) {
            hits.delete(otherKey);
          }
        }
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
};

// Nombre maximal de navigateurs lancés en même temps
export const createConcurrencyGate = (max: number) => {
  let active = 0;
  return {
    tryEnter(): boolean {
      if (active >= max) {
        return false;
      }
      active += 1;
      return true;
    },
    leave(): void {
      active = Math.max(0, active - 1);
    },
  };
};

export const isTiptapDocument = (value: unknown): value is JSONContent =>
  !!value &&
  typeof value === "object" &&
  (value as { type?: unknown }).type === "doc" &&
  ((value as { content?: unknown }).content === undefined ||
    Array.isArray((value as { content?: unknown }).content));

// Chrome ne tourne sans sandbox que si c'est inévitable (conteneur lancé en root)
export const shouldDisableChromeSandbox = (
  uid: number | undefined = typeof process.getuid === "function"
    ? process.getuid()
    : undefined,
  override: string | undefined = process.env.PUPPETEER_NO_SANDBOX,
): boolean => override === "true" || uid === 0;
