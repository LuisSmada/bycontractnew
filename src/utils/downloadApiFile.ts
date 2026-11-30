import { toast } from "sonner";
import { TOASTSTYLES } from "./toastsCSSUtils";

const parseFilename = (
  contentDisposition: string | null,
  fallback: string,
): string => {
  const match = contentDisposition?.match(
    /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i,
  );
  return match?.[1] ? decodeURIComponent(match[1]) : fallback;
};

interface IDownloadOptions {
  // Chemin relatif à NEXT_PUBLIC_API_URL, ex: "/users/me/export"
  path: string;
  fallbackFilename: string;
  loadingMessage: string;
  successMessage: string;
}

// Télécharge un fichier servi par l'API (cookie inclus). Le 429 affiche le
// délai d'attente (Retry-After); les autres erreurs, un message générique.
export const downloadApiFile = async ({
  path,
  fallbackFilename,
  loadingMessage,
  successMessage,
}: IDownloadOptions): Promise<void> => {
  const toastId = toast.loading(loadingMessage, {
    position: "top-right",
    style: TOASTSTYLES.LOADING,
  });

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      method: "GET",
      credentials: "include",
    });

    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("Retry-After"));
      throw new Error(
        retryAfter > 0
          ? `Trop de demandes. Réessayez dans ${retryAfter} seconde(s).`
          : "Trop de demandes. Réessayez dans quelques instants.",
      );
    }
    if (!response.ok) {
      throw new Error(`Téléchargement impossible (${response.status}).`);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = parseFilename(
      response.headers.get("Content-Disposition"),
      fallbackFilename,
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    toast.success(successMessage, {
      id: toastId,
      position: "top-right",
      style: TOASTSTYLES.SUCCESS,
    });
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Téléchargement impossible.",
      { id: toastId, position: "top-right", style: TOASTSTYLES.ERROR },
    );
  }
};
