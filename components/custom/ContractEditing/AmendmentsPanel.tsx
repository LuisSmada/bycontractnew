"use client";

import { FC, useState } from "react";
import Link from "next/link";
import { ChevronDown, FilePlus2, FileText, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  AMENDMENT_APPLIED,
  isAmendmentOpen,
  useGetContractAmendmentsQuery,
  useGetContractVersionsQuery,
} from "@/src/store/api/amendmentsApiSlice";
import { sanitizeDate } from "@/src/helpers/generic";
import { useGetContractByIdQuery } from "@/src/store/api/contractsSlice";
import { AmendmentTermsDialog } from "@/app/[locale]/(app)/amendments/components/AmendmentTermsDialog";
import {
  formatChangeValue,
  getAmendmentStatusLabel,
} from "@/app/[locale]/(app)/amendments/components/amendmentLabels";

interface IAmendmentsPanel {
  contractId: string;
  contractName: string;
  isSubscriptionReadOnly: boolean;
}

const VersionsHistory: FC<{ contractId: string }> = ({ contractId }) => {
  const { data: versions, isLoading } = useGetContractVersionsQuery(contractId);
  const { data: contract } = useGetContractByIdQuery(contractId);

  if (isLoading) {
    return <Spinner className="size-4 text-ui-textSubtle/80" />;
  }

  if (!versions || versions.length === 0) {
    return null;
  }

  // Les plus récentes en premier
  const ordered = [...versions].sort((a, b) => b.version - a.version);

  return (
    <ol className="space-y-2">
      {ordered.map((version) => (
        <li
          key={version.version}
          className="p-2.5 rounded-xl border border-ui-separator/60 bg-ui-bg space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ui-text/90">
              {version.label}
            </span>
            {version.current && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                En vigueur
              </span>
            )}
          </div>
          {version.effectiveDate && (
            <p className="text-[10px] text-ui-textSubtle">
              Effet le {sanitizeDate(version.effectiveDate)}
            </p>
          )}
          {version.changes.length > 0 ? (
            <ul className="space-y-0.5">
              {version.changes.map((change) => (
                <li
                  key={change.field}
                  className="text-[11px] text-ui-textSubtle"
                >
                  {change.label} :{" "}
                  {formatChangeValue(
                    change.before,
                    change.field,
                    version.terms?.currency ?? contract?.currency,
                  )}{" "}
                  →{" "}
                  <span className="font-semibold text-ui-text/90">
                    {formatChangeValue(
                      change.after,
                      change.field,
                      version.terms?.currency ?? contract?.currency,
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            version.version > 0 && (
              <p className="text-[11px] text-ui-textSubtle">
                Aucune modification de conditions.
              </p>
            )
          )}
        </li>
      ))}
    </ol>
  );
};

export const AmendmentsPanel: FC<IAmendmentsPanel> = ({
  contractId,
  contractName,
  isSubscriptionReadOnly,
}) => {
  const { data: amendments, isLoading } =
    useGetContractAmendmentsQuery(contractId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const openAmendment = amendments?.find(isAmendmentOpen);
  const appliedCount = (amendments ?? []).filter(
    (a) => a.status === AMENDMENT_APPLIED,
  ).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[10px] font-extrabold text-ui-textSubtle/80 uppercase tracking-widest">
          Avenants
        </h4>
        {!isSubscriptionReadOnly && (
          <Button
            variant="ghost"
            onClick={() => setIsCreateOpen(true)}
            disabled={!!openAmendment}
            title={
              openAmendment
                ? "Un avenant est déjà en cours pour ce contrat."
                : undefined
            }
            className="h-6 px-2 text-[11px] font-semibold text-ui-brand flex items-center gap-1"
          >
            <FilePlus2 className="w-3 h-3" />
            Nouvel avenant
          </Button>
        )}
      </div>

      {openAmendment && (
        <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
          {openAmendment.status === "SIGNED"
            ? "Un avenant signé n'est pas encore en vigueur : attendez son application avant d'en créer un autre."
            : "Avenant en cours : terminez-le avant d'en créer un autre."}
        </p>
      )}

      {isLoading ? (
        <Spinner className="size-4 text-ui-textSubtle/80" />
      ) : !amendments || amendments.length === 0 ? (
        <p className="text-[11px] text-ui-textSubtle">
          Modifiez la durée, le montant, le préavis ou la reconduction de ce
          contrat signé par avenant.
        </p>
      ) : (
        <ul className="space-y-2">
          {amendments.map((amendment) => {
            const status = getAmendmentStatusLabel(amendment.status);
            return (
              <li key={amendment.id}>
                <Link
                  href={`/fr/amendments/${amendment.id}`}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl border border-ui-separator/60 bg-ui-bg hover:bg-ui-separator/60 transition-colors"
                >
                  <FileText className="w-4 h-4 text-ui-textSubtle/80 mt-0.5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-ui-text/90 truncate">
                      Avenant n°{amendment.number} · {amendment.title}
                    </span>
                    <span className="block text-[10px] text-ui-textSubtle mt-0.5">
                      {sanitizeDate(amendment.modifiedAt)}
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

      {appliedCount > 0 && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setIsHistoryOpen((prev) => !prev)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-ui-textSubtle hover:text-ui-text cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            Historique des versions
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${isHistoryOpen ? "rotate-180" : ""}`}
            />
          </button>
          {isHistoryOpen && <VersionsHistory contractId={contractId} />}
        </div>
      )}

      <AmendmentTermsDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        contractId={contractId}
        contractName={contractName}
      />
    </div>
  );
};
