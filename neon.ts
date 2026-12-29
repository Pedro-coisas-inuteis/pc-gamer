import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  functions: {
    api: {
      name: "Finanças+ API",
      source: "server/index.ts",
    },
  },
});
