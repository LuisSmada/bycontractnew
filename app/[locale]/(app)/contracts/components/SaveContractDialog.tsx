"use client";

import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import {
  EContractStatus,
  ETemplateStatus,
  TDocumentStatus,
  TToastType,
} from "@/src/model/entities";
import { Button } from "@base-ui/react";
import { CheckCircle2, Download, EditIcon, Eye } from "lucide-react";
import { usePathname } from "next/navigation";
import { SetStateAction } from "react";

interface ISaveContractDialog {
  isSaveModalOpened: boolean;
  setIsSaveModalOpened: (value: SetStateAction<boolean>) => void;
  onContractSave: (
    status: TDocumentStatus,
    message: string,
    toastType?: TToastType,
  ) => void;
}

export const SaveContractDialog = ({
  isSaveModalOpened,
  setIsSaveModalOpened,
  onContractSave,
}: ISaveContractDialog) => {
  const path = usePathname();
  const isTemplate = path.includes("template");

  return (
    <Dialog
      open={isSaveModalOpened}
      onOpenChange={() => {
        setIsSaveModalOpened((v) => !v);
      }}
    >
      <DialogContent className="bg-white rounded-3xl w-120 shadow-2xl overflow-hidden p-0">
        <DialogHeader>
          <div
            className={
              "p-6 bg-slate-50 border-b border-slate-100 text-center  overflow-hidden"
            }
          >
            <div className="absolute top-0 right-0 bg-indigo-100 rounded-full blur-3xl  pointer-events-none"></div>
            <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center mx-auto mb-4 relative z-10 text-indigo-600">
              <Download className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold font-display text-slate-900 relative ">
              Enregistrer le document
            </h2>
            <p className="text-sm text-slate-500 mt-1 relative z-10">
              Sélectionnez le statut de sauvegarde approprié.
            </p>
          </div>
          <div className="p-6 space-y-4">
            <div
              onClick={() => {
                setIsSaveModalOpened(false);
                onContractSave(
                  isTemplate ? ETemplateStatus.DRAFT : EContractStatus.DRAFT,
                  "Enregistré comme brouillon.",
                  "info",
                );
              }}
              className="w-full group flex items-start gap-4 p-4 rounded-2xl border-2 border-slate-100 bg-white hover:border-indigo-500 hover:bg-indigo-50/30 transition-all text-left cursor-pointer shadow-sm hover:shadow-md"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <EditIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  Brouillon de travail
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Le document reste modifiable par votre équipe interne. Il n
                  est pas envoyé dans le circuit de signature.
                </p>
              </div>
            </div>

            {!isTemplate && (
              <div
                onClick={() => {
                  setIsSaveModalOpened(false);
                  onContractSave(
                    EContractStatus.IN_REVIEW,
                    "Contrat envoyé en relecture.",
                    "info",
                  );
                }}
                className="w-full group flex items-start gap-4 p-4 rounded-2xl border-2 border-slate-100 bg-white hover:border-violet-500 hover:bg-violet-50/30 transition-all text-left cursor-pointer shadow-sm hover:shadow-md"
              >
                <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform border border-violet-100">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 group-hover:text-violet-700 transition-colors">
                    En relecture
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Le contrat est en cours de vérification avant d être
                    finalisé. Il reste modifiable.
                  </p>
                </div>
              </div>
            )}

            <div
              onClick={() => {
                setIsSaveModalOpened(false);
                onContractSave(
                  isTemplate
                    ? ETemplateStatus.ACTIVE
                    : EContractStatus.AWAITING_SIGNATURE,
                  isTemplate
                    ? "Modèle activé."
                    : "Document figé, prêt à être signé.",
                  "success",
                );
              }}
              className="w-full group flex items-start gap-4 p-4 rounded-2xl border-2 border-slate-100 bg-white hover:border-emerald-500 hover:bg-emerald-50/30 transition-all text-left cursor-pointer shadow-sm hover:shadow-md"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform border border-emerald-100">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Version Finale (Prêt)
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Fige le contenu du document et le marque « À signer ». Vous
                  pourrez ensuite l&apos;envoyer en signature électronique
                  depuis le contrat ou la liste.
                </p>
              </div>
            </div>
          </div>
        </DialogHeader>
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-center">
          <Button
            onClick={() => {
              setIsSaveModalOpened(false);
            }}
            className="text-xs font-bold text-slate-500 bg-transparent hover:text-slate-800 transition-colors px-4 py-2 rounded-lg hover:bg-slate-200/50 cursor-pointer"
          >
            {"Annuler l'opération"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
