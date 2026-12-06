"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Ban,
  FileSignature,
  Send,
} from "lucide-react";
import { EContractStatus, TTableDocumentType } from "@/src/model/entities";
import { IListContractResponse } from "@/src/types/apiResponseType";
import {
  useContractTypes,
  useGetAllContractsQuery,
  useLazyGetSignedContractUrlQuery,
  useUpdateContractMutation,
} from "@/src/store/api/contractsSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import {
  canBeDeleted,
  canBeSentForSignature,
  isContractEnded,
  isContractLocked,
  sanitizeDocumentStatus,
  traductContractStatus,
} from "@/src/utils/documentsUtils";
import { isContractAtRisk } from "@/src/helpers/deadlines";
import { sanitizeDate } from "@/src/helpers/generic";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { GroupedContractsActions } from "./GroupedContractsActions";
import { CreateDocumentDropdown } from "./components/CreateDocumentDropdown";
import { TemplateSelectionDialog } from "./components/TemplateSelectionDialog";
import { MarkAsSignedDialog } from "./components/MarkAsSignedDialog";
import { SendForSignatureDialog } from "./components/SendForSignatureDialog";
import { TerminateContractDialog } from "./components/TerminateContractDialog";
import { getDefaultSigner } from "@/src/helpers/signature";
import { getContractTypeLabel } from "@/src/helpers/contractTypes";
import {
  DocumentsListView,
  IDocumentRowAction,
  IInspectDetail,
} from "./components/DocumentsListView";
import { downloadContractPdf } from "./downloadContractPdf";

const displayTier = (contract: IListContractResponse): string => {
  if (contract.company) {
    return contract.company.name;
  }
  if (contract.particularStakeholder) {
    return `${contract.particularStakeholder.firstName} ${contract.particularStakeholder.lastName}`;
  }
  return "Aucun tiers associé";
};

const mapContract = (c: IListContractResponse): TTableDocumentType => {
  const { color, tabClass } = sanitizeDocumentStatus(c.status, c.archived);
  const expiration = c.expirationDate
    ? `${sanitizeDate(c.expirationDate)}${c.autoRenew ? " (reconduction)" : ""}`
    : "Sans échéance";

  return {
    id: c.id,
    name: c.name,
    type: c.type,
    tier: displayTier(c),
    status: c.status,
    archived: c.archived,
    isAtRisk: isContractAtRisk(c),
    class: tabClass,
    date: expiration,
    color,
    signatureStatus: c.signatureRequestStatus ?? null,
    author: {
      id: c.author.id,
      firstName: c.author.firstName,
      lastName: c.author.lastName,
    },
    createdAt: c.createdAt,
    modifiedAt: c.modifiedAt,
  };
};

