import Link from "next/link";

export const metadata = {
  title: "Page introuvable - BYCONTRACT",
};

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center bg-ui-bg">
      <p className="text-sm font-bold text-ui-brand">Erreur 404</p>
      <h1 className="text-2xl font-bold text-ui-text">Page introuvable</h1>
      <p className="text-sm text-ui-textSubtle max-w-md leading-relaxed">
        La page demandée n&apos;existe pas ou a été déplacée.
      </p>
      <Link
        href="/fr/dashboard"
        className="px-5 py-2.5 bg-ui-brand hover:bg-ui-brandHover text-white rounded-xl text-sm font-bold"
      >
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
