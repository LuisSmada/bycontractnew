import { LegalLayout } from "@/components/custom/LegalLayout";
import { LEGAL } from "@/src/config/legal";

export const metadata = {
  title: "Politique de confidentialité - BYCONTRACT",
};

const { company, retention, processors } = LEGAL;

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Politique de confidentialité"
      sections={[
        {
          title: "1. Qui est responsable de vos données",
          blocks: [
            `Le responsable du traitement est ${company.name}, ${company.address} (« nous »). Pour toute question ou demande relative à vos données : ${LEGAL.contactEmail}.`,
            `Pour les données de tiers que vous saisissez dans vos contrats (cocontractants, signataires), vous êtes responsable du traitement et nous agissons comme sous-traitant, pour votre compte et selon vos instructions.`,
          ],
        },
        {
          title: "2. Les données que nous traitons",
          blocks: [
            [
              "Votre compte : nom, prénom, adresse e-mail, mot de passe (conservé sous forme chiffrée, jamais en clair) et préférences, dont celles des rappels par e-mail.",
              "Vos documents : contrats, modèles, lettres, avenants, échéances et leur historique, ainsi que les fichiers et images que vous importez.",
              "Vos tiers : les entreprises et personnes que vous associez à vos contrats (nom, adresse, e-mail, téléphone, contact principal).",
              "La signature électronique : nom et adresse e-mail des signataires, date et heure de signature, et journal d'audit fourni par notre prestataire de signature.",
              "L'abonnement : formule, statut et factures. Les numéros de carte bancaire sont saisis chez Stripe et ne passent jamais par nos serveurs ; nous ne conservons que la marque et les quatre derniers chiffres.",
              "Vos messages au support : catégorie, contenu du message et page d'où il a été envoyé.",
              "Des données techniques : journaux de sécurité et rapports d'erreurs. Les rapports d'erreurs ne contiennent ni contenu de contrat, ni adresse e-mail, ni cookie.",
            ],
          ],
        },
        {
          title: "3. Pourquoi nous les utilisons",
          blocks: [
            [
              "Fournir le service que vous avez demandé : créer, suivre et signer vos contrats, vous alerter avant les échéances (exécution du contrat).",
              "Gérer votre abonnement, la facturation et les obligations comptables (exécution du contrat et obligation légale).",
              "Assurer la sécurité du service, prévenir les abus et corriger les erreurs (intérêt légitime).",
              "Répondre à vos demandes de support (exécution du contrat et intérêt légitime).",
            ],
            "Nous ne vendons pas vos données et ne les utilisons pas à des fins publicitaires.",
          ],
        },
        {
          title: "4. Qui y a accès",
          blocks: [
            "Seules les personnes habilitées de notre équipe y ont accès, dans la limite de ce qui est nécessaire. Nous faisons appel aux prestataires suivants, liés à nous par un contrat de sous-traitance :",
            processors.map(
              (processor) =>
                `${processor.name} : ${processor.purpose}. Localisation : ${processor.location}.`,
            ),
            "Les signataires que vous invitez reçoivent par e-mail les documents à signer.",
          ],
        },
        {
          title: "5. Transferts hors de l'Union européenne",
          blocks: [
            "Certains prestataires peuvent traiter des données en dehors de l'Union européenne. Dans ce cas, le transfert est encadré par une décision d'adéquation de la Commission européenne ou par des clauses contractuelles types.",
          ],
        },
        {
          title: "6. Combien de temps nous les conservons",
          blocks: [
            [
              "Votre compte et vos documents : tant que votre compte est actif. À la suppression du compte depuis les paramètres, vos contrats, parties, modèles et fichiers (dont les PDF signés) sont supprimés définitivement.",
              `Les factures : ${retention.invoices}.`,
              `Les messages au support : ${retention.supportMessages}.`,
              `Les journaux techniques : ${retention.technicalLogs}.`,
            ],
          ],
        },
        {
          title: "7. Vos droits",
          blocks: [
            "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité de vos données.",
            [
              "Dans l'application, rubrique Paramètres : « Télécharger mes données » vous donne une copie de vos données au format JSON, et « Supprimer mon compte » efface votre compte et vos données.",
              `Pour toute autre demande : ${LEGAL.contactEmail}. Nous répondons dans un délai d'un mois.`,
              "Vous pouvez adresser une réclamation à la CNIL (cnil.fr) si vous estimez que vos droits ne sont pas respectés.",
            ],
          ],
        },
        {
          title: "8. Cookies et stockage local",
          blocks: [
            "L'application utilise uniquement ce qui est nécessaire à son fonctionnement : un cookie de session, inaccessible au code de la page, qui vous maintient connecté, et un stockage local qui mémorise l'acceptation des conditions d'utilisation. Elle n'utilise ni cookie publicitaire ni outil de suivi publicitaire.",
          ],
        },
        {
          title: "9. Sécurité",
          blocks: [
            "Les échanges avec l'application sont chiffrés. L'accès aux documents est réservé à leur propriétaire, et l'accès à notre infrastructure est limité aux personnes habilitées. Aucune mesure ne garantit une sécurité absolue : en cas de violation de données, nous vous informons ainsi que l'autorité compétente dans les délais légaux.",
          ],
        },
        {
          title: "10. Modifications",
          blocks: [
            "Nous pouvons mettre à jour cette politique. La date de dernière mise à jour figure en haut de la page ; en cas de changement important, nous vous en informons dans l'application ou par e-mail.",
          ],
        },
      ]}
    />
  );
}
