/// <reference types="vitest/config" />

import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"

/**
 * What the built app may load and call, so a script that finds its way into a
 * page has nowhere to run from and nowhere to send anything. Only the build
 * gets it: the development server injects inline scripts.
 */
function contentSecurityPolicy(): Plugin {
  let apiOrigin = ""

  return {
    name: "coordina-content-security-policy",
    apply: "build",
    configResolved: ({ mode, envDir }) => {
      const { VITE_API_URL } = loadEnv(mode, envDir || __dirname)
      apiOrigin = new URL(VITE_API_URL ?? "http://localhost:5050").origin
    },
    transformIndexHtml: () => [
      {
        tag: "meta",
        injectTo: "head-prepend",
        attrs: {
          "http-equiv": "Content-Security-Policy",
          content: [
            "default-src 'none'",
            "script-src 'self'",
            // React and the editor set style attributes.
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' blob: data:",
            "font-src 'self' data:",
            "media-src 'self'",
            `connect-src 'self' ${apiOrigin}`,
            "manifest-src 'self'",
            "base-uri 'none'",
            "form-action 'self'",
          ].join("; "),
        },
      },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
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
