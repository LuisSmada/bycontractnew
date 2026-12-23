import { EServerSessionStatus } from "../model/entities";

// Vérification de la session côté serveur Next: on demande au backend si le
// cookie de l'utilisateur est valide (GET /auth/me). Le cookie doit donc être
// envoyé à ce serveur: en production, il doit couvrir le domaine du front.

type TServerSession =
  | { status: EServerSessionStatus.AUTHENTICATED; id: string }
  | { status: EServerSessionStatus.UNAUTHENTICATED }
  | { status: EServerSessionStatus.UNAVAILABLE };

const SESSION_CHECK_TIMEOUT_MS = 5000;

export const getServerSession = async (
  request: Request,
): Promise<TServerSession> => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  const cookie = request.headers.get("cookie");

  if (!cookie) {
    return { status: EServerSessionStatus.UNAUTHENTICATED };
  }
  if (!apiUrl) {
    return { status: EServerSessionStatus.UNAVAILABLE };
  }

  try {
    const response = await fetch(`${apiUrl}/auth/me`, {
      headers: { cookie, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(SESSION_CHECK_TIMEOUT_MS),
    });

    if (response.status >= 500) {
      return { status: EServerSessionStatus.UNAVAILABLE };
    }
    if (!response.ok) {
      return { status: EServerSessionStatus.UNAUTHENTICATED };
    }

    const user = (await response.json()) as { id?: string | number };
    return user.id !== undefined && user.id !== null
      ? { status: EServerSessionStatus.AUTHENTICATED, id: String(user.id) }
      : { status: EServerSessionStatus.UNAUTHENTICATED };
  } catch {
    return { status: EServerSessionStatus.UNAVAILABLE };
  }
};
