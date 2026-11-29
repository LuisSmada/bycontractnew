"use client";

import { useMemo } from "react";
import { ETemplateStatus, TTableDocumentType } from "@/src/model/entities";
import { useGetAllTemplatesQuery } from "@/src/store/api/templatesApiSlice";
import { ITemplateResponse } from "@/src/types/apiResponseType";
import { sanitizeDocumentStatus } from "@/src/utils/documentsUtils";
import { sanitizeDate } from "@/src/helpers/generic";
import { CreateDocumentDropdown } from "../contracts/components/CreateDocumentDropdown";
import {
  DocumentsListView,
  IInspectDetail,
} from "../contracts/components/DocumentsListView";

const mapTemplate = (t: ITemplateResponse): TTableDocumentType => {
  const { tabClass } = sanitizeDocumentStatus(t.status);

  return {
    id: t.id,
    name: t.name,
    type: "MODÈLE",
    tier: "-",
    status: t.status,
    archived: t.status === ETemplateStatus.ARCHIVED,
    isAtRisk: false,
    class: tabClass,
    date: `Créé le ${sanitizeDate(t.createdAt)}`,
    color: "bg-indigo-100 text-indigo-700",
    author: {
      id: t.author.id,
      firstName: t.author.firstName,
      lastName: t.author.lastName,
    },
    createdAt: t.createdAt,
    modifiedAt: t.modifiedAt,
  };
};

export const TemplatesPage = () => {
  const {
    data: templates,
    isLoading,
    isError,
    refetch,
  } = useGetAllTemplatesQuery();

  const documents = useMemo(
    () => (templates ?? []).map(mapTemplate),
    [templates],
  );

  const getInspectDetails = (
    document: TTableDocumentType,
  ): IInspectDetail[] => [
    {
      label: "Auteur",
      value: `${document.author.firstName} ${document.author.lastName}`,
    },
    { label: "Créé le", value: sanitizeDate(document.createdAt) },
    { label: "Modifié le", value: sanitizeDate(document.modifiedAt) },
  ];

  return (
    <DocumentsListView
      kind="template"
      title="Bibliothèque de modèles"
      description="Gérez tous vos modèles de contrats."
      dateColumnLabel="Date de création"
      documents={documents}
      isLoading={isLoading}
      isError={isError}
      onRetry={refetch}
      canEdit={(template) => template.status !== ETemplateStatus.ARCHIVED}
      getInspectDetails={getInspectDetails}
      headerAction={
        <CreateDocumentDropdown
          setIsTemplateModalOpened={() => {}}
          isForTemplate
        />
      }
    />
  );
};
