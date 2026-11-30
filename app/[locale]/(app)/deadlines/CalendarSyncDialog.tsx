"use client";

import { FC, useState } from "react";
import { CalendarPlus, Copy, Download, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  useDisableCalendarFeedMutation,
  useEnableCalendarFeedMutation,
  useGetCalendarFeedQuery,
} from "@/src/store/api/deadlinesApiSlice";
import { ICalendarFeedCreated } from "@/src/types/deadlineLetterTypes";
import { downloadCalendarFile } from "@/src/utils/downloadFiles";
import {
  operationSuccess,
  operationWarning,
} from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ICalendarSyncDialog {
  isOpen: boolean;
  onClose: () => void;
}

// Monté seulement quand le dialogue est ouvert: l'URL affichée disparaît à la fermeture
const DialogBody: FC<{ onClose: () => void }> = ({ onClose }) => {
  const { data: feed, isLoading } = useGetCalendarFeedQuery();
  const [enableFeed, { isLoading: isEnabling }] =
    useEnableCalendarFeedMutation();
  const [disableFeed, { isLoading: isDisabling }] =
    useDisableCalendarFeedMutation();

  // L'URL n'est donnée qu'une fois (à la création): on ne la garde qu'en mémoire locale
  const [created, setCreated] = useState<ICalendarFeedCreated | null>(null);
  const [isConfirmingRegenerate, setIsConfirmingRegenerate] = useState(false);

  const handleEnable = async () => {
    try {
      setCreated(await enableFeed().unwrap());
      setIsConfirmingRegenerate(false);
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleDisable = async () => {
    try {
      await disableFeed().unwrap();
      setCreated(null);
      operationSuccess("L'abonnement au calendrier a été désactivé.");
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleCopy = async () => {
    if (!created) {
      return;
    }
    try {
      await navigator.clipboard.writeText(created.url);
      operationSuccess("Lien copié.");
    } catch {
      operationWarning("Copie impossible : sélectionnez le lien manuellement.");
    }
  };

  const isEnabled = feed?.enabled ?? false;

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h4 className="text-xs font-bold text-ui-text">
          Télécharger un fichier
        </h4>
        <p className="text-[11px] text-ui-textSubtle">
          Une photo de vos échéances ouvertes à importer dans votre calendrier.
          Elle n&apos;est pas mise à jour ensuite.
        </p>
        <Button
          variant="outline"
          onClick={downloadCalendarFile}
          className="text-xs font-semibold flex items-center gap-2"
        >
          <Download className="w-3.5 h-3.5" />
          Télécharger (.ics)
        </Button>
      </section>

      <section className="space-y-2 pt-4 border-t border-ui-separator/60">
        <h4 className="text-xs font-bold text-ui-text">
          S&apos;abonner (mise à jour automatique)
        </h4>
        <p className="text-[11px] text-ui-textSubtle">
          Ajoutez ce lien à Google Agenda, Outlook ou Apple Calendrier : vos
          échéances s&apos;y mettent à jour seules. Ce lien est personnel, ne le
          partagez pas.
        </p>

        {isLoading ? (
          <Spinner className="size-4 text-ui-brand" />
        ) : created ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={created.url}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Lien d'abonnement au calendrier"
                className="text-xs"
              />
              <Button
                variant="outline"
                onClick={handleCopy}
                className="text-xs font-semibold flex items-center gap-1.5 shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                Copier
              </Button>
            </div>
            <a
              href={created.webcalUrl}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ui-brand underline underline-offset-2"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Ouvrir dans mon application de calendrier
            </a>
            <p className="text-[11px] text-amber-700">
              Ce lien ne sera plus affiché après la fermeture de cette fenêtre.
              Copiez-le maintenant.
            </p>
          </div>
        ) : isEnabled ? (
          <div className="space-y-3">
            <p className="text-xs text-emerald-700 font-medium">
              L&apos;abonnement est actif. Pour des raisons de sécurité, le lien
              n&apos;est pas réaffichable.
            </p>
            {isConfirmingRegenerate ? (
              <div className="space-y-2">
                <p className="text-[11px] text-ui-textSubtle">
                  Générer un nouveau lien désactive l&apos;ancien : les
                  calendriers déjà abonnés cesseront de se mettre à jour.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleEnable}
                    disabled={isEnabling}
                    className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold"
                  >
                    {isEnabling ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      "Générer un nouveau lien"
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setIsConfirmingRegenerate(false)}
                    className="text-xs"
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsConfirmingRegenerate(true)}
                  className="text-xs font-semibold"
                >
                  Nouveau lien
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleDisable}
                  disabled={isDisabling}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                >
                  {isDisabling ? (
                    <Spinner className="size-3.5" />
                  ) : (
                    "Désactiver"
                  )}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <Button
            onClick={handleEnable}
            disabled={isEnabling}
            className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold flex items-center gap-2"
          >
            {isEnabling ? (
              <Spinner className="size-3.5" />
            ) : (
              <CalendarPlus className="w-3.5 h-3.5" />
            )}
            Créer mon lien d&apos;abonnement
          </Button>
        )}
      </section>

      <div className="flex justify-end pt-2">
        <Button variant="ghost" onClick={onClose} className="text-xs">
          Fermer
        </Button>
      </div>
    </div>
  );
};

export const CalendarSyncDialog: FC<ICalendarSyncDialog> = ({
  isOpen,
  onClose,
}) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogContent className="sm:max-w-lg bg-white rounded-2xl">
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-ui-text">
          Synchroniser mon calendrier
        </DialogTitle>
        <DialogDescription className="text-xs text-ui-textSubtle">
          Retrouvez vos échéances dans votre agenda habituel.
        </DialogDescription>
      </DialogHeader>

      {isOpen && <DialogBody onClose={onClose} />}
    </DialogContent>
  </Dialog>
);
