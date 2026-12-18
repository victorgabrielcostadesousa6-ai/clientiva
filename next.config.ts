import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A janela do chat pode ser embutida em qualquer site; o resto do app não.
  async headers() {
    return [
      { source: "/chat/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      { source: "/widget.js", headers: [{ key: "Cache-Control", value: "public, max-age=300" }] },
    ];
  },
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
