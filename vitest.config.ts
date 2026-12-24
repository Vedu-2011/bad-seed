import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, "") } }, // same as tsconfig paths, so a test can render a page
  esbuild: { jsx: "automatic" },
  test: { include: ["tests/**/*.test.ts"] },
});
