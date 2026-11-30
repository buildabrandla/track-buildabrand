// Step 1 of the build: load projects, apply the client-facing rules, and write
// .data/site.json. SvelteKit then turns that file into one page per client.
//
// Environment variables:
//   DATA_SOURCE          "sample" (default) or "monday"
//   MONDAY_BOARD_ID      board to read (default: the test board)
//   MONDAY_API_TOKEN     Monday API token (monday only)
//   LINK_SECRET          key used to make each client's link code (required for real boards)
//   CLIENT_ALIASES       JSON of client name fixes, e.g. {"QPSKI":"QP Ski"}
//   CLIENT_LINK_VERSIONS JSON of per-client link versions, e.g. {"QP Ski":2}
//   REPO_PRIVATE         set by the workflow; real boards are refused unless "true" in CI
//   SITE_URL             base URL used when printing links
//   TIME_ZONE            time zone for dates on the page (default America/Los_Angeles)
//   PRINT_LINKS          "1" to print client links (local runs only, for real boards)

import { mkdir, readFile, writeFile, appendFile } from "node:fs/promises";
import { GATE_TO_STAGE, SHOW_CLOSED_FOR_DAYS, stageIndex } from "../src/lib/stages.js";
import { linkCode, normalizeClient } from "../src/lib/server/links.js";
import { loadSample } from "../src/lib/server/sources/sample.js";
import { loadMonday } from "../src/lib/server/sources/monday.js";
import { BOARD_ID, TEST_BOARD_ID } from "../src/lib/server/config.js";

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
const OUT_DIR = new URL("../.data/", import.meta.url);

function fail(msg) {
  console.error(`Build stopped: ${msg}`);
  process.exit(1);
}

function parseJsonEnv(name) {
  if (!env[name]) return {};
  try {
    const v = JSON.parse(env[name]);
    if (v && typeof v === "object" && !Array.isArray(v)) return v;
  } catch { /* fall through */ }
  // Never echo the value: it holds client names.
  fail(`${name} is not valid JSON. Expected something like {"Client name": "value"}.`);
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

const versions = new Map(
  Object.entries(parseJsonEnv("CLIENT_LINK_VERSIONS")).map(([name, v]) => [normalizeClient(canonical(name)), Number(v)]),
);
for (const v of versions.values()) {
  if (!Number.isInteger(v) || v < 1) fail("CLIENT_LINK_VERSIONS values must be whole numbers, 1 or higher.");
}

const builtAt = new Date();
const today = builtAt.toISOString().slice(0, 10);
const closedCutoff = new Date(builtAt.getTime() - SHOW_CLOSED_FOR_DAYS * 864e5).toISOString().slice(0, 10);

const stats = { shown: 0, hidden: 0, noClient: 0, unknownGate: 0 };
const byClient = new Map(); // normalized name -> { name, active: [], completed: [] }

function bucketFor(rawName) {
  const name = canonical(rawName);
  const key = normalizeClient(name);
  if (!byClient.has(key)) byClient.set(key, { key, name, active: [], completed: [] });
  return byClient.get(key);
}

for (const p of projects) {
  if (!p.clients?.length) { stats.noClient++; continue; }
  // Every client on the board gets a page, even if nothing on it is visible,
  // so their link shows "No orders in progress" instead of looking broken.
  const buckets = [...new Set(p.clients.map(bucketFor))];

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
  const view = {
    name: p.name,
    stage: mapping.stage,
    note: mapping.note || "",
    targetDelivery: p.targetDelivery || null,
    stageEntered: p.stageEntered || null,
  };
  for (const b of buckets) (view.stage === "delivered" ? b.completed : b.active).push(view);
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
const clients = [...byClient.values()]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((c) => {
    c.active.sort((a, b) => stageIndex(b.stage) - stageIndex(a.stage) || a.name.localeCompare(b.name));
    c.completed.sort((a, b) => (b.stageEntered || "").localeCompare(a.stageEntered || ""));
    const code = linkCode(c.name, secret, versions.get(c.key) || 1);
    return { code, name: c.name, active: c.active, completed: c.completed };
  });

const codes = new Set(clients.map((c) => c.code));
if (codes.size !== clients.length) fail("two clients ended up with the same link code.");

await mkdir(OUT_DIR, { recursive: true });
await writeFile(new URL("site.json", OUT_DIR), JSON.stringify({
  builtAt: builtAt.toISOString(), today, timeZone, demo, logo, clients,
}));

// --- Report ------------------------------------------------------------------
// Real-board builds log counts only: no client names, project names or links.
const empty = clients.filter((c) => !c.active.length && !c.completed.length).length;
console.log(`Source: ${source}${testBoard ? " (test board)" : ""}. Clients: ${clients.length} ` +
  `(${empty} with nothing to show). Projects shown: ${stats.shown}, hidden: ${stats.hidden}, ` +
  `no client set: ${stats.noClient}, unrecognised group: ${stats.unknownGate}.`);

const showLinks = demo || (env.PRINT_LINKS === "1" && !inCI);
if (showLinks) {
  const links = clients.map((c) => ({ client: c.name, url: `${siteUrl}/${c.code}/`, active: c.active.length, completed: c.completed.length }));
  console.log("");
  for (const l of links) console.log(`${l.client.padEnd(26)} ${l.url}`);
  if (demo && env.GITHUB_STEP_SUMMARY) {
    const rows = links.map((l) => `| ${l.client} | ${l.active} | ${l.completed} | ${l.url} |`).join("\n");
    await appendFile(env.GITHUB_STEP_SUMMARY,
      `### ${testBoard ? "Test board" : "Sample"} client links\n\n| Client | In progress | Completed | Link |\n|---|---|---|---|\n${rows}\n`);
  }
}
