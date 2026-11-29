"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useRouter } from "next/navigation";

// Appelé quand une navigation est bloquée: `proceed` exécute la navigation
// demandée (à appeler si l'utilisateur choisit de quitter).
type TBlockedHandler = (proceed: () => void) => void;

interface IGuard {
  isDirty: boolean;
  onBlocked: TBlockedHandler;
}

interface INavigationGuardContext {
  setGuard: (guard: IGuard | null) => void;
  runGuarded: (navigate: () => void) => void;
}

const NavigationGuardContext = createContext<INavigationGuardContext | null>(
  null,
);

const hasModifierKey = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

export const NavigationGuardProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const router = useRouter();
  const guardRef = useRef<IGuard | null>(null);

  const setGuard = useCallback((guard: IGuard | null) => {
    guardRef.current = guard;
  }, []);

  const runGuarded = useCallback((navigate: () => void) => {
    const guard = guardRef.current;
    if (guard?.isDirty) {
      guard.onBlocked(navigate);
      return;
    }
    navigate();
  }, []);

  useEffect(() => {
    // Liens <a>/<Link> internes: interceptés avant le routeur de Next
    const handleClick = (event: MouseEvent) => {
      const guard = guardRef.current;
      if (
        !guard?.isDirty ||
        event.defaultPrevented ||
        event.button !== 0 ||
        hasModifierKey(event)
      ) {
        return;
      }

      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }
      if (
        (anchor.target && anchor.target !== "_self") ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      const url = new URL(anchor.href, window.location.href);
      const isSamePage =
        url.pathname === window.location.pathname &&
        url.search === window.location.search;
      if (url.origin !== window.location.origin || isSamePage) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      guard.onBlocked(() =>
        router.push(`${url.pathname}${url.search}${url.hash}`),
      );
    };

    // Fermeture de l'onglet, rechargement, navigation vers un site externe
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (guardRef.current?.isDirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [router]);

  const value = useMemo(
    () => ({ setGuard, runGuarded }),
    [setGuard, runGuarded],
  );

  return (
    <NavigationGuardContext.Provider value={value}>
      {children}
    </NavigationGuardContext.Provider>
  );
};

// Enregistre un garde tant que le composant est monté: s'il y a des
// modifications, la navigation est suspendue et `onBlocked` décide de la suite.
export const useNavigationGuard = (
  isDirty: boolean,
  onBlocked: TBlockedHandler,
) => {
  const context = useContext(NavigationGuardContext);
  const onBlockedRef = useRef(onBlocked);

  useEffect(() => {
    onBlockedRef.current = onBlocked;
  });

  useEffect(() => {
    context?.setGuard({
      isDirty,
      onBlocked: (proceed) => onBlockedRef.current(proceed),
    });
    return () => context?.setGuard(null);
  }, [context, isDirty]);
};

// Remplace useRouter() pour les navigations déclenchées par l'interface
// (sidebar, menus, bouton retour): elles passent par le garde.
export const useGuardedRouter = () => {
  const router = useRouter();
  const context = useContext(NavigationGuardContext);

  return useMemo(() => {
    const guarded = (navigate: () => void) =>
      context ? context.runGuarded(navigate) : navigate();

    return {
      push: (href: string) => guarded(() => router.push(href)),
      replace: (href: string) => guarded(() => router.replace(href)),
      back: () => guarded(() => router.back()),
    };
  }, [router, context]);
};
