"use client";

import { useMemo } from "react";
import {
  ETemplateStatus,
  EUserRole,
  TTableDocumentType,
  IInspectDetail,
} from "@/src/model/entities";
import { useGetAllTemplatesQuery } from "@/src/store/api/templatesApiSlice";
import { useGetCurrentUserQuery } from "@/src/store/api/authApiSlice";
import { useContractTypes } from "@/src/store/api/contractsSlice";
import { ITemplateResponse } from "@/src/types/apiResponseType";
import { sanitizeDocumentStatus } from "@/src/utils/documentsUtils";
import { sanitizeDate } from "@/src/helpers/generic";
import { getContractTypeLabel } from "@/src/helpers/contractTypes";
import {
  canModifyTemplate,
  canSeeTemplateDates,
  isGlobalTemplate,
  isTemplateVisibleTo,
  TEMPLATE_NO_TYPE,
} from "@/src/helpers/templates";
import { CreateDocumentDropdown } from "../contracts/components/CreateDocumentDropdown";
import { DocumentsListView } from "../contracts/components/DocumentsListView";

const mapTemplate = (
  t: ITemplateResponse,
  isSuperAdmin: boolean,
): TTableDocumentType => {
  const { tabClass } = sanitizeDocumentStatus(t.status);

  return {
    id: t.id,
    name: t.name,
    type: t.contractType ?? TEMPLATE_NO_TYPE,
    tier: "-",
    status: t.status,
    archived: t.status === ETemplateStatus.ARCHIVED,
    isAtRisk: false,
    class: tabClass,
    date: canSeeTemplateDates(t, isSuperAdmin)
      ? `Créé le ${sanitizeDate(t.createdAt)}`
      : "-",
    color: "bg-ui-brand/10 text-ui-brandHover",
    author: {
      id: t.author.id,
      firstName: t.author.firstName,
      lastName: t.author.lastName,
    },
    createdAt: t.createdAt,
    modifiedAt: t.modifiedAt,
    isGlobal: isGlobalTemplate(t),
    isEditable: t.editable,
    signatureStatus: null,
  };
};

export const TemplatesPage = () => {
  const {
    data: templates,
    isLoading,
    isError,
    refetch,
  } = useGetAllTemplatesQuery();
  const { types: contractTypes } = useContractTypes();
  const { data: currentUser } = useGetCurrentUserQuery();

  const isSuperAdmin = currentUser?.role === EUserRole.SUPER_ADMIN;

  const documents = useMemo(
    () =>
      (templates ?? [])
        .filter((t) => isTemplateVisibleTo(t, isSuperAdmin))
        .map((t) => mapTemplate(t, isSuperAdmin)),
    [templates, isSuperAdmin],
  );

  // Le back calcule `editable`: un modèle global se consulte et s'utilise,
  // mais seul un SUPER_ADMIN le modifie ou le supprime
  const canModify = (document: TTableDocumentType) =>
    canModifyTemplate(
      {
        scope: document.isGlobal ? "GLOBAL" : "USER",
        editable: document.isEditable,
      },
      currentUser?.role,
    );

  const variableCountById = useMemo(
    () => new Map((templates ?? []).map((t) => [t.id, t.variableCount])),
    [templates],
  );

  const getInspectDetails = (
    document: TTableDocumentType,
  ): IInspectDetail[] => [
    {
      label: "Type de contrat",
      value:
        document.type === TEMPLATE_NO_TYPE
          ? "Non précisé"
          : getContractTypeLabel(document.type, contractTypes),
    },
    {
      label: "Variables",
      value: String(variableCountById.get(document.id) ?? 0),
    },
    {
      label: "Provenance",
      value: document.isGlobal
        ? "Modèle BYCONTRACT (visible par tous)"
        : "Modèle personnel",
    },
    {
      label: "Auteur",
      value: document.isGlobal
        ? "BYCONTRACT"
        : `${document.author.firstName} ${document.author.lastName}`,
    },
    ...(document.isGlobal && !isSuperAdmin
      ? []
      : [
          { label: "Créé le", value: sanitizeDate(document.createdAt) },
          { label: "Modifié le", value: sanitizeDate(document.modifiedAt) },
        ]),
  ];

  return (
    <DocumentsListView
      kind="template"
      title="Bibliothèque de modèles"
      description="Vos modèles personnels et les modèles fournis par BYCONTRACT."
      dateColumnLabel="Date de création"
      documents={documents}
      isLoading={isLoading}
      isError={isError}
      onRetry={refetch}
      canEdit={(template) =>
        template.status !== ETemplateStatus.ARCHIVED && canModify(template)
      }
      canDelete={canModify}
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
