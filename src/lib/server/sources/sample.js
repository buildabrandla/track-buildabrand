import { readFile } from "node:fs/promises";

// Loads the fictional demo projects. Returns { projects, aliases }.
export async function loadSample() {
  const url = new URL("../../../../data/sample-projects.json", import.meta.url);
  const data = JSON.parse(await readFile(url, "utf8"));
  return { projects: data.projects, aliases: data.aliases || {} };
}
