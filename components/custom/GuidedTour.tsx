"use client";

import {
  createContext,
  FC,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IGuidedTourStep } from "@/src/model/entities";
import {
  TOUR_ORIGIN_PATH,
  TOUR_STEPS,
  computeCardPosition,
  markTourCompleted,
  shouldAutoStartTour,
  shouldReportTourResult,
} from "@/src/helpers/guidedTour";
import { useUpdateOnboardingTourMutation } from "@/src/store/api/usersApiSlice";
import { EOnboardingTourStatus } from "@/src/types/apiResponseType";

interface IBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface IGuidedTourContext {
  start: () => void;
}

interface IGuidedTourProvider {
  userId: string;
  onboardingStatus: EOnboardingTourStatus | undefined;
  canAutoStart: boolean;
  children: ReactNode;
}

interface ITourOverlay {
  step: IGuidedTourStep;
  index: number;
  total: number;
  pathname: string;
  onNext: () => void;
  onPrevious: () => void;
  onClose: () => void;
}

const SPOTLIGHT_PADDING = 6;
const TARGET_WAIT_MS = 2500;

const GuidedTourContext = createContext<IGuidedTourContext | null>(null);

export const useGuidedTour = (): IGuidedTourContext => {
  const context = useContext(GuidedTourContext);
  if (!context) {
    throw new Error("useGuidedTour doit être utilisé dans GuidedTourProvider");
  }
  return context;
};

const isSameBox = (a: IBox, b: IBox): boolean =>
  a.top === b.top &&
  a.left === b.left &&
  a.width === b.width &&
  a.height === b.height;

