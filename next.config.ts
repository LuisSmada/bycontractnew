import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les liens des emails de rappel n'ont pas de préfixe de langue: /deadlines/{id}
  // (avec ?action=letter ou ?action=done, conservés par la redirection).
  async redirects() {
    return [
      {
        source: "/deadlines/:id",
        destination: "/fr/deadlines/:id",
        permanent: false,
      },
      {
        source: "/deadlines",
        destination: "/fr/deadlines",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
