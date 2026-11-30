import { readSite } from "#lib/server/site.js";

// Only the logo is shared across pages. Client data is loaded per page.
export function load() {
  return { logo: readSite().logo };
}
