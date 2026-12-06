"use client";

import { FC } from "react";
import { EContractStatus, TTableDocumentType } from "@/src/model/entities";
import {
  getAwaitingSignatureBadge,
  traductContractStatus,
} from "@/src/utils/documentsUtils";

interface IDocumentStatusBadge {
  document: TTableDocumentType;
  isTemplate: boolean;
}

// Un contrat « AWAITING_SIGNATURE » est soit prêt à être envoyé, soit déjà envoyé
// en signature: `signatureStatus` (statut de la dernière demande, fourni par la
// liste) le dit. Sur les autres statuts, ce champ est ignoré.
export const DocumentStatusBadge: FC<IDocumentStatusBadge> = ({
  document,
  isTemplate,
}) => {
  const isAwaiting =
    !isTemplate &&
    !document.archived &&
    document.status === EContractStatus.AWAITING_SIGNATURE;

  const badge = isAwaiting
    ? getAwaitingSignatureBadge(document.signatureStatus)
    : {
        label: traductContractStatus(document.status),
        color: document.color,
      };

  return (
    <span
      className={`inline-block max-w-full truncate px-2.5 py-1 rounded-full text-xs font-semibold ${badge.color}`}
      title={badge.label}
    >
      {badge.label}
    </span>
  );
};
