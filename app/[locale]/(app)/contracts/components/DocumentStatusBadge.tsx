"use client";

import { FC } from "react";
import { EContractStatus, TTableDocumentType } from "@/src/model/entities";
import { useGetCurrentSignatureRequestQuery } from "@/src/store/api/contractsSlice";
import {
  getAwaitingSignatureBadge,
  traductContractStatus,
} from "@/src/utils/documentsUtils";

interface IDocumentStatusBadge {
  document: TTableDocumentType;
  isTemplate: boolean;
}

// Un contrat « AWAITING_SIGNATURE » est soit prêt à être envoyé, soit déjà envoyé
// en signature: le badge le dit. Si la liste ne fournit pas le statut de la
// demande, on le lit (une requête par ligne concernée, mise en cache).
export const DocumentStatusBadge: FC<IDocumentStatusBadge> = ({
  document,
  isTemplate,
}) => {
  const isAwaiting =
    !isTemplate &&
    !document.archived &&
    document.status === EContractStatus.AWAITING_SIGNATURE;
  const needsLookup = isAwaiting && document.signatureStatus === undefined;

  const { data, isLoading } = useGetCurrentSignatureRequestQuery(document.id, {
    skip: !needsLookup,
  });

  if (isAwaiting) {
    const signatureStatus =
      document.signatureStatus !== undefined
        ? document.signatureStatus
        : (data?.status ?? null);
    const badge = getAwaitingSignatureBadge(signatureStatus);

    return (
      <span
        className={`inline-block max-w-full truncate px-2.5 py-1 rounded-full text-xs font-semibold ${badge.color} ${needsLookup && isLoading ? "opacity-60" : ""}`}
        title={badge.label}
      >
        {badge.label}
      </span>
    );
  }

  const label = traductContractStatus(document.status);
  return (
    <span
      className={`inline-block max-w-full truncate px-2.5 py-1 rounded-full text-xs font-semibold ${document.color}`}
      title={label}
    >
      {label}
    </span>
  );
};
