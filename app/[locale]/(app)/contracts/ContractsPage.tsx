"use client";

import { useMemo, useState } from "react";
import { ArchiveRestore, Ban, FileSignature, Send, Undo2 } from "lucide-react";
import {
  EContractFieldMode,
  EContractStatus,
  TTableDocumentType,
  IDocumentRowAction,
  IInspectDetail,
} from "@/src/model/entities";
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
  canBeTerminated,
  canBeUnarchived,
  getTerminationNote,
  isContractArchived,
  isContractLocked,
  isTerminationScheduled,
  sanitizeDocumentStatus,
  traductContractStatus,
} from "@/src/utils/documentsUtils";
import { isContractAtRisk } from "@/src/helpers/deadlines";
import { sanitizeDate } from "@/src/helpers/generic";
import { formatMoney } from "@/src/helpers/currency";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import {
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import { getMissingRequiredFields } from "@/src/helpers/contractTerms";
import { CreateDocumentDropdown } from "./components/CreateDocumentDropdown";
import { TemplateSelectionDialog } from "./components/TemplateSelectionDialog";
import { MarkAsSignedDialog } from "./components/MarkAsSignedDialog";
import { SendForSignatureDialog } from "./components/SendForSignatureDialog";
import { TerminateContractDialog } from "./components/TerminateContractDialog";
import { CancelTerminationDialog } from "./components/CancelTerminationDialog";
import { getDefaultSigner } from "@/src/helpers/signature";
import {
  getContractFieldRules,
  getContractTypeLabel,
} from "@/src/helpers/contractTypes";
import { DocumentsListView } from "./components/DocumentsListView";
import { ContractEffectiveDate } from "./components/ContractEffectiveDate";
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
  const { color, tabClass } = sanitizeDocumentStatus(
    c.status,
    isContractArchived(c.status, c.archived),
  );
  const expiration = c.expirationDate
    ? `${sanitizeDate(c.expirationDate)}${c.autoRenew ? " (reconduction)" : ""}`
    : "Sans échéance";

  return {
    id: c.id,
    name: c.name,
    type: c.type,
    tier: displayTier(c),
    status: c.status,
    archived: isContractArchived(c.status, c.archived),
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
  const [contractToCancelEnd, setContractToCancelEnd] =
    useState<TTableDocumentType | null>(null);

  // La liste ne donne que l'email du particulier; pour une entreprise, le back
  // retrouve lui-même le contact principal quand aucun signataire n'est précisé.
  const sendDefaultSigner = useMemo(() => {
    const raw = contracts?.find((c) => c.id === contractToSend?.id);
    return getDefaultSigner(null, raw?.particularStakeholder);
  }, [contracts, contractToSend]);

  // Date de fin programmée d'un contrat encore en vigueur, sinon null
  const getScheduledTerminationDate = (id: string): string | null => {
    const raw = contracts?.find((c) => c.id === id);
    return raw && isTerminationScheduled(raw.status, raw.terminationDate)
      ? (raw.terminationDate ?? null)
      : null;
  };

  const handleUnarchive = async (id: string) => {
    try {
      await updateContract({ id, request: { archived: false } }).unwrap();
      operationSuccess("Contrat désarchivé.");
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
      {
        label: "Valeur",
        value: formatMoney(contract.value ?? 0, contract.currency),
      },
      {
        label: "Prise d'effet",
        value: <ContractEffectiveDate id={contract.id} />,
      },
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
        label: isTerminationScheduled(contract.status, contract.terminationDate)
          ? "Fin programmée le"
          : "Fin annoncée le",
        value: sanitizeDate(contract.terminationDate),
      });
    }
    if (contract.terminationReason) {
      details.push({
        label: "Motif de la résiliation",
        value: contract.terminationReason,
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

    // Contrat non signé: on dit pourquoi il ne peut pas être résilié
    if (
      contract.status === EContractStatus.DRAFT ||
      contract.status === EContractStatus.AWAITING_SIGNATURE
    ) {
      const note = getTerminationNote(contract.status, contract.archived);
      if (note) {
        details.push({ label: "Résiliation", value: note });
      }
    }

    if (isContractArchived(contract.status, contract.archived)) {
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
          const listed = contracts?.find((c) => c.id === contract.id);
          // La liste ne renvoie pas la date d'effet: le back contrôle ce champ
          const missing = listed
            ? getMissingRequiredFields(listed, {
                ...getContractFieldRules(listed.type, contractTypes),
                effectiveDate: { mode: EContractFieldMode.OPTIONAL },
              })
            : [];
          if (missing.length > 0) {
            operationWarning(
              `Renseignez avant l'envoi en signature : ${missing.join(", ")}.`,
            );
            return;
          }
          setContractToSend(contract);
          setIsSendModalOpened(true);
        },
      });
    }

    if (canBeTerminated(contract.status, contract.archived)) {
      actions.push({
        key: "terminate",
        icon: Ban,
        title: getScheduledTerminationDate(contract.id)
          ? "Reprogrammer la fin du contrat"
          : "Résilier le contrat",
        onClick: () => {
          setContractToTerminate(contract);
          setIsTerminateModalOpened(true);
        },
      });
    }

    // Un contrat résilié ou expiré est archivé d'office: plus d'action « Archiver »
    if (getScheduledTerminationDate(contract.id)) {
      actions.push({
        key: "cancel-termination",
        icon: Undo2,
        title: "Annuler la fin du contrat",
        onClick: () => setContractToCancelEnd(contract),
      });
    }
    if (canBeUnarchived(contract.status, contract.archived)) {
      actions.push({
        key: "unarchive",
        icon: ArchiveRestore,
        title: "Désarchiver",
        onClick: () => handleUnarchive(contract.id),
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
        scheduledDate={getScheduledTerminationDate(
          contractToTerminate?.id ?? "",
        )}
      />

      <CancelTerminationDialog
        isOpen={contractToCancelEnd !== null}
        onClose={() => setContractToCancelEnd(null)}
        contractId={contractToCancelEnd?.id ?? ""}
        contractName={contractToCancelEnd?.name ?? ""}
        scheduledDate={getScheduledTerminationDate(
          contractToCancelEnd?.id ?? "",
        )}
      />
    </DocumentsListView>
  );
};