const TourOverlay: FC<ITourOverlay> = ({
  step,
  index,
  total,
  pathname,
  onNext,
  onPrevious,
  onClose,
}) => {
  const [box, setBox] = useState<IBox | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [cardSize, setCardSize] = useState({ width: 320, height: 200 });
  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const cardRef = useRef<HTMLDivElement>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  const isOnStepPage = !step.path || pathname === step.path;
  const isLast = index === total - 1;
  const isReady = !step.target || box !== null || timedOut;

  // Suit l'élément ciblé: la page peut encore charger ou changer de mise en page
  useEffect(() => {
    let hasScrolled = false;

    const update = () => {
      setViewport((prev) =>
        prev.width === window.innerWidth && prev.height === window.innerHeight
          ? prev
          : { width: window.innerWidth, height: window.innerHeight },
      );

      const element =
        isOnStepPage && step.target
          ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)
          : null;

      if (!element) {
        setBox((prev) => (prev === null ? prev : null));
        return;
      }

      const rect = element.getBoundingClientRect();
      // Élément masqué (ex. écran trop étroit): rien à mettre en avant
      if (rect.width === 0 && rect.height === 0) {
        setBox((prev) => (prev === null ? prev : null));
        return;
      }

      if (!hasScrolled) {
        element.scrollIntoView({ block: "nearest", inline: "nearest" });
        hasScrolled = true;
      }

      const next = {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
      setBox((prev) => (prev && isSameBox(prev, next) ? prev : next));
    };

    const frame = requestAnimationFrame(update);
    const interval = setInterval(update, 150);
    const timeout = setTimeout(() => setTimedOut(true), TARGET_WAIT_MS);
    window.addEventListener("resize", update);

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(interval);
      clearTimeout(timeout);
      window.removeEventListener("resize", update);
    };
  }, [isOnStepPage, step.target]);

  useEffect(() => {
    const element = cardRef.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(() => {
      setCardSize((prev) =>
        prev.width === element.offsetWidth &&
        prev.height === element.offsetHeight
          ? prev
          : { width: element.offsetWidth, height: element.offsetHeight },
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    nextButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowRight") {
        onNext();
      } else if (event.key === "ArrowLeft" && index > 0) {
        onPrevious();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, onClose, onNext, onPrevious]);

  const spotlight =
    box && step.placement !== "center"
      ? {
          top: box.top - SPOTLIGHT_PADDING,
          left: box.left - SPOTLIGHT_PADDING,
          width: box.width + SPOTLIGHT_PADDING * 2,
          height: box.height + SPOTLIGHT_PADDING * 2,
        }
      : null;

  const position = computeCardPosition(
    spotlight,
    cardSize,
    viewport,
    step.placement,
  );

  return (
    <>
      {/* Bloque les clics sur l'application pendant la visite */}
      <div
        className={
          spotlight
            ? "fixed inset-0 z-100"
            : "fixed inset-0 z-100 bg-[#0a0e1a]/60"
        }
      />
      {spotlight && (
        <div
          className="fixed z-101 rounded-xl border-2 border-ui-brand pointer-events-none transition-all duration-200"
          style={{
            ...spotlight,
            boxShadow: "0 0 0 9999px rgba(10, 14, 26, 0.6)",
          }}
        />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guided-tour-title"
        className="fixed z-102 w-80 max-w-[calc(100vw-24px)] bg-white rounded-2xl border border-ui-separator shadow-2xl p-5 space-y-3 transition-[top,left,opacity] duration-200"
        style={{
          top: position.top,
          left: position.left,
          opacity: isReady ? 1 : 0,
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-ui-brand">
            Étape {index + 1} sur {total}
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: total }, (_, dot) => (
              <span
                key={dot}
                className={
                  dot === index
                    ? "h-1.5 w-4 rounded-full bg-ui-brand"
                    : "h-1.5 w-1.5 rounded-full bg-ui-separator"
                }
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <h2
            id="guided-tour-title"
            className="text-base font-bold text-ui-text font-display"
          >
            {step.title}
          </h2>
          <p className="text-sm text-ui-textSubtle leading-relaxed">
            {step.body}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1">
          {isLast ? (
            <span />
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="text-xs text-ui-textSubtle cursor-pointer"
            >
              Passer la visite
            </Button>
          )}
          <div className="flex items-center gap-2">
            {index > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={onPrevious}
                className="text-xs cursor-pointer"
              >
                Précédent
              </Button>
            )}
            <Button
              ref={nextButtonRef}
              type="button"
              onClick={onNext}
              className="bg-ui-brand hover:bg-ui-brandHover text-white text-xs font-bold cursor-pointer"
            >
              {isLast ? "Terminer" : "Suivant"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export const GuidedTourProvider: FC<IGuidedTourProvider> = ({
  userId,
  onboardingStatus,
  canAutoStart,
  children,
}) => {
  const router = useRouter();
  const [updateOnboardingTour] = useUpdateOnboardingTourMutation();
  const pathname = usePathname();
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const originPath = useRef(TOUR_ORIGIN_PATH);
  const lastOpenedStepId = useRef<string | null>(null);

  const step = stepIndex === null ? null : TOUR_STEPS[stepIndex];

  const start = useCallback(() => {
    originPath.current = pathname;
    lastOpenedStepId.current = null;
    setStepIndex(0);
  }, [pathname]);

  const finish = useCallback(
    (
      result: EOnboardingTourStatus.COMPLETED | EOnboardingTourStatus.SKIPPED,
    ) => {
      markTourCompleted(userId);
      if (
        stepIndex !== null &&
        shouldReportTourResult(onboardingStatus, result)
      ) {
        // Un échec n'est pas bloquant: le suivi local évite de relancer la visite
        updateOnboardingTour({ status: result, lastStep: stepIndex + 1 })
          .unwrap()
          .catch(() => undefined);
      }
      setStepIndex(null);
      lastOpenedStepId.current = null;
      if (pathname !== originPath.current) {
        router.push(originPath.current);
      }
    },
    [
      onboardingStatus,
      pathname,
      router,
      stepIndex,
      updateOnboardingTour,
      userId,
    ],
  );

  const skip = useCallback(
    () => finish(EOnboardingTourStatus.SKIPPED),
    [finish],
  );

  const next = useCallback(() => {
    if (stepIndex === null) {
      return;
    }
    if (stepIndex >= TOUR_STEPS.length - 1) {
      finish(EOnboardingTourStatus.COMPLETED);
    } else {
      setStepIndex(stepIndex + 1);
    }
  }, [finish, stepIndex]);

  const previous = useCallback(() => {
    setStepIndex((current) =>
      current === null ? current : Math.max(0, current - 1),
    );
  }, []);

  // Première connexion: la visite démarre sur le tableau de bord
  useEffect(() => {
    if (
      !canAutoStart ||
      stepIndex !== null ||
      pathname !== TOUR_ORIGIN_PATH ||
      // L'application est masquée sous 768 px: inutile de lancer la visite
      !window.matchMedia("(min-width: 768px)").matches ||
      !shouldAutoStartTour(onboardingStatus, userId)
    ) {
      return;
    }
    const timer = setTimeout(() => {
      originPath.current = TOUR_ORIGIN_PATH;
      setStepIndex(0);
    }, 800);
    return () => clearTimeout(timer);
  }, [canAutoStart, onboardingStatus, pathname, stepIndex, userId]);

  // Une seule ouverture par étape, pour ne pas boucler si la page redirige
  useEffect(() => {
    if (!step?.path || pathname === step.path) {
      return;
    }
    if (lastOpenedStepId.current === step.id) {
      return;
    }
    lastOpenedStepId.current = step.id;
    router.push(step.path);
  }, [pathname, router, step]);

  const value = useMemo(() => ({ start }), [start]);

  return (
    <GuidedTourContext.Provider value={value}>
      {children}
      {step &&
        stepIndex !== null &&
        createPortal(
          <TourOverlay
            key={step.id}
            step={step}
            index={stepIndex}
            total={TOUR_STEPS.length}
            pathname={pathname}
            onNext={next}
            onPrevious={previous}
            onClose={skip}
          />,
          document.body,
        )}
    </GuidedTourContext.Provider>
  );
};
