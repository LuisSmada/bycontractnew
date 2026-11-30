import { ISigner, TCompanyInfos } from "../types/apiResponseType";

export const MAX_SIGNERS = 5;
export const MAX_SIGNER_NAME_LENGTH = 200;
export const MAX_SIGNER_EMAIL_LENGTH = 254;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface IParticularContact {
  firstName: string;
  lastName: string;
  email: string;
}

// Cocontractant qui signe par défaut: le particulier, sinon le contact
// principal de l'entreprise. Null si l'email n'est pas connu.
export const getDefaultSigner = (
  company: Pick<TCompanyInfos, "mainContact"> | null | undefined,
  particular: IParticularContact | null | undefined,
): ISigner | null => {
  const contact = particular ?? company?.mainContact ?? null;

  if (!contact?.email) {
    return null;
  }

  return {
    name: `${contact.firstName} ${contact.lastName}`.trim(),
    email: contact.email,
  };
};

// Règles du back (POST /contracts/{id}/signature-requests): 1 à 5 signataires,
// nom et email obligatoires, emails valides et distincts.
export const validateSigners = (
  signers: ISigner[],
  maxSigners: number = MAX_SIGNERS,
): string | null => {
  if (signers.length < 1) {
    return "Ajoutez au moins un signataire.";
  }

  if (signers.length > maxSigners) {
    return `Vous pouvez ajouter ${maxSigners} signataires au maximum.`;
  }

  const seenEmails = new Set<string>();

  for (const [index, signer] of signers.entries()) {
    const position = `Signataire ${index + 1}`;
    const name = signer.name.trim();
    const email = signer.email.trim().toLowerCase();

    if (!name) {
      return `${position} : le nom est obligatoire.`;
    }
    if (name.length > MAX_SIGNER_NAME_LENGTH) {
      return `${position} : le nom ne doit pas dépasser ${MAX_SIGNER_NAME_LENGTH} caractères.`;
    }
    if (!email || email.length > MAX_SIGNER_EMAIL_LENGTH) {
      return `${position} : l'email est obligatoire (${MAX_SIGNER_EMAIL_LENGTH} caractères maximum).`;
    }
    if (!EMAIL_REGEX.test(email)) {
      return `${position} : l'email n'est pas valide.`;
    }
    if (seenEmails.has(email)) {
      return "Les emails des signataires doivent être distincts.";
    }
    seenEmails.add(email);
  }

  return null;
};
