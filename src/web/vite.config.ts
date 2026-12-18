/// <reference types="vitest/config" />

import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    // The contrast test reads the real tokens; other stylesheets stay empty.
    css: { include: [/styles\/tokens\.css/] },
    exclude: ["e2e/**", "node_modules/**", "dist/**"],
    setupFiles: "./src/setup-tests.ts",
  },
})
