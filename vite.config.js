import { defineConfig } from "vitest/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Relative base so the build works under any GitHub Pages path (/<repo>/)
  base: "./",
  plugins: [tailwindcss()],
  worker: { format: "es" },
  build: { target: "es2022" },
  test: {
    include: ["tests/**/*.test.js"],
    environment: "node",
  },
});
