import { downloadApiFile } from "./downloadApiFile";

// Export des données personnelles (GET /users/me/export)
export const downloadMyData = () =>
  downloadApiFile({
    path: "/users/me/export",
    fallbackFilename: "mes-donnees-bycontract.json",
    loadingMessage: "Préparation de l'export...",
    successMessage: "Vos données ont été téléchargées.",
  });

// Calendrier de toutes les échéances ouvertes (GET /deadlines/calendar.ics)
export const downloadCalendarFile = () =>
  downloadApiFile({
    path: "/deadlines/calendar.ics",
    fallbackFilename: "echeances-bycontract.ics",
    loadingMessage: "Préparation du calendrier...",
    successMessage: "Calendrier téléchargé.",
  });

// PDF d'une lettre, signé s'il est signé (GET /letters/{id}/pdf)
export const downloadLetterPdf = (id: string, title: string) =>
  downloadApiFile({
    path: `/letters/${id}/pdf`,
    fallbackFilename: `${title.replace(/[^\w-]+/g, "_") || "lettre"}.pdf`,
    loadingMessage: "Préparation du PDF...",
    successMessage: "Lettre téléchargée.",
  });

// PDF d'un avenant, signé s'il est signé (GET /amendments/{id}/pdf)
export const downloadAmendmentPdf = (id: string, title: string) =>
  downloadApiFile({
    path: `/amendments/${id}/pdf`,
    fallbackFilename: `${title.replace(/[^\w-]+/g, "_") || "avenant"}.pdf`,
    loadingMessage: "Préparation du PDF...",
    successMessage: "Avenant téléchargé.",
  });
