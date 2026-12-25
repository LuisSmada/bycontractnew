import { LegalLayout } from "@/components/custom/LegalLayout";
import { LEGAL } from "@/src/config/legal";

export const metadata = {
  title: "Mentions légales - BYCONTRACT",
};

const { company, host } = LEGAL;

export default function LegalNoticePage() {
  return (
    <LegalLayout
      title="Mentions légales"
      sections={[
        {
          title: "Éditeur du service",
          blocks: [
            `${LEGAL.productName} est édité par ${company.name}, ${company.legalForm}${
              company.shareCapital
                ? ` au capital de ${company.shareCapital}`
                : ""
            }.`,
            [
              `Siège social : ${company.address}`,
              `Immatriculation : ${company.registration}`,
              `Numéro de TVA intracommunautaire : ${company.vatNumber}`,
              `Contact : ${LEGAL.contactEmail}`,
            ],
          ],
        },
        {
          title: "Directeur de la publication",
          blocks: [company.publicationDirector],
        },
        {
          title: "Hébergement",
          blocks: [`Le service est hébergé par ${host.name}, ${host.address}.`],
        },
        {
          title: "Propriété intellectuelle",
          blocks: [
            `L'application ${LEGAL.productName}, sa marque, ses logiciels, ses modèles de documents et ses contenus sont protégés par le droit de la propriété intellectuelle. Toute reproduction ou réutilisation sans autorisation écrite est interdite. Les contenus saisis par les utilisateurs restent leur propriété.`,
          ],
        },
        {
          title: "Données personnelles",
          blocks: [
            `Le traitement des données personnelles est décrit dans la politique de confidentialité. Pour toute demande, écrivez à ${LEGAL.contactEmail}.`,
          ],
        },
        {
          title: "Contact",
          blocks: [
            `Pour toute question sur le service ou sur ces mentions : ${LEGAL.contactEmail}.`,
          ],
        },
      ]}
    />
  );
}
