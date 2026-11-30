// Builds one static page per client into ./dist.
//
// Environment variables:
//   DATA_SOURCE      "sample" (default) or "monday"
//   LINK_SECRET      key used to make each client's link code (required for monday)
//   MONDAY_API_TOKEN Monday API token (monday only)
//   CLIENT_ALIASES   JSON of client name fixes, e.g. {"QPSKI":"QP Ski"} (monday only)
//   REPO_PRIVATE     set by the workflow; real data is refused unless "true" in CI
//   SITE_URL         base URL used when printing links
//   TIME_ZONE        time zone for dates on the page (default America/Los_Angeles)
//   PRINT_LINKS      "1" to print client links (local runs only, for real data)

import { mkdir, rm, readFile, writeFile, appendFile } from "node:fs/promises";
import { GATE_TO_STAGE, SHOW_CLOSED_FOR_DAYS, stageIndex } from "./stages.mjs";
import { linkCode, normalizeClient } from "./links.mjs";
import { renderClientPage, renderLanding } from "./render.mjs";
import { loadSample } from "./sources/sample.mjs";
import { loadMonday } from "./sources/monday.mjs";
import { BOARD_ID, TEST_BOARD_ID } from "./config.mjs";

const env = process.env;
const source = (env.DATA_SOURCE || "sample").toLowerCase();
const inCI = env.GITHUB_ACTIONS === "true";
const sample = source === "sample";
// The test board holds fictional clients only, so it's treated like sample data:
// allowed in a public repo, links shown in the run summary.
const testBoard = source === "monday" && BOARD_ID === TEST_BOARD_ID;
const demo = sample || testBoard;
const timeZone = env.TIME_ZONE || "America/Los_Angeles";
const siteUrl = (env.SITE_URL || "https://buildabrandla.github.io/track-buildabrand").replace(/\/$/, "");
const OUT = new URL("../dist/", import.meta.url);

function fail(msg) {
  console.error(`Build stopped: ${msg}`);
  process.exit(1);
}

// --- Safety checks -----------------------------------------------------------
if (!["sample", "monday"].includes(source)) fail(`unknown DATA_SOURCE "${source}".`);
if (!demo && inCI && env.REPO_PRIVATE !== "true") {
  fail("only the test board can be built from a public repo. Real client boards need a " +
    "private repo: in a public repo, build logs and the uploaded site bundle can be downloaded by anyone.");
}
if (!demo && !env.LINK_SECRET) fail("LINK_SECRET is not set.");
const secret = env.LINK_SECRET || "sample-demo-secret"; // demo only; real boards require LINK_SECRET

// --- Load --------------------------------------------------------------------
let projects, aliases;
try {
  ({ projects, aliases } = sample
    ? await loadSample()
    : await loadMonday({ token: env.MONDAY_API_TOKEN, aliasesJson: env.CLIENT_ALIASES }));
} catch (e) {
  fail(e.message);
}

const aliasMap = new Map(Object.entries(aliases).map(([from, to]) => [normalizeClient(from), to]));
const canonical = (name) => aliasMap.get(normalizeClient(name)) || name.trim();

const builtAt = new Date();
const today = builtAt.toISOString().slice(0, 10);
const closedCutoff = new Date(builtAt.getTime() - SHOW_CLOSED_FOR_DAYS * 864e5).toISOString().slice(0, 10);

const stats = { projects: projects.length, shown: 0, hidden: 0, noClient: 0, unknownGate: 0 };
const byClient = new Map(); // normalized name -> { name, active: [], completed: [] }

for (const p of projects) {
  if (!p.clients?.length) { stats.noClient++; continue; }
  const mapping = GATE_TO_STAGE[p.gate];
  if (!mapping) {
    if (p.gate === "unknown") stats.unknownGate++;
    stats.hidden++; // On Standby, Discontinued, or an unrecognised group
    continue;
  }
  if (p.gate === "closed" && !(p.stageEntered && p.stageEntered >= closedCutoff)) {
    stats.hidden++; // closed too long ago, or no closed date
    continue;
  }
  const view = { name: p.name, stage: mapping.stage, note: mapping.note || "",
    targetDelivery: p.targetDelivery, stageEntered: p.stageEntered };
  for (const raw of new Set(p.clients.map(canonical))) {
    const key = normalizeClient(raw);
    if (!byClient.has(key)) byClient.set(key, { name: raw, active: [], completed: [] });
    const bucket = byClient.get(key);
    (view.stage === "delivered" ? bucket.completed : bucket.active).push(view);
  }
  stats.shown++;
}

// --- Logo (optional) ---------------------------------------------------------
// Put the logo at public/logo.png to use it; otherwise a text wordmark is shown.
let logo = "";
try {
  const png = await readFile(new URL("../public/logo.png", import.meta.url));
  logo = `data:image/png;base64,${png.toString("base64")}`;
} catch { /* no logo file */ }

// --- Write -------------------------------------------------------------------
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await writeFile(new URL("index.html", OUT), renderLanding({ logo }));
await writeFile(new URL("404.html", OUT), renderLanding({ logo }));
await writeFile(new URL(".nojekyll", OUT), "");
await writeFile(new URL("robots.txt", OUT), "User-agent: *\nDisallow: /\n");
// Cloudflare Pages reads this file: keep every page out of search engines and
// stop the link (which contains the client code) leaking through the Referer header.
await writeFile(new URL("_headers", OUT),
  "/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  Cache-Control: public, max-age=300\n");

const links = [];
for (const c of [...byClient.values()].sort((a, b) => a.name.localeCompare(b.name))) {
  c.active.sort((a, b) => stageIndex(b.stage) - stageIndex(a.stage) || a.name.localeCompare(b.name));
  c.completed.sort((a, b) => (b.stageEntered || "").localeCompare(a.stageEntered || ""));
  const code = linkCode(c.name, secret);
  const dir = new URL(`${code}/`, OUT);
  await mkdir(dir, { recursive: true });
  await writeFile(new URL("index.html", dir),
    renderClientPage({ client: c.name, active: c.active, completed: c.completed, builtAt, timeZone, today, sample: demo, logo }));
  links.push({ client: c.name, url: `${siteUrl}/${code}/`, active: c.active.length, completed: c.completed.length });
}

// --- Report ------------------------------------------------------------------
// Real-data builds log counts only: no client names, project names or links.
console.log(`Source: ${source}${testBoard ? " (test board)" : ""}. Clients: ${links.length}. Projects shown: ${stats.shown}, ` +
  `hidden: ${stats.hidden}, no client set: ${stats.noClient}, unrecognised group: ${stats.unknownGate}.`);

const showLinks = demo || (env.PRINT_LINKS === "1" && !inCI);
if (showLinks) {
  console.log("");
  for (const l of links) console.log(`${l.client.padEnd(24)} ${l.url}`);
  if (demo && env.GITHUB_STEP_SUMMARY) {
    const rows = links.map((l) => `| ${l.client} | ${l.active} | ${l.completed} | ${l.url} |`).join("\n");
    await appendFile(env.GITHUB_STEP_SUMMARY,
      `### ${testBoard ? "Test board" : "Sample"} client links\n\n| Client | In progress | Completed | Link |\n|---|---|---|---|\n${rows}\n`);
  }
}
