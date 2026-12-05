"use client";

import { FC, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { ScrollText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { apiSlice } from "@/src/store/api/apiSlice";
import { useLogoutMutation } from "@/src/store/api/authApiSlice";
import { useAcceptConsentMutation } from "@/src/store/api/usersApiSlice";
import { operationSuccess } from "@/src/utils/operationsToasts";
import { responseErrorApi } from "@/src/utils/responseErrorApi";

interface ITermsConsentDialog {
  // Version des CGU à accepter (renvoyée par GET /auth/me)
  version?: string;
  onAccepted?: () => void;
}

// Mémorise l'acceptation par utilisateur et par version des CGU: la fenêtre ne
// revient pas à chaque connexion, mais réapparaît si les CGU changent de version.
const acceptanceKey = (userId: string, version?: string) =>
  `terms-accepted:${userId}:${version ?? "current"}`;

const readAcceptance = (userId: string, version?: string): boolean => {
  try {
    return localStorage.getItem(acceptanceKey(userId, version)) === "1";
  } catch {
    return false;
  }
};

const writeAcceptance = (userId: string, version?: string) => {
  try {
    localStorage.setItem(acceptanceKey(userId, version), "1");
  } catch {
    // Stockage indisponible: la fenêtre se fermera quand même pour cette session
  }
};

interface ITermsGate {
  userId: string;
  version?: string;
}

// Affiche les CGU à la première connexion (ou quand leur version change), puis plus jamais
export const TermsGate: FC<ITermsGate> = ({ userId, version }) => {
  const [isAccepted, setIsAccepted] = useState(() =>
    readAcceptance(userId, version),
  );

  if (isAccepted) {
    return null;
  }

  return (
    <TermsConsentDialog
      version={version}
      onAccepted={() => {
        writeAcceptance(userId, version);
        setIsAccepted(true);
      }}
    />
  );
};

// Fenêtre bloquante: tant que les CGU en vigueur ne sont pas acceptées, on ne
// la ferme pas. L'alternative est de se déconnecter.
export const TermsConsentDialog: FC<ITermsConsentDialog> = ({
  version,
  onAccepted,
}) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const [acceptConsent, { isLoading }] = useAcceptConsentMutation();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const [isChecked, setIsChecked] = useState(false);

  const handleAccept = async () => {
    try {
      await acceptConsent().unwrap();
      operationSuccess("Conditions d'utilisation acceptées.");
      onAccepted?.();
    } catch (e) {
      responseErrorApi(e);
    }
  };

  const handleLogout = async () => {
    await logout()
      .unwrap()
      .catch(() => undefined);
    dispatch(apiSlice.util.resetApiState());
    router.replace("/fr/login");
  };

  return (
    <Dialog open onOpenChange={() => undefined}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md bg-white rounded-2xl"
      >
        <DialogHeader>
          <div className="w-12 h-12 rounded-2xl bg-ui-brand/5 text-ui-brand flex items-center justify-center mb-2">
            <ScrollText className="w-6 h-6" />
          </div>
          <DialogTitle className="text-lg font-bold text-ui-text">
            Conditions générales d&apos;utilisation
          </DialogTitle>
          <DialogDescription className="text-xs text-ui-textSubtle">
            Pour utiliser BYCONTRACT, veuillez lire et accepter les conditions
            générales d&apos;utilisation
            {version ? ` (version ${version})` : ""}. Cette étape ne vous sera
            plus demandée, sauf modification des conditions.
          </DialogDescription>
        </DialogHeader>

        <Link
          href="/fr/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-ui-brand underline underline-offset-2"
        >
          Lire les conditions générales d&apos;utilisation
        </Link>

        <label className="flex items-start gap-3 cursor-pointer">
          <Checkbox
            checked={isChecked}
            onCheckedChange={(value) => setIsChecked(value)}
            disabled={isLoading}
            className="mt-0.5 w-4 h-4 cursor-pointer data-checked:bg-ui-brand"
          />
          <span className="text-xs text-ui-text/80">
            J&apos;ai lu et j&apos;accepte les conditions générales
            d&apos;utilisation.
          </span>
        </label>

        <div className="flex items-center justify-between pt-2">
          <Button
            variant="ghost"
            onClick={handleLogout}
            disabled={isLoading || isLoggingOut}
            className="text-xs font-semibold"
          >
            Me déconnecter
          </Button>
          <Button
            onClick={handleAccept}
            disabled={!isChecked || isLoading}
            className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold px-6"
          >
            {isLoading ? (
              <Spinner className="size-4" />
            ) : (
              "Accepter et continuer"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
