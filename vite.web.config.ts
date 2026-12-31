import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// Build estático do Finanças+ para hospedagem em Static Site (ex.: Render).
// Gera out/web com index.html, assets e web-bridge.js. Em produção, o Render
// faz rewrite de /neon-auth/* e /api/* para a Neon Auth e a Neon Function.
export default defineConfig({
  root: resolve(__dirname, "src/renderer"),
  publicDir: resolve(__dirname, "web/static"),
  plugins: [
    react(),
    {
      name: "financas-inject-web-bridge",
      transformIndexHtml(html) {
        return {
          html,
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
    proxy: {
      "/neon-auth": {
        target: "https://ep-autumn-meadow-bnimxtpt.neonauth.c-10.us-east-2.aws.neon.tech",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/neon-auth/, "/neondb/auth"),
      },
      "/api": {
        target: "https://br-floral-silence-bn10haz9-api.compute.c-10.us-east-2.aws.neon.tech",
        changeOrigin: true,
      },
    },
  },
});
