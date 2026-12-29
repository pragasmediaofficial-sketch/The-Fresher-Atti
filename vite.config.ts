import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig(({ command, isPreview }) => ({
  server: {
    port: 8080,
  },
  resolve: {
    tsconfigPaths: true,
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
    }),
    // Auto-detects Vercel, Netlify, Cloudflare, or Node during production builds & previews.
    // Leave off during `vite dev` so TanStack Start's own dev server handles SSR & /api/* routes directly.
    ...(command === "build" || isPreview ? [nitro()] : []),
    viteReact(),
  ],
}));
