// Informations légales de l'éditeur, utilisées par les CGU, la politique de
// confidentialité et les mentions légales. Tout ce qui est entre crochets
// « [À compléter : ...] » est à remplacer par les vraies informations: ces
// champs apparaissent surlignés sur les pages tant qu'ils ne sont pas remplis.
//
// Quand tout est rempli et relu par un juriste, passer `isDraft` à false pour
// retirer l'avertissement « document en cours de rédaction ».

export const todo = (label: string): string => `[À compléter : ${label}]`;

export const LEGAL = {
  isDraft: true,
  productName: "BYCONTRACT",
  // Date de la dernière modification des textes
  lastUpdated: "23 décembre 2026",
  contactEmail: "contact@inbycontract.com",

  company: {
    name: todo("raison sociale"),
    legalForm: todo("forme juridique, ex. SAS"),
    shareCapital: todo("capital social"),
    address: todo("adresse du siège social"),
    registration: todo("numéro SIREN et ville du RCS"),
    vatNumber: todo("numéro de TVA intracommunautaire"),
    publicationDirector: todo("nom du directeur de la publication"),
  },

  host: {
    name: todo("nom de l'hébergeur de l'application"),
    address: todo("adresse de l'hébergeur"),
  },

  // Conditions commerciales
  offer: {
    trialDuration: todo("durée de l'essai gratuit, ou « aucun »"),
    monthlyPrice: todo("prix mensuel hors taxes"),
    refundPolicy: todo("règle de remboursement et droit de rétractation"),
    liabilityCap: todo("plafond de responsabilité, à valider par un juriste"),
    competentCourt: todo("tribunal compétent"),
    consumerMediator: todo(
      "médiateur de la consommation, obligatoire si des particuliers peuvent s'abonner",
    ),
  },

  // Durées de conservation
  retention: {
    supportMessages: "12 mois",
    technicalLogs: todo("durée de conservation des journaux techniques"),
    invoices: "10 ans (obligation comptable)",
  },

  // Prestataires qui traitent des données pour le compte de l'éditeur
  processors: [
    {
      name: "Stripe Payments Europe, Limited",
      purpose: "Paiement de l'abonnement et facturation",
      location:
        "Irlande (Union européenne), avec des transferts possibles vers les États-Unis encadrés par des garanties",
    },
    {
      name: "DocuSeal",
      purpose: "Signature électronique des contrats, lettres et avenants",
      location: todo("lieu d'hébergement de DocuSeal"),
    },
    {
      name: "Amazon Web Services (Amazon S3)",
      purpose: "Stockage des documents signés et des images des documents",
      location: todo("région AWS utilisée, ex. eu-west-3 (Paris)"),
    },
    {
      name: "Sentry (Functional Software, Inc.)",
      purpose:
        "Suivi des erreurs techniques, sans contenu de contrat ni adresse e-mail",
      location: todo("région Sentry utilisée, idéalement l'Union européenne"),
    },
    {
      name: todo("prestataire d'envoi des e-mails"),
      purpose:
        "Envoi des e-mails de service : rappels d'échéance, signatures, support",
      location: todo("localisation du prestataire"),
    },
    {
      name: todo("hébergeur de l'application et de la base de données"),
      purpose: "Hébergement de l'application et des données",
      location: todo("localisation de l'hébergeur"),
    },
  ],
};
