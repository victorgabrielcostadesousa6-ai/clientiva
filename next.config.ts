import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A janela do chat pode ser embutida em qualquer site; o resto do app não.
  async headers() {
    const seguranca = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    ];
    return [
      // Todo o app: ninguém o embute em outro site; formulários e base só do próprio endereço
      { source: "/:path((?!chat).*)", headers: [...seguranca, { key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" }] },
      { source: "/chat/:path*", headers: seguranca },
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
