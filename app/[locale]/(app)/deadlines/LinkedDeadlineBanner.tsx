"use client";

import { FC, useState } from "react";
import { CalendarClock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetDeadlinesQuery } from "@/src/store/api/deadlinesApiSlice";
import { useSubscriptionAccess } from "@/src/store/api/subscriptionsApiSlice";
import { CloseDeadlineDialog } from "./CloseDeadlineDialog";
import { formatLongDate, parseDueDate, TYPE_LABELS } from "./deadlineDisplay";

interface ILinkedDeadlineBanner {
  // Échéance liée au document (null: aucune)
  deadlineId: string | null;
  // Propose « Marquer l'échéance comme traitée » (clôture manuelle)
  canClose: boolean;
  // Explication de la prochaine étape, affichée sous l'échéance
  hint?: string;
}

// Rappelle l'échéance à laquelle répond une lettre ou un avenant et, quand la
// clôture automatique ne suffit pas, propose de la clore à la main.
export const LinkedDeadlineBanner: FC<ILinkedDeadlineBanner> = ({
  deadlineId,
  canClose,
  hint,
}) => {
  const { isReadOnly } = useSubscriptionAccess();
  const { data: deadlines } = useGetDeadlinesQuery(undefined, {
    skip: !deadlineId,
  });
  const [isCloseOpen, setIsCloseOpen] = useState(false);

  const deadline = deadlines?.find((d) => d.id === deadlineId) ?? null;
  if (!deadline) {
    return null;
  }

  return (
    <>
      <div className="p-3 border border-ui-brand/20 bg-ui-brand/5 rounded-xl space-y-2">
        <p className="flex items-center gap-2 text-xs font-bold text-ui-brandHover">
          <CalendarClock className="w-4 h-4" />
          Échéance liée
        </p>
        <p className="text-xs text-ui-text/80">
          {deadline.title || TYPE_LABELS[deadline.type]} du{" "}
          {formatLongDate(parseDueDate(deadline.dueDate))}.
        </p>
        {hint && <p className="text-[11px] text-ui-textSubtle">{hint}</p>}
        {canClose && !isReadOnly && (
          <Button
            onClick={() => setIsCloseOpen(true)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Marquer l&apos;échéance comme traitée
          </Button>
        )}
      </div>

      <CloseDeadlineDialog
        isOpen={isCloseOpen}
        onClose={() => setIsCloseOpen(false)}
        deadline={deadline}
        mode="done"
      />
    </>
  );
};
