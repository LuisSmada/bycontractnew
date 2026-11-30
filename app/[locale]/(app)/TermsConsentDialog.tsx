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
}

// Fenêtre bloquante: tant que les CGU en vigueur ne sont pas acceptées, on ne
// la ferme pas. L'alternative est de se déconnecter.
export const TermsConsentDialog: FC<ITermsConsentDialog> = ({ version }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const [acceptConsent, { isLoading }] = useAcceptConsentMutation();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const [isChecked, setIsChecked] = useState(false);

  const handleAccept = async () => {
    try {
      await acceptConsent().unwrap();
      operationSuccess("Conditions d'utilisation acceptées.");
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
            Conditions d&apos;utilisation mises à jour
          </DialogTitle>
          <DialogDescription className="text-xs text-ui-textSubtle">
            Pour continuer à utiliser BYCONTRACT, veuillez lire et accepter les
            conditions générales d&apos;utilisation
            {version ? ` (version ${version})` : ""}.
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
