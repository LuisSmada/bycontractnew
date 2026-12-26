"use client";

import { FC } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  EyeOff,
  FilePlus2,
  FileText,
  Lock,
  Eye,
  RotateCcw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RowActionsMenu } from "../contracts/components/RowActionsMenu";
import { sanitizeDate } from "@/src/helpers/generic";
import {
  canConfirmLetterSent,
  canPrepareDocuments,
  canReopen,
  getLinkedDocument,
  isLateSentLetter,
  isSystemClosed,
  OUTCOME_LABELS,
  WORKFLOW_BADGES,
} from "@/src/helpers/deadlineWorkflow";
import { IDeadlineResponse } from "@/src/types/deadlineLetterTypes";
import {
  CLOSED_STYLE,
  describeDaysLeft,
  formatStake,
  formatLongDate,
  parseDueDate,
  TYPE_LABELS,
  URGENCY_STYLES,
} from "./deadlineDisplay";
import { IRowMenuItem, TCloseMode } from "@/src/model/entities";
import { useIsDesktop } from "@/src/helpers/useIsDesktop";

interface IDeadlineRow {
  deadline: IDeadlineResponse;
  isReadOnly: boolean;
  isReopening: boolean;
  onPrepareLetter: (deadline: IDeadlineResponse) => void;
  onPrepareAmendment: (deadline: IDeadlineResponse) => void;
  onConfirmSent: (deadline: IDeadlineResponse) => void;
  onClose: (deadline: IDeadlineResponse, mode: TCloseMode) => void;
  onReopen: (deadline: IDeadlineResponse) => void;
}

const OUTLINE_BUTTON =
  "px-3 py-2 text-xs font-bold rounded-lg bg-white border border-ui-separator text-ui-text/80 hover:bg-ui-bg shadow-sm cursor-pointer flex items-center gap-1.5";