export const ContractsPage = () => {
  const {
    data: contracts,
    isLoading,
    isError,
    refetch,
  } = useGetAllContractsQuery();
  const [getSignedUrl] = useLazyGetSignedContractUrlQuery();
  const [updateContract] = useUpdateContractMutation();
  const { isReadOnly } = useSubscriptionAccess();
  const { types: contractTypes } = useContractTypes();

  const documents = useMemo(
    () => (contracts ?? []).map(mapContract),
    [contracts],
  );

  const [isTemplateModalOpened, setIsTemplateModalOpened] = useState(false);
  const [contractToSign, setContractToSign] =
    useState<TTableDocumentType | null>(null);
  const [isMarkSignedModalOpened, setIsMarkSignedModalOpened] = useState(false);
  const [contractToSend, setContractToSend] =
    useState<TTableDocumentType | null>(null);
  const [isSendModalOpened, setIsSendModalOpened] = useState(false);
  const [contractToTerminate, setContractToTerminate] =
    useState<TTableDocumentType | null>(null);
  const [isTerminateModalOpened, setIsTerminateModalOpened] = useState(false);

  // La liste ne donne que l'email du particulier; pour une entreprise, le back
  // retrouve lui-même le contact principal quand aucun signataire n'est précisé.
  const sendDefaultSigner = useMemo(() => {
    const raw = contracts?.find((c) => c.id === contractToSend?.id);
    return getDefaultSigner(null, raw?.particularStakeholder);
  }, [contracts, contractToSend]);

  const handleArchiveToggle = async (id: string, archived: boolean) => {
    try {
      await updateContract({ id, request: { archived } }).unwrap();
      operationSuccess(archived ? "Contrat archivé." : "Contrat désarchivé.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleDownloadSignedContract = async (id: string, name: string) => {
    try {
      const response = await getSignedUrl(id).unwrap();
      const fileUrl = response.url;

      if (fileUrl) {
        const link = document.createElement("a");
        link.href = fileUrl;
        link.target = "_blank"; // Ouvre dans un nouvel onglet si le navigateur bloque
        link.download = `Contrat_Signe_${name}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const currencyFormatter = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  });

  const getInspectDetails = (
    document: TTableDocumentType,
  ): IInspectDetail[] => {
    const contract = contracts?.find((c) => c.id === document.id);
    if (!contract) {
      return [];
    }

    const details: IInspectDetail[] = [
      {
        label: "Type",
        value: getContractTypeLabel(contract.type, contractTypes),
      },
      { label: "Tiers", value: document.tier },
      { label: "Valeur", value: currencyFormatter.format(contract.value ?? 0) },
      {
        label: "Échéance",
        value: contract.expirationDate
          ? sanitizeDate(contract.expirationDate)
          : "Sans échéance",
      },
      {
        label: "Reconduction tacite",
        value: contract.autoRenew ? "Oui" : "Non",
      },
    ];

    if (contract.noticePeriodDays) {
      details.push({
        label: "Préavis",
        value: `${contract.noticePeriodDays} jour(s)`,
      });
    }

    if (contract.nonRenewalNotifiedAt) {
      details.push({
        label: "Non-reconduction notifiée le",
        value: sanitizeDate(contract.nonRenewalNotifiedAt),
      });
    }
    if (contract.terminationDate) {
      details.push({
        label: "Fin annoncée le",
        value: sanitizeDate(contract.terminationDate),
      });
    }

    details.push(
      {
        label: "Auteur",
        value: `${contract.author.firstName} ${contract.author.lastName}`,
      },
      { label: "Créé le", value: sanitizeDate(contract.createdAt) },
      { label: "Modifié le", value: sanitizeDate(contract.modifiedAt) },
    );

    if (contract.archived) {
      details.push({
        label: "Archivage",
        value: `Archivé (${traductContractStatus(contract.status)})`,
      });
    }

    return details;
  };

  const getExtraActions = (
    contract: TTableDocumentType,
  ): IDocumentRowAction[] => {
    if (isReadOnly) {
      return [];
    }

    const actions: IDocumentRowAction[] = [];

    // Seul cet envoi déclenche une vraie demande de signature (un simple
    // changement de statut vers AWAITING_SIGNATURE n'avertit personne). Une
    // demande en cours (PENDING) ne se renvoie pas: le back répond 409; il faut
    // d'abord l'annuler depuis le contrat.
    if (
      !contract.archived &&
      canBeSentForSignature(contract.status) &&
      contract.signatureStatus !== "PENDING"
    ) {
      const isResend =
        contract.signatureStatus === "DECLINED" ||
        contract.signatureStatus === "EXPIRED";
      actions.push({
        key: "send-for-signature",
        icon: Send,
        title: isResend ? "Renvoyer en signature" : "Envoyer en signature",
        onClick: () => {
          setContractToSend(contract);
          setIsSendModalOpened(true);
        },
      });
    }

    if (
      !contract.archived &&
      (contract.status === EContractStatus.SIGNED ||
        contract.status === EContractStatus.ACTIVE)
    ) {
      actions.push({
        key: "terminate",
        icon: Ban,
        title: "Résilier le contrat",
        onClick: () => {
          setContractToTerminate(contract);
          setIsTerminateModalOpened(true);
        },
      });
    }

    if (!contract.archived && isContractEnded(contract.status)) {
      actions.push({
        key: "archive",
        icon: Archive,
        title: "Archiver",
        onClick: () => handleArchiveToggle(contract.id, true),
      });
    }

    if (contract.archived) {
      actions.push({
        key: "unarchive",
        icon: ArchiveRestore,
        title: "Désarchiver",
        onClick: () => handleArchiveToggle(contract.id, false),
      });
    }

    if (contract.status === EContractStatus.AWAITING_SIGNATURE) {
      actions.push({
        key: "mark-signed",
        icon: FileSignature,
        title: "Marquer comme signé",
        onClick: () => {
          setContractToSign(contract);
          setIsMarkSignedModalOpened(true);
        },
      });
    }

    return actions;
  };

  return (
    <DocumentsListView
      kind="contract"
      title="Espace Contrats"
      description="Gérez le cycle de vie de vos documents, auditez les clauses et appliquez des actions groupées."
      dateColumnLabel="Echéance"
      documents={documents}
      isLoading={isLoading}
      isError={isError}
      onRetry={refetch}
      headerAction={
        <CreateDocumentDropdown
          setIsTemplateModalOpened={setIsTemplateModalOpened}
          isForTemplate={false}
        />
      }
      canEdit={(contract) =>
        !contract.archived && !isContractLocked(contract.status)
      }
      canDelete={(contract) =>
        !contract.archived && canBeDeleted(contract.status)
      }
      getInspectDetails={getInspectDetails}
      getExtraActions={getExtraActions}
      onDownload={(contract) =>
        isContractLocked(contract.status)
          ? handleDownloadSignedContract(contract.id, contract.name)
          : downloadContractPdf(contract.id, false)
      }
      renderSelectionBar={(selectedIds) => (
        <GroupedContractsActions selectedIds={selectedIds} />
      )}
    >
      <TemplateSelectionDialog
        isTemplateModalOpened={isTemplateModalOpened}
        setIsTemplateModalOpened={setIsTemplateModalOpened}
      />

      <MarkAsSignedDialog
        isOpen={isMarkSignedModalOpened}
        onClose={() => setIsMarkSignedModalOpened(false)}
        contractName={contractToSign?.name ?? ""}
        idContract={contractToSign?.id ?? ""}
      />

      <SendForSignatureDialog
        isOpen={isSendModalOpened}
        onClose={() => setIsSendModalOpened(false)}
        contractId={contractToSend?.id ?? ""}
        contractName={contractToSend?.name ?? ""}
        defaultSigner={sendDefaultSigner}
      />

      <TerminateContractDialog
        isOpen={isTerminateModalOpened}
        onClose={() => setIsTerminateModalOpened(false)}
        contractId={contractToTerminate?.id ?? ""}
        contractName={contractToTerminate?.name ?? ""}
      />
    </DocumentsListView>
  );
};
