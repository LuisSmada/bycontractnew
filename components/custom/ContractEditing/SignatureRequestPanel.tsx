"use client";

import { FC, useState } from "react";
import { CheckCircle2, Clock, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  useCurrentSignatureRequest,
  useLazyGetCurrentSignatureRequestQuery,
  useUpdateContractMutation,
} from "@/src/store/api/contractsSlice";
import { EContractStatus } from "@/src/model/entities";
import {
  ESignatureRequestStatus,
  ESignerStatus,
} from "@/src/types/apiResponseType";
import { sanitizeDate } from "@/src/helpers/generic";
import { operationInfo, operationWarning } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ISignatureRequestPanel {
  contractId: string;
  isSubscriptionReadOnly: boolean;
}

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
    className: "bg-ui-separator text-ui-text/80",
  },
  [ESignatureRequestStatus.CANCELED]: {
    label: "Annulée",
    className: "bg-ui-separator text-ui-text/80",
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
  isSubscriptionReadOnly,
}) => {
  const { data: request, isLoading } = useCurrentSignatureRequest(contractId);
  const [updateContract, { isLoading: isCanceling }] =
    useUpdateContractMutation();
  const [fetchAuditLog, { isFetching: isFetchingAuditLog }] =
    useLazyGetCurrentSignatureRequestQuery();
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  const isPending = request?.status === ESignatureRequestStatus.PENDING;
  // Rien à montrer tant qu'aucune demande n'a été envoyée
  if (isLoading || !request) {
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
    <div className="space-y-3 pt-6 border-t border-ui-separator/60">
      <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
        Signature électronique
      </h4>

      {request && requestLabel && (
        <div className="bg-ui-bg rounded-xl border border-ui-separator/60 p-3 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ui-textSubtle font-semibold">Demande</span>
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
                className="flex items-center gap-2 text-xs text-ui-text/80"
              >
                <SignerIcon status={signer.status} />
                <span className="min-w-0 truncate">
                  <span className="font-medium">{signer.name}</span>
                  <span className="text-ui-textSubtle/80">
                    {" "}
                    · {signer.email}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          {isPending && request.expiresAt && (
            <p className="text-[10px] text-ui-textSubtle">
              Expire le {sanitizeDate(request.expiresAt)}
            </p>
          )}

          {request.status === ESignatureRequestStatus.COMPLETED &&
            request.completedAt && (
              <p className="text-[10px] text-ui-textSubtle">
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
            <p className="text-[10px] text-ui-textSubtle">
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
          <p className="text-[10px] text-ui-textSubtle">
            Le contrat est verrouillé tant que la signature est en cours.
          </p>
          {isConfirmingCancel ? (
            <div className="space-y-2">
              <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                La demande de signature en cours sera annulée et le contrat
                repassera en brouillon. Pour le renvoyer, enregistrez-le de
                nouveau comme version finale (« Prêt à être signé »).
              </p>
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
    </div>
  );
};
