import { NextResponse } from "next/server";
import puppeteer from "puppeteer";
import { generateHTML } from "@tiptap/html";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import { TextStyle } from "@tiptap/extension-text-style";
import FontFamily from "@tiptap/extension-font-family";
import { ResizableImageBase } from "@/components/custom/ResizableImageBase";
import { TableWithBorders } from "@/components/editor/extensions/TableWithBorders";
import { PageBreak } from "@/components/editor/extensions/PageBreak";
import { Indent } from "@/components/editor/extensions/Indent";
import { createPdfHtml } from "@/src/utils/generatePdfUtils";
import {
  createConcurrencyGate,
  createRateLimiter,
  isAllowedPdfRequest,
  isCrossSiteRequest,
  isTiptapDocument,
  MAX_PDF_BODY_BYTES,
  MAX_PDF_NAME_LENGTH,
  parseHostList,
  sanitizeFileNamePart,
  shouldDisableChromeSandbox,
} from "@/src/server/pdfGuard";
import { getServerSession } from "@/src/server/session";
import { EServerSessionStatus } from "@/src/model/entities";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// 10 PDF par minute et par utilisateur, 2 rendus simultanés par instance
const rateLimiter = createRateLimiter(10, 60_000);
const renderGate = createConcurrencyGate(2);

// Les messages sont affichés tels quels à l'utilisateur
const failure = (
  status: number,
  message: string,
  headers?: Record<string, string>,
) =>
  NextResponse.json(
    { error: message, message },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );

export async function POST(
  request: Request,
  { params }: RouteContext,
): Promise<NextResponse> {
  // 1. Ni appel d'un autre site, ni anonyme: la route lance un navigateur
  if (isCrossSiteRequest(request.headers)) {
    return failure(403, "Requête refusée.");
  }

  const session = await getServerSession(request);
  if (session.status === EServerSessionStatus.UNAVAILABLE) {
    return failure(
      503,
      "Le service est momentanément indisponible. Réessayez dans un instant.",
    );
  }
  if (session.status !== EServerSessionStatus.AUTHENTICATED) {
    return failure(401, "Votre session a expiré. Veuillez vous reconnecter.");
  }

  const limit = rateLimiter.check(session.id);
  if (!limit.allowed) {
    return failure(
      429,
      `Trop de téléchargements. Réessayez dans ${limit.retryAfterSeconds} seconde(s).`,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  // 2. Taille et forme du corps
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_PDF_BODY_BYTES) {
    return failure(413, "Le document est trop volumineux pour être exporté.");
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return failure(400, "La requête est illisible.");
  }
  if (rawBody.length > MAX_PDF_BODY_BYTES) {
    return failure(413, "Le document est trop volumineux pour être exporté.");
  }

  let requestBody: { body?: unknown; name?: unknown };
  try {
    requestBody = JSON.parse(rawBody) as { body?: unknown; name?: unknown };
  } catch {
    return failure(400, "Le corps de la requête n'est pas un JSON valide.");
  }

  const { body: jsonBody, name } = requestBody;
  if (!jsonBody) {
    return failure(422, "Le document ne contient aucun contenu.");
  }
  if (!isTiptapDocument(jsonBody)) {
    return failure(422, "Le contenu du document est invalide.");
  }
  const title =
    typeof name === "string" && name.trim()
      ? name.trim().slice(0, MAX_PDF_NAME_LENGTH)
      : "Document BYCONTRACT";

  const { id: contractId } = await params;

  // 3. Conversion du JSON Tiptap en HTML côté serveur
  let htmlContent: string;
  try {
    htmlContent = generateHTML(jsonBody, [
      StarterKit,
      ResizableImageBase,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Subscript,
      Superscript,
      TableKit.configure({ table: false }),
      TableWithBorders,
      TextStyle, // Obligatoire pour utiliser FontFamily
      FontFamily,
      // Mêmes nœuds que l'éditeur: sans eux, un saut de page rend le document invalide
      PageBreak,
      Indent,
    ]);
  } catch {
    return failure(422, "Le contenu du document est invalide.");
  }

  // Seules les images de ces hôtes sont chargées (API, stockage des images)
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  const allowedHosts = parseHostList(
    apiUrl,
    process.env.PDF_ALLOWED_IMAGE_HOSTS,
  );
  const baseUrl = apiUrl ? new URL(apiUrl).origin : new URL(request.url).origin;

  const fullHtml = createPdfHtml({ baseUrl, htmlContent, title });

  if (!renderGate.tryEnter()) {
    return failure(
      503,
      "Le service est très sollicité. Réessayez dans quelques secondes.",
      { "Retry-After": "5" },
    );
  }

  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;

  try {
    // Le sandbox de Chrome n'est désactivé que si le processus tourne en root
    browser = await puppeteer.launch({
      headless: true,
      args: shouldDisableChromeSandbox()
        ? ["--no-sandbox", "--disable-setuid-sandbox"]
        : [],
    });

    const page = await browser.newPage();
    page.setDefaultTimeout(30_000);

    // Tout ce qui n'est pas du contenu intégré ou une image d'un hôte déclaré est
    // bloqué: pas d'accès au réseau interne ni aux fichiers de la machine
    await page.setRequestInterception(true);
    page.on("request", (interceptedRequest) => {
      if (isAllowedPdfRequest(interceptedRequest.url(), allowedHosts)) {
        void interceptedRequest.continue();
      } else {
        void interceptedRequest.abort("blockedbyclient");
      }
    });

    await page.setContent(fullHtml, {
      waitUntil: "load",
      timeout: 30_000,
    });

    // Attend les polices et les images, au plus 10 secondes
    await page.evaluate(async () => {
      await document.fonts.ready;

      const imagesLoaded = Promise.all(
        Array.from(document.images).map((image) => {
          if (image.complete) {
            return Promise.resolve();
          }

          return new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          });
        }),
      );
      const timeout = new Promise<void>((resolve) => {
        setTimeout(resolve, 10_000);
      });

      await Promise.race([imagesLoaded, timeout]);
    });

    const pdfBytes = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      waitForFonts: true,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="contrat_${sanitizeFileNamePart(contractId)}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Erreur serveur lors de la génération PDF :", error);
    // Le détail de l'erreur reste dans les logs: il n'est jamais renvoyé au client
    return failure(
      500,
      "Le PDF n'a pas pu être généré. Réessayez dans un instant.",
    );
  } finally {
    renderGate.leave();
    await browser?.close();
  }
}
