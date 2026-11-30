import Link from "next/link";

export const metadata = {
  title: "Conditions générales d'utilisation - BYCONTRACT",
};

// Page publique (hors espace connecté) pour pouvoir être lue avant l'inscription.
// Le contenu juridique doit être fourni et relu par un juriste avant la mise
// en production: les sections ci-dessous sont un squelette à remplacer.
export default function TermsPage() {
  return (
    <main className="min-h-screen bg-ui-bg px-6 py-12">
      <article className="mx-auto max-w-3xl rounded-2xl border border-ui-separator bg-white p-8 shadow-sm space-y-6">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-ui-text">
            Conditions générales d&apos;utilisation
          </h1>
          <p className="text-sm text-ui-textSubtle">BYCONTRACT</p>
        </header>

        <section className="space-y-2 text-sm text-ui-text/80 leading-relaxed">
          <h2 className="text-lg font-bold text-ui-text">1. Objet</h2>
          <p>Texte à compléter.</p>
        </section>

        <section className="space-y-2 text-sm text-ui-text/80 leading-relaxed">
          <h2 className="text-lg font-bold text-ui-text">
            2. Signature électronique
          </h2>
          <p>
            Le service propose une signature électronique simple. Elle ne
            constitue pas une signature électronique qualifiée. Texte à
            compléter.
          </p>
        </section>

        <section className="space-y-2 text-sm text-ui-text/80 leading-relaxed">
          <h2 className="text-lg font-bold text-ui-text">
            3. Données personnelles
          </h2>
          <p>Texte à compléter.</p>
        </section>

        <footer className="pt-4 border-t border-ui-separator/60">
          <Link
            href="/fr/login"
            className="text-sm font-semibold text-ui-brand hover:underline"
          >
            Retour à la connexion
          </Link>
        </footer>
      </article>
    </main>
  );
}
