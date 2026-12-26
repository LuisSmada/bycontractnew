"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import { ErrorScreen } from "@/components/custom/ErrorScreen";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import {
  useGetDeadlinesQuery,
  useUpdateDeadlineMutation,
} from "@/src/store/api/deadlinesApiSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { canPrepareDocuments } from "@/src/helpers/deadlineWorkflow";
import { IDeadlineResponse } from "@/src/types/deadlineLetterTypes";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";
import { CloseDeadlineDialog } from "./CloseDeadlineDialog";
import { DeadlineRow } from "./DeadlineRow";
import { CreateLetterDialog } from "../letters/components/CreateLetterDialog";
import { AmendmentTermsDialog } from "../amendments/components/AmendmentTermsDialog";
import { ConfirmLetterSentDialog } from "../letters/components/ConfirmLetterSentDialog";
import { ESendingMethod } from "@/src/types/deadlineLetterTypes";
import { TCloseMode } from "@/src/model/entities";
import { useIsDesktop } from "@/src/helpers/useIsDesktop";

// Page ouverte depuis un email de rappel: /fr/deadlines/{id}
//   ?action=letter -> ouvre la préparation de la lettre
//   ?action=done   -> ouvre la clôture
// L'action ne fait qu'ouvrir une fenêtre: rien n'est exécuté sans validation.
export const DeadlineDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const action = useSearchParams().get("action");
  const { isReadOnly } = useSubscriptionAccess();
  const isDesktop = useIsDesktop();

  // Ouvertes et clôturées: le lien d'un email peut viser une échéance déjà traitée
  const {
    data: deadlines,
    isLoading,
    isError,
    refetch,
  } = useGetDeadlinesQuery({ status: "ALL" });
  const [updateDeadline, { isLoading: isReopening }] =
    useUpdateDeadlineMutation();

  const [isActionDismissed, setIsActionDismissed] = useState(false);
  const [letterTarget, setLetterTarget] = useState<IDeadlineResponse | null>(
    null,
  );
  const [amendmentTarget, setAmendmentTarget] =
    useState<IDeadlineResponse | null>(null);
  const [sentTarget, setSentTarget] = useState<IDeadlineResponse | null>(null);
  const [closeTarget, setCloseTarget] = useState<{
    deadline: IDeadlineResponse;
    mode: TCloseMode;
  } | null>(null);

  const deadline = deadlines?.find((d) => d.id === id) ?? null;

  if (isLoading) {
    return <LoadingScreen message="Chargement de l'échéance..." />;
  }

  if (isError) {
    return (
      <ErrorScreen
        title="Erreur de chargement"
        message="L'échéance n'a pas pu être récupérée."
        onRetry={refetch}
      />
    );
  }

  if (!deadline) {
    return (
      <ErrorScreen
        showBackButton
        message="Échéance introuvable. Elle a peut-être été supprimée."
      />
    );
  }

  const isOpen = deadline.status === "OPEN";
  const canLetter = !isReadOnly && isOpen && canPrepareDocuments(deadline);
  const canClose = !isReadOnly && isOpen;

  // La lettre se prépare sur un grand écran: son éditeur n'existe pas sur mobile
  const shouldOpenLetter =
    action === "letter" && !isActionDismissed && canLetter && isDesktop;
  const shouldOpenClose = action === "done" && !isActionDismissed && canClose;

  // L'action demandée par le lien n'est plus possible: on l'explique
  const unavailableMessage = isActionDismissed
    ? null
    : action === "letter" && canLetter && !isDesktop
      ? "La lettre se prépare sur ordinateur. Rouvrez ce lien depuis un écran plus large."
      : action === "letter" && !canLetter
        ? isReadOnly
          ? "Votre abonnement ne permet pas de préparer une lettre."
          : "Aucune lettre à préparer : l'échéance est traitée ou un document est déjà en cours."
        : action === "done" && !canClose
          ? isReadOnly
            ? "Votre abonnement ne permet pas de modifier cette échéance."
            : "Cette échéance est déjà clôturée."
          : null;

  const handleReopen = async (target: IDeadlineResponse) => {
    try {
      await updateDeadline({
        id: target.id,
        request: { status: "OPEN" },
      }).unwrap();
      operationSuccess("Échéance rouverte.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  return (
    <div className="p-4 sm:p-8 w-full mx-auto space-y-6 flex-1 bg-ui-bg/50">
      <Link
        href="/fr/deadlines"
        className="inline-flex items-center gap-2 text-sm font-semibold text-ui-textSubtle hover:text-ui-brand transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Toutes les échéances
      </Link>

      <h1 className="text-2xl font-bold tracking-tight font-display text-ui-text">
        Échéance
      </h1>

      {unavailableMessage && (
        <div className="bg-ui-brand/5 border border-ui-brand/20 text-ui-brandHover p-3 rounded-xl text-xs font-medium flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-px" />
          {unavailableMessage}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-ui-separator/60 shadow-sm overflow-hidden">
        <DeadlineRow
          deadline={deadline}
          isReadOnly={isReadOnly}
          isReopening={isReopening}
          onPrepareLetter={setLetterTarget}
          onPrepareAmendment={setAmendmentTarget}
          onConfirmSent={setSentTarget}
          onClose={(target, mode) => setCloseTarget({ deadline: target, mode })}
          onReopen={handleReopen}
        />
      </div>

      <CloseDeadlineDialog
        isOpen={closeTarget !== null || shouldOpenClose}
        onClose={() => {
          setCloseTarget(null);
          setIsActionDismissed(true);
        }}
        deadline={closeTarget?.deadline ?? deadline}
        mode={closeTarget?.mode ?? "done"}
      />

      <CreateLetterDialog
        isOpen={letterTarget !== null || shouldOpenLetter}
        onClose={() => {
          setLetterTarget(null);
          setIsActionDismissed(true);
        }}
        contractId={deadline.contractId}
        contractName={deadline.contractName}
        deadlineId={deadline.id}
      />

      {sentTarget?.letter && (
        <ConfirmLetterSentDialog
          isOpen
          onClose={() => setSentTarget(null)}
          letterId={sentTarget.letter.id}
          defaultMethod={ESendingMethod.REGISTERED_EMAIL}
        />
      )}

      {amendmentTarget && (
        <AmendmentTermsDialog
          isOpen
          onClose={() => setAmendmentTarget(null)}
          contractId={amendmentTarget.contractId}
          contractName={amendmentTarget.contractName}
          deadlineId={amendmentTarget.id}
        />
      )}
    </div>
  );
};
