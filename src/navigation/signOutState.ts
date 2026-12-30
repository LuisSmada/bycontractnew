// Indique qu'une déconnexion voulue est en cours. La déconnexion fait relire
// /auth/me, qui répond alors 401: sans ce repère, l'espace connecté croirait à
// une session expirée et mémoriserait la page courante comme adresse de retour.
let signingOut = false;

export const beginSignOut = (): void => {
  signingOut = true;
};

export const endSignOut = (): void => {
  signingOut = false;
};

export const isSigningOut = (): boolean => signingOut;
