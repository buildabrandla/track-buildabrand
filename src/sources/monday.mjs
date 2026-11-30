import { BOARD_ID, COLUMNS, GROUP_TO_GATE } from "../config.mjs";

// Reads the Master Order Pipeline from Monday and returns projects in the
// same shape as the sample data. Only the fields the client page needs are
// requested: item name, group, client, target delivery and stage-entered date.
//
// Tested offline against the test board's data shape. Run it once against
// the live API before sending real links (and only from a private repo).

const API = "https://api.monday.com/v2";

const ITEM_FIELDS = `
  id
  name
  group { id title }
  column_values(ids: $cols) { id text value }
`;

const FIRST_PAGE = `
  query ($boardId: [ID!], $cols: [String!]) {
    boards(ids: $boardId) {
      items_page(limit: 500) { cursor items { ${ITEM_FIELDS} } }
    }
  }`;

const NEXT_PAGE = `
  query ($cursor: String!, $cols: [String!]) {
    next_items_page(limit: 500, cursor: $cursor) { cursor items { ${ITEM_FIELDS} } }
  }`;

async function gql(token, query, variables) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: token },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Monday API returned HTTP ${res.status}`);
  const body = await res.json();
  if (body.errors) {
    // Error messages from Monday describe the query, not board data, so they
    // are safe to show in logs.
    throw new Error(`Monday API error: ${body.errors.map((e) => e.message).join("; ")}`);
  }
  return body.data;
}

function gateFor(group) {
  if (GROUP_TO_GATE[group.id]) return GROUP_TO_GATE[group.id];
  const t = group.title.trim().toLowerCase();
  const m = t.match(/^gate\s*(\d+(?:\.5)?)/);
  if (m) return m[1];
  if (t.startsWith("delivered and closed")) return "closed";
  if (t.startsWith("on standby")) return "standby";
  if (t.startsWith("discontinued")) return "discontinued";
  return "unknown";
}

function parseJson(s) {
  try { return s ? JSON.parse(s) : null; } catch { return null; }
}

// "2026-12-01 - 2026-12-03" -> "2026-12-03"; "2026-11-20" -> "2026-11-20"
function lastDate(text) {
  const all = (text || "").match(/\d{4}-\d{2}-\d{2}/g);
  return all ? all[all.length - 1] : null;
}

function toProject(item) {
  const cv = Object.fromEntries(item.column_values.map((c) => [c.id, c]));
  const clientText = cv[COLUMNS.client]?.text || "";
  const timeline = parseJson(cv[COLUMNS.targetDelivery]?.value);
  const entered = parseJson(cv[COLUMNS.stageEntered]?.value);
  return {
    id: item.id,
    name: item.name,
    clients: clientText.split(",").map((s) => s.trim()).filter(Boolean),
    gate: gateFor(item.group),
    targetDelivery: timeline?.to || lastDate(cv[COLUMNS.targetDelivery]?.text),
    stageEntered: entered?.date || lastDate(cv[COLUMNS.stageEntered]?.text),
  };
}

export async function loadMonday({ token, aliasesJson }) {
  if (!token) throw new Error("MONDAY_API_TOKEN is not set.");
  const cols = Object.values(COLUMNS);
  const items = [];

  const first = await gql(token, FIRST_PAGE, { boardId: [BOARD_ID], cols });
  let page = first.boards?.[0]?.items_page;
  if (!page) throw new Error("Board not found, or the token cannot read it.");
  items.push(...page.items);

  while (page.cursor) {
    const next = await gql(token, NEXT_PAGE, { cursor: page.cursor, cols });
    page = next.next_items_page;
    items.push(...page.items);
  }

  // Client name fixes (e.g. "QPSKI" -> "QP Ski") come from a secret, so the
  // client list never appears in the repo.
  const aliases = parseJson(aliasesJson) || {};
  return { projects: items.map(toProject), aliases };
}
