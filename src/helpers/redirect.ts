// Adresse de retour après connexion (paramètre `next`). On n'accepte qu'un chemin
// interne de l'application: jamais de lien externe (redirection ouverte).
export const getSafeRedirectPath = (
  raw: string | null | undefined,
): string | null => {
  if (!raw || !raw.startsWith("/fr/")) {
    return null;
  }
  // "//hote" ou "/\hote" seraient interprétés comme des liens externes
  if (raw.startsWith("//") || raw.includes("\\") || /[\r\n]/.test(raw)) {
    return null;
  }
  return raw;
};

// Page de connexion qui ramènera ensuite à la page demandée
export const buildLoginUrl = (returnTo: string): string => {
  const safe = getSafeRedirectPath(returnTo);
  return safe ? `/fr/login?next=${encodeURIComponent(safe)}` : "/fr/login";
};