export const DeadlineRow: FC<IDeadlineRow> = ({
  deadline,
  isReadOnly,
  isReopening,
  onPrepareLetter,
  onPrepareAmendment,
  onConfirmSent,
  onClose,
  onReopen,
}) => {
  const router = useRouter();
  const isDesktop = useIsDesktop();
  const isOpen = deadline.status === "OPEN";
  const styles = isOpen
    ? URGENCY_STYLES[deadline.urgency ?? "LATER"]
    : CLOSED_STYLE;
  const dueDate = parseDueDate(deadline.dueDate);
  const linkedDocument = getLinkedDocument(deadline);
  const canWrite = !isReadOnly;
  const openContract = () =>
    router.push(`/fr/contracts/contract/${deadline.contractId}`);

  // Lettre signée: il reste à confirmer son envoi (l'échéance se clôt alors seule si c'est dans les délais)
  const needsSentConfirmation = canConfirmLetterSent(deadline);
  // Lettre envoyée hors délai: l'échéance reste ouverte, clôture manuelle
  const isReadyToClose = isLateSentLetter(deadline);

  const menuItems: IRowMenuItem[] = [];
  // Le contrat, les lettres et les avenants s'ouvrent sur un grand écran seulement
  if (isDesktop) {
    menuItems.push({
      key: "contract",
      icon: Eye,
      label: "Ouvrir le contrat",
      onClick: openContract,
    });
  }
  if (isOpen && canWrite) {
    if (!isReadyToClose) {
      menuItems.push({
        key: "done",
        icon: CheckCircle2,
        label: "Marquer comme traitée",
        onClick: () => onClose(deadline, "done"),
      });
    }
    menuItems.push({
      key: "dismiss",
      icon: EyeOff,
      label: "Ignorer l'échéance",
      onClick: () => onClose(deadline, "dismiss"),
    });
  }
  if (canReopen(deadline) && canWrite) {
    menuItems.push({
      key: "reopen",
      icon: RotateCcw,
      label: "Rouvrir l'échéance",
      onClick: () => onReopen(deadline),
    });
  }

  const workflowBadge =
    isOpen && deadline.workflowState !== "TO_HANDLE"
      ? WORKFLOW_BADGES[deadline.workflowState]
      : null;

  return (
    <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-ui-bg/80">
      <div className="flex items-center gap-4 min-w-0">
        <div
          className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 border ${styles.badge}`}
        >
          <span className="text-[10px] font-bold uppercase leading-none">
            {dueDate.toLocaleDateString("fr-FR", { month: "short" })}
          </span>
          <span className="text-lg font-display font-bold leading-none mt-0.5">
            {dueDate.getDate()}
          </span>
        </div>

        <div className="min-w-0">
          <h4
            className={`text-sm font-bold truncate ${isOpen ? "text-ui-text" : "text-ui-text/70"}`}
            title={deadline.contractName}
          >
            {deadline.contractName}
          </h4>
          <p className="text-xs text-ui-textSubtle mt-1 flex items-center gap-1.5 flex-wrap">
            {deadline.party && (
              <>
                <span className="inline-flex items-center gap-1 text-ui-text/80 font-semibold">
                  <Building2 className="w-3 h-3" />
                  {deadline.party.name}
                </span>
                <span className="text-ui-border">•</span>
              </>
            )}
            {deadline.title || TYPE_LABELS[deadline.type]}
          </p>

          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            {deadline.amountAtStake !== null && deadline.amountAtStake > 0 && (
              <span className="text-xs font-semibold text-ui-text/90">
                {formatStake(deadline.amountAtStake, deadline.currency)} en jeu
              </span>
            )}
            {workflowBadge && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${workflowBadge.className}`}
              >
                {workflowBadge.label}
              </span>
            )}
            {!isOpen && deadline.outcome && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-ui-separator text-ui-text/80">
                {OUTCOME_LABELS[deadline.outcome]}
              </span>
            )}
            {!isOpen && isSystemClosed(deadline) && (
              <span
                className="inline-flex items-center gap-1 text-[10px] text-ui-textSubtle"
                title="Clôturée automatiquement : elle ne peut pas être rouverte."
              >
                <Lock className="w-3 h-3" />
                Clôturée automatiquement
              </span>
            )}
          </div>

          {!isOpen && deadline.outcomeNote && (
            <p
              className="text-[11px] text-ui-textSubtle mt-1 truncate"
              title={deadline.outcomeNote}
            >
              {deadline.outcomeNote}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 sm:shrink-0">
        <div className="sm:text-right">
          {isOpen ? (
            <p className={`text-xs font-bold ${styles.text}`}>
              {describeDaysLeft(deadline.daysLeft)}
            </p>
          ) : (
            <p className={`text-xs font-bold ${styles.text}`}>
              {deadline.completedAt
                ? `Traitée le ${sanitizeDate(deadline.completedAt)}`
                : "Clôturée"}
            </p>
          )}
          <p className="text-[10px] text-ui-textSubtle/80 mt-0.5">
            Échéance du {formatLongDate(dueDate)}
          </p>
          {!isOpen && deadline.completedBy && (
            <p className="text-[10px] text-ui-textSubtle/80">
              par {deadline.completedBy.firstName}{" "}
              {deadline.completedBy.lastName}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDesktop && isOpen && canWrite && canPrepareDocuments(deadline) && (
            <>
              <Button
                onClick={() => onPrepareLetter(deadline)}
                className={OUTLINE_BUTTON}
              >
                <FileText className="w-3.5 h-3.5" />
                Préparer la lettre
              </Button>
              <Button
                onClick={() => onPrepareAmendment(deadline)}
                className={OUTLINE_BUTTON}
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Préparer l&apos;avenant
              </Button>
            </>
          )}

          {isDesktop && linkedDocument && (
            <Button
              onClick={() => router.push(linkedDocument.href)}
              className={`px-4 py-2 text-xs font-bold rounded-lg shadow-sm cursor-pointer ${
                isReadyToClose || needsSentConfirmation
                  ? OUTLINE_BUTTON
                  : "bg-ui-brand hover:bg-ui-brandHover text-white"
              }`}
            >
              {linkedDocument.label}
            </Button>
          )}

          {needsSentConfirmation && canWrite && (
            <Button
              onClick={() => onConfirmSent(deadline)}
              className="px-4 py-2 text-xs font-bold rounded-lg shadow-sm cursor-pointer bg-ui-brand hover:bg-ui-brandHover text-white flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Confirmer l&apos;envoi
            </Button>
          )}

          {!isDesktop && isOpen && canWrite && !isReadyToClose && (
            <Button
              onClick={() => onClose(deadline, "done")}
              className="px-4 py-2 text-xs font-bold rounded-lg shadow-sm cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Marquer comme traitée
            </Button>
          )}

          {isReadyToClose && canWrite && (
            <Button
              onClick={() => onClose(deadline, "done")}
              className="px-4 py-2 text-xs font-bold rounded-lg shadow-sm cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Marquer comme traitée
            </Button>
          )}

          {!isOpen && canReopen(deadline) && canWrite && (
            <Button
              onClick={() => onReopen(deadline)}
              disabled={isReopening}
              className={OUTLINE_BUTTON}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Rouvrir
            </Button>
          )}

          {isDesktop &&
            isOpen &&
            !linkedDocument &&
            !canPrepareDocuments(deadline) && (
              <Button
                onClick={openContract}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer ${URGENCY_STYLES[deadline.urgency ?? "LATER"].action}`}
              >
                Ouvrir le contrat
              </Button>
            )}

          {menuItems.length > 0 && (
            <RowActionsMenu
              documentName={deadline.contractName}
              items={menuItems}
            />
          )}
        </div>

        {!isDesktop && isOpen && (
          <p className="text-[11px] text-ui-textSubtle leading-snug">
            Pour ouvrir le contrat ou préparer une lettre ou un avenant,
            utilisez un ordinateur.
          </p>
        )}
      </div>
    </div>
  );
};
