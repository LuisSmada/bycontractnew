"use client";

import { FC, useState } from "react";
import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useGetContractLettersQuery } from "@/src/store/api/lettersApiSlice";
import { sanitizeDate } from "@/src/helpers/generic";
import { CreateLetterDialog } from "@/app/[locale]/(app)/letters/components/CreateLetterDialog";
import {
  LETTER_KIND_LABELS,
  LETTER_STATUS_LABELS,
} from "@/app/[locale]/(app)/letters/components/letterLabels";

interface ILettersPanel {
  contractId: string;
  contractName: string;
  isSubscriptionReadOnly: boolean;
}

export const LettersPanel: FC<ILettersPanel> = ({
  contractId,
  contractName,
  isSubscriptionReadOnly,
}) => {
  const { data: letters, isLoading } = useGetContractLettersQuery(contractId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
          Lettres
        </h4>
        {!isSubscriptionReadOnly && (
          <Button
            variant="ghost"
            onClick={() => setIsCreateOpen(true)}
            className="h-6 px-2 text-[11px] font-semibold text-ui-brand flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            Nouvelle lettre
          </Button>
        )}
      </div>

      {isLoading ? (
        <Spinner className="size-4 text-slate-400" />
      ) : !letters || letters.length === 0 ? (
        <p className="text-[11px] text-slate-500">
          Préparez une lettre de non-reconduction ou de résiliation pour ce
          contrat.
        </p>
      ) : (
        <ul className="space-y-2">
          {letters.map((letter) => {
            const status = LETTER_STATUS_LABELS[letter.status];
            return (
              <li key={letter.id}>
                <Link
                  href={`/fr/letters/${letter.id}`}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 transition-colors"
                >
                  <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-800 truncate">
                      {letter.title}
                    </span>
                    <span className="block text-[10px] text-slate-500 mt-0.5">
                      {LETTER_KIND_LABELS[letter.kind]} ·{" "}
                      {sanitizeDate(letter.modifiedAt)}
                    </span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${status.className}`}
                  >
                    {status.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <CreateLetterDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        contractId={contractId}
        contractName={contractName}
      />
    </div>
  );
};
