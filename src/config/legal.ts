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
    legalForm: "micro-entreprise",
    // Une micro-entreprise n'a pas de capital social: la mention est omise
    shareCapital: null as string | null,
    address: todo("adresse du siège social"),
    registration: todo("numéro SIREN et ville du RCS"),
    vatNumber: todo(
      "numéro de TVA intracommunautaire, ou mention de franchise en base de TVA",
    ),
    publicationDirector: "Adams AYO",
  },

  host: {
    name: "Railway",
    address: todo("adresse de l'hébergeur Railway et région utilisée"),
  },

  // Conditions commerciales
  offer: {
    trialDuration: "30 jours",
    monthlyPrice: "19,90 € hors taxes par mois",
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
    technicalLogs: "12 mois",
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
      location: "Service cloud de DocuSeal",
    },
    {
      name: "Amazon Web Services (Amazon S3)",
      purpose: "Stockage des documents signés et des images des documents",
      location: "Suède (région AWS eu-north-1, Union européenne)",
    },
    {
      name: "Sentry (Functional Software, Inc.)",
      purpose:
        "Suivi des erreurs techniques, sans contenu de contrat ni adresse e-mail",
      location: "Union européenne",
    },
    {
      name: todo("prestataire d'envoi des e-mails"),
      purpose:
        "Envoi des e-mails de service : rappels d'échéance, signatures, support",
      location: todo("localisation du prestataire"),
    },
    {
      name: "Railway",
      purpose: "Hébergement de l'application et de la base de données",
      location: todo("région Railway utilisée"),
    },
  ],
};
