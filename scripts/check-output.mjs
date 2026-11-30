// Step 3 of the build: tidy SvelteKit's output into plain, self-contained pages,
// then check it. The build fails if anything unexpected is about to be published.
//
// Checks:
//   - the output holds only the expected files (no JavaScript, no data files)
//   - no page contains a <script> tag or a reference to another file on the site
//   - each client's page lists exactly that client's projects, nothing else
// On real boards, failures report counts and positions, never names.

import { readdir, readFile, rm, writeFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";

const DIST = "dist";
const site = JSON.parse(await readFile(".data/site.json", "utf8"));
const problems = [];

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

// --- Tidy --------------------------------------------------------------------
// SvelteKit writes browser JavaScript and per-page data files even though the
// pages never load them (client-side code is turned off). Remove them.
await rm(join(DIST, "_app"), { recursive: true, force: true });
for (const f of await walk(DIST)) {
  if (f.endsWith("__data.json")) await rm(f);
}
for (const f of await walk(DIST)) {
  if (!f.endsWith(".html")) continue;
  const html = await readFile(f, "utf8");
  // CSS is already inlined; drop the leftover link to the (now removed) CSS file.
  await writeFile(f, html.replace(/<link[^>]*_app\/[^>]*>\s*/g, ""));
}
// GitHub Pages serves 404.html for unknown addresses (including old links).
await writeFile(join(DIST, "404.html"), await readFile(join(DIST, "index.html"), "utf8"));

// --- Check: file list ----------------------------------------------------------
const expected = new Set(["index.html", "404.html", "robots.txt", ".nojekyll",
  ...site.clients.map((c) => `${c.code}/index.html`)]);
const actual = (await walk(DIST)).map((f) => relative(DIST, f).split("\\").join("/"));
for (const f of actual) if (!expected.has(f)) problems.push(`unexpected file in output: ${label(f)}`);
for (const f of expected) if (!actual.includes(f)) problems.push(`missing page: ${site.demo ? f : "a client page"}`);

// --- Check: page contents ------------------------------------------------------
// On real boards, hide link codes in messages (they are the client links).
const label = (f) => (site.demo ? f : f.replace(/^[a-z2-7]{20}/, "<code>"));
const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");

for (const f of actual.filter((f) => f.endsWith(".html"))) {
  const html = await readFile(join(DIST, f), "utf8");
  if (/<script/i.test(html)) problems.push(`page contains a script: ${label(f)}`);
  if (/\b(src|href)="(?!https:\/\/fonts\.googleapis\.com|data:)[^"]+"/.test(html)) problems.push(`page links to another file: ${label(f)}`);
  if (!/name="robots" content="noindex/.test(html)) problems.push(`page is missing the noindex tag: ${label(f)}`);
}

for (const [i, c] of site.clients.entries()) {
  const who = site.demo ? c.name : `client #${i + 1}`;
  let html;
  try { html = await readFile(join(DIST, c.code, "index.html"), "utf8"); } catch { continue; } // reported above
  const h1 = decode((html.match(/<h1[^>]*>([\s\S]*?)<span/) || [])[1] || "").trim().replace(/\.$/, "");
  if (h1 !== c.name.replace(/\.$/, "")) problems.push(`page for ${who} shows the wrong client name`);
  const shown = [...html.matchAll(/<h3 class="name blk">([\s\S]*?)<\/h3>/g)].map((m) => decode(m[1]).trim()).sort();
  const want = [...c.active, ...c.completed].map((p) => p.name).sort();
  if (JSON.stringify(shown) !== JSON.stringify(want)) {
    problems.push(`page for ${who} shows ${shown.length} projects, expected ${want.length} (or different ones)`);
  }
}

if (problems.length) {
  console.error("Output check failed:\n- " + problems.join("\n- "));
  process.exit(1);
}
const size = (await Promise.all(actual.map((f) => stat(join(DIST, f))))).reduce((a, s) => a + s.size, 0);
console.log(`Output check passed: ${site.clients.length} client pages, ${actual.length} files, ${(size / 1024).toFixed(0)} KB, no scripts or data files.`);
