import type { NextConfig } from "next";

// Publié sur https://2moha212.github.io/Claude-CAUDE/pdm-app/ (export statique, aucun serveur).
export const BASE_PATH = "/Claude-CAUDE/pdm-app";

const nextConfig: NextConfig = {
  output: "export",
  basePath: BASE_PATH,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH },
};

export default nextConfig;
