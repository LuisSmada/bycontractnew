import { LegalLayout } from "@/components/custom/LegalLayout";
import { LEGAL } from "@/src/config/legal";

export const metadata = {
  title: "Conditions générales d'utilisation - BYCONTRACT",
};

const { company, offer } = LEGAL;

// Page publique (hors espace connecté) pour pouvoir être lue avant l'inscription.
// Si le texte change, la version des CGU doit être incrémentée côté back: chaque
// utilisateur devra alors les accepter à nouveau à sa prochaine connexion.
export default function TermsPage() {
  return (
    <LegalLayout
      title="Conditions générales d'utilisation"
      sections={[
        {
          title: "1. Objet",
          blocks: [
            `${LEGAL.productName}, édité par ${company.name}, est un service en ligne de gestion de contrats : rédaction à partir de modèles, suivi des échéances et des préavis, préparation de lettres de non-reconduction et de résiliation, avenants, envoi pour signature électronique et conservation des documents.`,
            "Les présentes conditions régissent l'accès au service et son utilisation. Créer un compte vaut acceptation. Elles sont versionnées : en cas de nouvelle version, vous êtes invité à les accepter à nouveau à votre prochaine connexion.",
          ],
        },
        {
          title: "2. Compte",
          blocks: [
            "Pour créer un compte, vous fournissez une adresse e-mail valide, que vous confirmez par un code. Vous êtes responsable de l'exactitude de vos informations et de la confidentialité de votre mot de passe. Un compte est personnel. Toute action faite depuis votre compte est réputée faite par vous.",
          ],
        },
        {
          title: "3. Abonnement et paiement",
          blocks: [
            `Le service est accessible sur abonnement mensuel, au prix de ${offer.monthlyPrice}. Essai gratuit : ${offer.trialDuration}. Le paiement est assuré par notre prestataire Stripe. L'abonnement se renouvelle automatiquement chaque mois jusqu'à sa résiliation.`,
            "Si vous vous abonnez pendant l'essai gratuit, l'essai prend fin immédiatement et le premier prélèvement a lieu le jour même.",
            "Vous pouvez résilier à tout moment depuis les paramètres de votre compte ; la résiliation prend effet à la fin de la période en cours.",
            "En cas d'abonnement terminé ou de paiement échoué, le compte passe en lecture seule : vous pouvez consulter et exporter vos données, mais plus créer ni modifier de documents. Vous pouvez régulariser votre paiement à tout moment.",
            `Remboursement et rétractation : ${offer.refundPolicy}.`,
          ],
        },
        {
          title: "4. Ce que le service fait et ne fait pas",
          blocks: [
            [
              "Les modèles de contrats, de lettres et d'avenants sont fournis à titre indicatif. Ils ne constituent pas un conseil juridique et ne sont pas adaptés à toutes les situations. Faites-les relire par un professionnel du droit avant de les utiliser.",
              "Vous restez responsable du contenu de vos documents et des décisions que vous prenez à leur sujet.",
              "Les alertes d'échéance sont une aide. Elles ne vous dispensent pas de suivre vos engagements, et nous ne garantissons pas la réception des e-mails, qui peut dépendre de votre messagerie.",
              "Un document marqué comme signé ou résilié dans l'application l'est selon vos déclarations et les preuves que vous fournissez.",
            ],
          ],
        },
        {
          title: "5. Signature électronique",
          blocks: [
            "Le service propose une signature électronique simple, assurée par un prestataire. Elle ne constitue ni une signature électronique avancée, ni une signature électronique qualifiée.",
            "Sa valeur juridique dépend du droit applicable et de la nature du contrat. Il vous appartient de vérifier qu'elle convient à votre document : certains actes exigent une forme particulière que le service ne permet pas de remplir.",
          ],
        },
        {
          title: "6. Vos obligations",
          blocks: [
            [
              "N'utiliser le service que pour des contenus licites.",
              "Disposer du droit de saisir les données de vos cocontractants et signataires, et les informer lorsque la loi l'exige.",
              "Ne pas perturber le service : pas d'accès automatisé non autorisé, de test d'intrusion, ni de surcharge volontaire.",
            ],
          ],
        },
        {
          title: "7. Données personnelles",
          blocks: [
            "Le traitement de vos données est décrit dans la politique de confidentialité. Pour les données de tiers que vous saisissez dans vos documents, vous êtes responsable du traitement et nous agissons comme sous-traitant, selon vos instructions.",
          ],
        },
        {
          title: "8. Propriété intellectuelle",
          blocks: [
            `Le service, sa marque, ses logiciels et ses modèles appartiennent à ${company.name}. Vous disposez d'un droit d'usage personnel, non exclusif et non cessible, pendant la durée de votre abonnement.`,
            "Vous conservez la propriété des contenus que vous saisissez. Vous nous autorisez à les héberger et à les traiter uniquement pour fournir le service.",
          ],
        },
        {
          title: "9. Disponibilité et responsabilité",
          blocks: [
            "Nous faisons le nécessaire pour que le service soit disponible, sans pouvoir garantir une disponibilité continue : des interruptions pour maintenance ou des incidents peuvent survenir.",
            `Dans les limites permises par la loi, notre responsabilité est limitée aux dommages directs et ne couvre pas les préjudices indirects, comme la perte d'une opportunité ou un délai de préavis manqué. Plafond : ${offer.liabilityCap}.`,
          ],
        },
        {
          title: "10. Suppression du compte",
          blocks: [
            "Vous pouvez supprimer votre compte à tout moment depuis les paramètres. Vos contrats, parties, modèles et fichiers, dont les PDF signés, sont alors supprimés définitivement, sans possibilité de retour. Pensez à télécharger vos données avant.",
            "Nous pouvons suspendre ou fermer un compte en cas de fraude, d'usage contraire aux présentes conditions ou de non-paiement persistant, après vous en avoir informé lorsque c'est possible.",
          ],
        },
        {
          title: "11. Droit applicable et litiges",
          blocks: [
            `Les présentes conditions sont régies par le droit français. En cas de litige, une solution amiable est recherchée en priorité. À défaut, le tribunal compétent est : ${offer.competentCourt}.`,
            `Si vous agissez en tant que consommateur, vous pouvez recourir gratuitement à un médiateur de la consommation : ${offer.consumerMediator}.`,
          ],
        },
        {
          title: "12. Contact",
          blocks: [
            `Pour toute question : ${LEGAL.contactEmail}. Les mentions légales de l'éditeur figurent sur la page « Mentions légales ».`,
          ],
        },
      ]}
    />
  );
}
