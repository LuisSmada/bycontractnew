"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { apiSlice } from "@/src/store/api/apiSlice";
import { useLogoutMutation } from "@/src/store/api/authApiSlice";
import { useAppDispatch } from "@/src/store/reduxHooks";
import { beginSignOut, endSignOut } from "@/src/navigation/signOutState";

interface ISignOutOptions {
  // L'échec de l'appel serveur est sans importance (compte supprimé, par exemple)
  ignoreFailure?: boolean;
}

// Déconnexion volontaire: vide le cache et renvoie vers la connexion, sans
// adresse de retour (un autre compte ne doit pas retrouver cette page).
export const useSignOut = (): {
  signOut: (options?: ISignOutOptions) => Promise<void>;
  isLoading: boolean;
} => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [logout, { isLoading }] = useLogoutMutation();

  const signOut = useCallback(
    async ({ ignoreFailure = false }: ISignOutOptions = {}) => {
      beginSignOut();
      try {
        await logout().unwrap();
      } catch (error) {
        if (!ignoreFailure) {
          endSignOut();
          throw error;
        }
      }
      dispatch(apiSlice.util.resetApiState());
      router.replace("/fr/login");
    },
    [dispatch, logout, router],
  );

  return { signOut, isLoading };
};
