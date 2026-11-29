"use client";

import { FC, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileSignature,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { SendForSignatureDialog } from "@/app/[locale]/(app)/contracts/components/SendForSignatureDialog";
import {
  useCurrentSignatureRequest,
  useLazyGetCurrentSignatureRequestQuery,
  useUpdateContractMutation,
} from "@/src/store/api/contractsSlice";
import { EContractStatus } from "@/src/model/entities";
import {
  ESignatureRequestStatus,
  ESignerStatus,
  ISigner,
} from "@/src/types/apiResponseType";
import { sanitizeDate } from "@/src/helpers/generic";
import { operationInfo, operationWarning } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ISignatureRequestPanel {
  contractId: string;
  contractName: string;
  contractStatus: EContractStatus;
  archived: boolean;
  defaultSigner: ISigner | null;
  hasUnsavedChanges: boolean;
  isSubscriptionReadOnly: boolean;
}

const SENDABLE_STATUSES: EContractStatus[] = [
  EContractStatus.DRAFT,
  EContractStatus.IN_REVIEW,
  EContractStatus.AWAITING_SIGNATURE,
];

const REQUEST_LABELS: Record<
  ESignatureRequestStatus,
  { label: string; className: string }
> = {
  [ESignatureRequestStatus.PENDING]: {
    label: "En attente de signature",
    className: "bg-amber-100 text-amber-700",
  },
  [ESignatureRequestStatus.COMPLETED]: {
    label: "Signé",
    className: "bg-emerald-100 text-emerald-700",
  },
  [ESignatureRequestStatus.DECLINED]: {
    label: "Refusé",
    className: "bg-rose-100 text-rose-700",
  },
  [ESignatureRequestStatus.EXPIRED]: {
    label: "Expirée",
    className: "bg-slate-200 text-slate-700",
  },
  [ESignatureRequestStatus.CANCELED]: {
    label: "Annulée",
    className: "bg-slate-200 text-slate-700",
  },
};

const SignerIcon: FC<{ status: ESignerStatus }> = ({ status }) => {
  if (status === ESignerStatus.COMPLETED) {
    return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />;
  }
  if (status === ESignerStatus.DECLINED) {
    return <XCircle className="w-3.5 h-3.5 text-rose-600" />;
  }
  return <Clock className="w-3.5 h-3.5 text-amber-600" />;
};

export const SignatureRequestPanel: FC<ISignatureRequestPanel> = ({
  contractId,
  contractName,
  contractStatus,
  archived,
  defaultSigner,
  hasUnsavedChanges,
  isSubscriptionReadOnly,
}) => {
  const { data: request, isLoading } = useCurrentSignatureRequest(contractId);
  const [updateContract, { isLoading: isCanceling }] =
    useUpdateContractMutation();
  const [fetchAuditLog, { isFetching: isFetchingAuditLog }] =
    useLazyGetCurrentSignatureRequestQuery();

  const [isSendDialogOpen, setIsSendDialogOpen] = useState(false);
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  const isPending = request?.status === ESignatureRequestStatus.PENDING;
  const canSend =
    !isSubscriptionReadOnly &&
    !archived &&
    !isPending &&
    SENDABLE_STATUSES.includes(contractStatus);

  // Rien à montrer: jamais de demande et le contrat n'est pas envoyable
  if (isLoading || (!request && !canSend)) {
    return null;
  }

  const requestLabel = request ? REQUEST_LABELS[request.status] : null;

  // Repasser en brouillon annule automatiquement la demande côté back
  const handleCancelRequest = async () => {
    try {
      await updateContract({
        id: contractId,
        request: { status: EContractStatus.DRAFT },
      }).unwrap();
      operationInfo("L'envoi en signature a été annulé.");
      setIsConfirmingCancel(false);
    } catch (e) {
      responseErrorApi(e);
    }
  };

  // Le lien d'audit expire au bout de 15 minutes: on le demande au clic
  const handleOpenAuditLog = async () => {
    // Fenêtre ouverte tout de suite (geste utilisateur) pour éviter le blocage des popups
    const popup = window.open("", "_blank");
    try {
      const latest = await fetchAuditLog(contractId, false).unwrap();
      if (latest?.auditLogUrl && popup) {
        popup.location.href = latest.auditLogUrl;
      } else {
        popup?.close();
        operationWarning("Le journal d'audit n'est pas disponible.");
      }
    } catch (e) {
      popup?.close();
      responseErrorApi(e);
    }
  };

  return (
    <div className="space-y-3 pt-6 border-t border-slate-100">
      <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
        Signature électronique
      </h4>

      {request && requestLabel && (
        <div className="bg-slate-50 rounded-xl border border-slate-100 p-3 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-semibold">Demande</span>
            <span
              className={`font-bold px-2 py-0.5 rounded-md ${requestLabel.className}`}
            >
              {requestLabel.label}
            </span>
          </div>

          <ul className="space-y-1.5">
            {request.signers.map((signer) => (
              <li
                key={signer.email}
                className="flex items-center gap-2 text-xs text-slate-700"
              >
                <SignerIcon status={signer.status} />
                <span className="min-w-0 truncate">
                  <span className="font-medium">{signer.name}</span>
                  <span className="text-slate-400"> · {signer.email}</span>
                </span>
              </li>
            ))}
          </ul>

          {isPending && request.expiresAt && (
            <p className="text-[10px] text-slate-500">
              Expire le {sanitizeDate(request.expiresAt)}
            </p>
          )}

          {request.status === ESignatureRequestStatus.COMPLETED &&
            request.completedAt && (
              <p className="text-[10px] text-slate-500">
                Signé le {sanitizeDate(request.completedAt)}
              </p>
            )}

          {request.status === ESignatureRequestStatus.DECLINED && (
            <p className="text-[10px] text-rose-700">
              {request.declineReason
                ? `Motif : ${request.declineReason}`
                : "Un signataire a refusé de signer."}
            </p>
          )}

          {request.status === ESignatureRequestStatus.EXPIRED && (
            <p className="text-[10px] text-slate-500">
              Le délai de signature est dépassé. Vous pouvez renvoyer le
              contrat.
            </p>
          )}

          {request.status === ESignatureRequestStatus.COMPLETED && (
            <Button
              variant="outline"
              onClick={handleOpenAuditLog}
              disabled={isFetchingAuditLog}
              className="w-full text-xs font-semibold flex items-center gap-2"
            >
              {isFetchingAuditLog ? (
                <Spinner className="size-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              Journal d&apos;audit
            </Button>
          )}
        </div>
      )}

      {isPending && !isSubscriptionReadOnly && (
        <div className="space-y-2">
          <p className="text-[10px] text-slate-500">
            Le contrat est verrouillé tant que la signature est en cours.
          </p>
          {isConfirmingCancel ? (
            <div className="flex items-center gap-2">
              <Button
                onClick={handleCancelRequest}
                disabled={isCanceling}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                {isCanceling ? (
                  <Spinner className="size-3.5" />
                ) : (
                  "Confirmer l'annulation"
                )}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setIsConfirmingCancel(false)}
                disabled={isCanceling}
                className="text-xs"
              >
                Retour
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => setIsConfirmingCancel(true)}
              className="w-full text-xs font-semibold"
            >
              Annuler l&apos;envoi
            </Button>
          )}
        </div>
      )}

      {canSend && (
        <>
          <Button
            onClick={() => setIsSendDialogOpen(true)}
            disabled={hasUnsavedChanges}
            className="w-full bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold flex items-center gap-2"
          >
            {request ? (
              <Send className="w-3.5 h-3.5" />
            ) : (
              <FileSignature className="w-3.5 h-3.5" />
            )}
            {request ? "Renvoyer en signature" : "Envoyer en signature"}
          </Button>
          {hasUnsavedChanges && (
            <p className="text-[10px] text-amber-700">
              Enregistrez vos modifications avant l&apos;envoi : c&apos;est la
              version enregistrée qui sera signée.
            </p>
          )}

          <SendForSignatureDialog
            isOpen={isSendDialogOpen}
            onClose={() => setIsSendDialogOpen(false)}
            contractId={contractId}
            contractName={contractName}
            defaultSigner={defaultSigner}
          />
        </>
      )}
    </div>
  );
};
