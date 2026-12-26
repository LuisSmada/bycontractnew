import Image from "next/image";

// Affiché sous 768 px à la place de l'espace connecté
export const SmallScreenNotice = () => (
  <div className="md:hidden min-h-dvh w-full bg-ui-bg flex flex-col items-center justify-center gap-6 px-8 text-center">
    <Image
      src="/svg/BYCONTRACT.svg"
      alt="BYCONTRACT"
      width={160}
      height={160}
      className="w-32 h-auto"
      loading="eager"
    />
    <div className="space-y-2 max-w-sm">
      <h1 className="text-xl font-bold text-ui-text font-display">
        Cet espace nécessite un écran plus large
      </h1>
      <p className="text-sm text-ui-textSubtle leading-relaxed">
        BYCONTRACT s&apos;utilise sur ordinateur ou sur tablette. Rouvrez ce
        lien depuis un écran plus large pour retrouver vos contrats.
      </p>
    </div>
  </div>
);
