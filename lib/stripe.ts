import { loadStripe, Stripe } from "@stripe/stripe-js";

let stripePromise: Promise<Stripe | null> | null = null;

// Stripe.js doit être chargé une seule fois pour toute l'application.
// Retourne null si la clé publique n'est pas configurée.
export const getStripe = (): Promise<Stripe | null> | null => {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

  if (!publishableKey) {
    return null;
  }

  stripePromise ??= loadStripe(publishableKey);
  return stripePromise;
};
