import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    include: ["tests/**/*.{ts,tsx}"],
    exclude: ["**/node_modules/**", "tests/**/helpers/**"],
    setupFiles: ["./vitest.setup.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
