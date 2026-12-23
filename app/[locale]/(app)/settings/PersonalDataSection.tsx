"use client";

import { FC } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetConsentQuery } from "@/src/store/api/usersApiSlice";
import { sanitizeDate } from "@/src/helpers/generic";
import { downloadMyData } from "@/src/utils/downloadFiles";

// Droit d'accès et de portabilité (RGPD): export des données et consentement CGU
export const PersonalDataSection: FC = () => {
  const { data: consent } = useGetConsentQuery();

  return (
    <div className="mt-10 pt-6 border-t border-ui-separator/60 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-ui-text">Mes données</h3>
          <p className="text-xs text-ui-textSubtle mt-1">
            Téléchargez une copie de vos données personnelles au format JSON.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={downloadMyData}
          className="text-xs font-semibold flex items-center gap-2 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Télécharger mes données
        </Button>
      </div>

      <p className="text-xs text-ui-textSubtle">
        <Link
          href="/fr/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="text-ui-brand underline underline-offset-2"
        >
          Politique de confidentialité
        </Link>{" "}
        ·{" "}
        <Link
          href="/fr/legal-notice"
          target="_blank"
          rel="noopener noreferrer"
          className="text-ui-brand underline underline-offset-2"
        >
          Mentions légales
        </Link>
      </p>

      {consent && (
        <p className="text-xs text-ui-textSubtle">
          {consent.termsAcceptedAt
            ? `Conditions générales d'utilisation acceptées le ${sanitizeDate(consent.termsAcceptedAt)}${consent.termsVersion ? ` (version ${consent.termsVersion})` : ""}. `
            : ""}
          <Link
            href="/fr/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-ui-brand underline underline-offset-2"
          >
            Lire les conditions
          </Link>
          {consent.upToDate ? "" : " (nouvelle version à accepter)"}
        </p>
      )}
    </div>
  );
};
