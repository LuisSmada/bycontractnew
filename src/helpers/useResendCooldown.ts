"use client";

import { useCallback, useEffect, useState } from "react";

// Délai minimal entre deux envois de code ou de lien par email
export const RESEND_COOLDOWN_SECONDS = 30;

const readEndsAt = (storageKey: string): number => {
  try {
    return Number(sessionStorage.getItem(storageKey)) || 0;
  } catch {
    return 0;
  }
};

// L'échéance est mémorisée dans sessionStorage: recharger la page ou revenir
// en arrière dans le formulaire ne permet pas de contourner le délai.
export const useResendCooldown = (
  storageKey: string,
  seconds: number = RESEND_COOLDOWN_SECONDS,
) => {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const tick = () =>
      setRemaining(
        Math.max(0, Math.ceil((readEndsAt(storageKey) - Date.now()) / 1000)),
      );
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);

    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [storageKey]);

  const start = useCallback(() => {
    try {
      sessionStorage.setItem(storageKey, String(Date.now() + seconds * 1000));
    } catch {
      // Stockage indisponible: le délai reste appliqué tant que la page est ouverte
    }
    setRemaining(seconds);
  }, [storageKey, seconds]);

  return { remaining, start };
};

export const cooldownKey = (purpose: string, email: string): string =>
  `cooldown:${purpose}:${email.trim().toLowerCase()}`;
