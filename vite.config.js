import { sveltekit } from "@sveltejs/kit/vite";
import adapter from "@sveltejs/adapter-static";
import { defineConfig } from "vite";

// The site lives at https://buildabrandla.github.io/track-buildabrand/
// Set BASE_PATH="" to serve from a domain root (e.g. a custom domain).
const base = process.env.BASE_PATH ?? "/track-buildabrand";

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter({ pages: "dist", assets: "dist", strict: true }),
      paths: { base },
      // Put all CSS inside each page so every page is one self-contained file.
      inlineStyleThreshold: 1_000_000,
      prerender: { handleHttpError: "fail" },
    }),
  ],
});
