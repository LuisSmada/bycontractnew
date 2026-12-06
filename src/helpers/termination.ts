import { ITerminateContractRequest } from "../types/apiResponseType";

export const MAX_TERMINATION_REASON_LENGTH = 500;

// Seuls les champs renseignés sont envoyés: sans corps, le back résilie tout de suite
export const buildTerminateRequest = (
  terminationDate: string,
  reason: string,
): ITerminateContractRequest | undefined => {
  const request: ITerminateContractRequest = {};
  const trimmedReason = reason.trim();

  if (terminationDate) {
    request.terminationDate = terminationDate;
  }
  if (trimmedReason) {
    request.reason = trimmedReason;
  }

  return Object.keys(request).length > 0 ? request : undefined;
};
