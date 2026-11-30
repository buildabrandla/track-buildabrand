import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Reads the file written by scripts/prepare-data.mjs. Server-only: it runs at
// build time, so this file never reaches a browser.
let cache;
export function readSite() {
  if (!cache) {
    try {
      cache = JSON.parse(readFileSync(resolve(".data/site.json"), "utf8"));
    } catch {
      throw new Error("Missing .data/site.json. Run `npm run data` (or `npm run build`) first.");
    }
  }
  return cache;
}
