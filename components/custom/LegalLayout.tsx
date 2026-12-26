import { FC, Fragment, ReactNode } from "react";
import Link from "next/link";
import { LEGAL } from "@/src/config/legal";
import { splitPlaceholders } from "@/src/helpers/legalText";

interface ILegalSection {
  title: string;
  // Une chaîne = un paragraphe, un tableau = une liste à puces
  blocks: (string | string[])[];
}

interface ILegalLayout {
  title: string;
  sections: ILegalSection[];
}

// Les champs « [À compléter : ... ] » sont surlignés pour ne pas être oubliés
const renderText = (text: string): ReactNode =>
  splitPlaceholders(text).map((part, index) =>
    part.isPlaceholder ? (
      <mark
        key={index}
        className="rounded bg-amber-100 px-1 text-amber-900 font-medium"
      >
        {part.text}
      </mark>
    ) : (
      <Fragment key={index}>{part.text}</Fragment>
    ),
  );

const LEGAL_LINKS = [
  { href: "/fr/terms", label: "Conditions d'utilisation" },
  { href: "/fr/privacy", label: "Politique de confidentialité" },
  { href: "/fr/legal-notice", label: "Mentions légales" },
];

// Page publique (hors espace connecté) pour pouvoir être lue avant l'inscription
export const LegalLayout: FC<ILegalLayout> = ({ title, sections }) => (
  <main className="min-h-screen bg-ui-bg px-4 py-8 sm:px-6 sm:py-12">
    <article className="mx-auto max-w-3xl rounded-2xl border border-ui-separator bg-white p-5 sm:p-8 shadow-sm space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-ui-text">
          {title}
        </h1>
        <p className="text-sm text-ui-textSubtle">
          {LEGAL.productName} · Dernière mise à jour : {LEGAL.lastUpdated}
        </p>
      </header>

      {LEGAL.isDraft && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 leading-relaxed">
          Document en cours de rédaction : les mentions surlignées doivent être
          complétées avant la mise en ligne.
        </p>
      )}

      {sections.map((section) => (
        <section
          key={section.title}
          className="space-y-2 text-sm text-ui-text/80 leading-relaxed"
        >
          <h2 className="text-lg font-bold text-ui-text">{section.title}</h2>
          {section.blocks.map((block, index) =>
            Array.isArray(block) ? (
              <ul key={index} className="list-disc pl-5 space-y-1">
                {block.map((item) => (
                  <li key={item}>{renderText(item)}</li>
                ))}
              </ul>
            ) : (
              <p key={index}>{renderText(block)}</p>
            ),
          )}
        </section>
      ))}

      <footer className="pt-4 border-t border-ui-separator/60 flex flex-wrap items-center gap-x-5 gap-y-2">
        {LEGAL_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-sm font-semibold text-ui-brand hover:underline"
          >
            {link.label}
          </Link>
        ))}
        <Link
          href="/fr/login"
          className="text-sm font-semibold text-ui-textSubtle hover:underline ml-auto"
        >
          Retour à la connexion
        </Link>
      </footer>
    </article>
  </main>
);
