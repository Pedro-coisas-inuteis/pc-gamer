import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { API_BASE_URL, AUTH_BASE_URL } from "./src/shared/config";

const AUTH_ORIGIN = new URL(AUTH_BASE_URL).origin;
const API_ORIGIN = new URL(API_BASE_URL).origin;

// Build estático do Finanças+ para hospedagem em Static Site (ex.: Render).
// Gera out/web com index.html, assets e web-bridge.js. A ponte chama a Neon Auth
// e a Neon Function diretamente (CORS); por isso o CSP do build web libera as
// duas origens em connect-src.
export default defineConfig({
  root: resolve(__dirname, "src/renderer"),
  publicDir: resolve(__dirname, "web/static"),
  plugins: [
    react(),
    {
      name: "financas-inject-web-bridge",
      transformIndexHtml(html) {
        return {
          html: html.replace(
            "connect-src 'self' ws://localhost:* http://localhost:*",
            `connect-src 'self' ws://localhost:* http://localhost:* ${AUTH_ORIGIN} ${API_ORIGIN}`,
          ),
          tags: [
            {
              tag: "script",
              attrs: { src: "/web-bridge.js" },
              injectTo: "head-prepend",
            },
          ],
        };
      },
    },
  ],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src/renderer/src"),
      "@shared": resolve(__dirname, "src/shared"),
    },
  },
  build: {
    outDir: resolve(__dirname, "out/web"),
    emptyOutDir: true,
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
});
