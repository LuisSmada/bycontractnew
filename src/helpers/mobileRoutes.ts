// Pages de l'espace connecté utilisables sur un petit écran: les échéances,
// ouvertes depuis les e-mails de rappel. Le reste est réservé aux grands écrans.
const MOBILE_FRIENDLY_PATH = /^\/[a-z]{2}\/deadlines(\/|$)/;

export const isMobileFriendlyPath = (pathname: string): boolean =>
  MOBILE_FRIENDLY_PATH.test(pathname);
