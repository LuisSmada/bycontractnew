"use client";

import { useGetContractByIdQuery } from "@/src/store/api/contractsSlice";
import { sanitizeDate } from "@/src/helpers/generic";

interface IContractEffectiveDate {
  id: string;
}

// La liste des contrats ne renvoie pas la date d'effet: on la lit dans le détail
export const ContractEffectiveDate = ({ id }: IContractEffectiveDate) => {
  // currentData: jamais la date du contrat inspecté juste avant
  const { currentData, isError } = useGetContractByIdQuery(id);

  if (isError) {
    return "Indisponible";
  }
  if (!currentData) {
    return "Chargement...";
  }
  return currentData.effectiveDate
    ? sanitizeDate(currentData.effectiveDate)
    : "Non renseignée";
};
