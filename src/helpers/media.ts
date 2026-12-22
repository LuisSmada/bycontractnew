import { IUploadMediaResponse } from "../types/apiResponseType";

// URL permanente d'une image envoyée. `apiBaseUrl` contient déjà /api/v1.
// Le back renvoie `url`; sinon on la reconstruit depuis la clé (s3Key, ou key pour
// l'ancien format).
export const getMediaUrl = (
  response: IUploadMediaResponse,
  apiBaseUrl: string,
): string => {
  if (response.url) {
    return response.url;
  }
  const key = response.s3Key ?? response.key ?? "";
  return `${apiBaseUrl}/media/view?key=${encodeURIComponent(key)}`;
};
