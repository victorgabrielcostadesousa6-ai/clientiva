import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A janela do chat pode ser embutida em qualquer site; o resto do app não.
  async headers() {
    return [
      { source: "/chat/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      { source: "/widget.js", headers: [{ key: "Cache-Control", value: "public, max-age=300" }] },
    ];
  },
  // Guarda as páginas já visitadas por 30 s no aparelho: voltar a uma tela é instantâneo (ações de salvar já limpam esse cache)
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
