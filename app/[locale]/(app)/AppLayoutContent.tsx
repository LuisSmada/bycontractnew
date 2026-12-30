"use client";

import { FC, ReactNode, useEffect } from "react";
import { BillingBanner } from "@/components/custom/BillingBanner";
import { LoadingScreen } from "@/components/custom/LoadingScreen";
import { Sidebar } from "@/components/custom/Sidebar";
import { Topbar } from "@/components/custom/Topbar";
import { useGetCurrentUserQuery } from "@/src/store/api/authApiSlice";
import { useAppDispatch } from "@/src/store/reduxHooks";
import { setCurrentUser } from "@/src/store/slices/applicationSlice/applicationSlice";
import { usePathname, useRouter } from "next/navigation";
import { EUserRole } from "@/src/model/entities";
import { useGetSubscriptionStatusQuery } from "@/src/store/api/subscriptionsApiSlice";
import { NavigationGuardProvider } from "@/src/navigation/NavigationGuard";
import { buildLoginUrl } from "@/src/helpers/redirect";
import { endSignOut, isSigningOut } from "@/src/navigation/signOutState";
import { identifyUser } from "@/src/lib/monitoring";
import { isMobileFriendlyPath } from "@/src/helpers/mobileRoutes";
import { cn } from "@/lib/utils";
import { GuidedTourProvider } from "@/components/custom/GuidedTour";
import { SmallScreenNotice } from "@/components/custom/SmallScreenNotice";
import { TermsGate } from "./TermsConsentDialog";

interface IAppLayoutContent {
  children: ReactNode;
}

export const AppLayoutContent: FC<IAppLayoutContent> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();

  const { data: user, isLoading, isError } = useGetCurrentUserQuery();
  const { data: subscriptionData } = useGetSubscriptionStatusQuery();

  const isSuperAdmin = user?.role === EUserRole.SUPER_ADMIN;
  const isMobileFriendly = isMobileFriendlyPath(pathname);

  useEffect(() => {
    // Si la requête s'arrête et qu'elle est en erreur (ex: cookie expiré ou absent)
    // On redirige immédiatement vers la page de connexion
    if (!isLoading && isError) {
      // Après une déconnexion voulue, aucune page n'est mémorisée: un autre compte
      // ne doit pas retrouver celle-ci. Sinon (session expirée, lien d'un email de
      // rappel), on la mémorise pour y revenir après la connexion.
      if (isSigningOut()) {
        router.replace("/fr/login");
        return;
      }
      router.push(
        buildLoginUrl(`${window.location.pathname}${window.location.search}`),
      );
    }
  }, [isLoading, isError, router]);

  // Quitter l'espace connecté termine la déconnexion en cours
  useEffect(() => endSignOut, []);

  useEffect(() => {
    if (user) {
      dispatch(setCurrentUser(user));
    }
  }, [dispatch, user]);

  // Seul l'identifiant technique est transmis au suivi d'erreurs
  const userId = user?.id ?? null;
  useEffect(() => {
    identifyUser(userId);
  }, [userId]);

  // Pendant que le backend vérifie le cookie HttpOnly, on affiche un écran d'attente

  if (isLoading) {
    return (
      <LoadingScreen message="Préparation de votre espace de travail..." />
    );
  }

  if (user) {
    return (
      <NavigationGuardProvider>
        <GuidedTourProvider
          userId={user.id}
          onboardingStatus={user.onboardingTour?.status}
          canAutoStart={!isSuperAdmin && user.termsUpToDate !== false}
        >
          {!isMobileFriendly && <SmallScreenNotice />}
          <div className={cn(!isMobileFriendly && "hidden md:block")}>
            <div className="min-h-screen flex bg-ui-bg flex-col relative overflow-x-hidden">
              <Topbar />
              <Sidebar />

              <div className="flex flex-1 flex-col w-full md:pl-20 pt-14">
                {!isSuperAdmin && subscriptionData && (
                  <BillingBanner subscriptionData={subscriptionData} />
                )}
                <main className="flex-1 w-full">{children}</main>
              </div>
            </div>
          </div>
        </GuidedTourProvider>
        {user.termsUpToDate === false && (
          <TermsGate userId={user.id} version={user.currentTermsVersion} />
        )}
      </NavigationGuardProvider>
    );
  }

  return null;
};
