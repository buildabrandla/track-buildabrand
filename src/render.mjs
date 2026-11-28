import { STAGES, stageIndex } from "./stages.mjs";

// Look and feel follows the Build A Brand instant-quote page:
// #F9F9F9 ground, #0F1113 ink, #21C5FF cyan, #3F5064 slate; Arial Black caps
// headings, Arial body; phone-first single column; automatic dark mode.

// Every value from the data is escaped before it goes into the HTML.
export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fmtDate(iso, timeZone) {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone });
}

function fmtDateTime(d, timeZone) {
  return d.toLocaleString("en-US", {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short",
  });
}

const CSS = `
:root{color-scheme:light dark;--bg:light-dark(#f9f9f9,#0f1113);--card:light-dark(#fff,#1a1f26);
  --ink:light-dark(#0f1113,#f4f6f8);--mut:light-dark(#4f5d6e,#a7b2c0);--line:light-dark(#dcdfe4,#2c333d);
  --slate:#3f5064;--cy:#21c5ff;--cyt:light-dark(#007fb0,#21c5ff);--zone:light-dark(#eef9ff,#16222c);
  --todo:light-dark(#c9ced6,#3a424d)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Arial,Helvetica,sans-serif;overflow-x:clip}
.blk{font-family:"Arial Black","Archivo Black",Arial,sans-serif;font-weight:900;text-transform:uppercase}
.wrap{max-width:760px;margin:0 auto;padding:20px max(5vw,16px) 60px}
.logo{height:40px;width:auto;display:block}
.word{font:900 18px "Arial Black","Archivo Black",Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em}
.word span{color:var(--cy)}
@media (prefers-color-scheme:dark){.logo{filter:invert(1)}}
.pill{display:inline-block;background:var(--cy);color:#0f1113;font:700 12px Arial,sans-serif;text-transform:uppercase;
  letter-spacing:.04em;padding:5px 12px;border-radius:999px;white-space:nowrap}
h1{margin:14px 0 6px;font-size:clamp(34px,7vw,52px);line-height:1;overflow-wrap:anywhere}
h1 span{color:var(--cy)}
.lead{color:var(--mut);margin:0 0 6px;max-width:56ch}
.glance{background:var(--slate);color:#fff;border-radius:12px;padding:16px 18px;margin-top:18px;
  display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px}
.glance div{font-size:13px;color:#c9d3de}
.glance b{display:block;font:900 32px/1.05 "Arial Black","Archivo Black",sans-serif;color:#fff}
h2{font-size:18px;margin:30px 0 12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px;margin-bottom:14px}
.top{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.name{font-size:17px;margin:0;line-height:1.2;flex:1 1 220px}
.note{font-size:14px;border-radius:8px;padding:8px 10px;margin-top:12px;background:var(--zone);color:var(--ink)}
.steps{list-style:none;margin:18px 0 0;padding:0;display:grid;grid-template-columns:repeat(${STAGES.length},1fr);counter-reset:s}
.steps li{counter-increment:s;position:relative;text-align:center;font-size:12px;line-height:1.2;color:var(--mut);padding:0 2px}
.steps li::before{content:counter(s);position:relative;z-index:1;display:block;width:30px;height:30px;margin:0 auto 8px;
  border-radius:50%;background:var(--card);border:2px solid var(--todo);color:var(--mut);
  font:900 13px/26px "Arial Black","Archivo Black",sans-serif}
.steps li::after{content:"";position:absolute;top:14px;left:calc(-50% + 17px);width:calc(100% - 34px);height:2px;background:var(--todo)}
.steps li:first-child::after{display:none}
.steps li.done::before{content:"\\2713";background:#0f1113;border-color:#0f1113;color:var(--cy)}
.steps li.done::after,.steps li.current::after{background:var(--ink)}
.steps li.current::before{background:var(--cy);border-color:var(--cy);color:#0f1113;box-shadow:0 0 0 4px var(--zone)}
.steps li.current{color:var(--ink);font-weight:700}
@media (prefers-color-scheme:dark){.steps li.done::before{background:var(--cy);border-color:var(--cy);color:#0f1113}}
.date{background:#0f1113;color:#fff;border-radius:10px;padding:12px 14px;margin-top:16px}
.date div{font-size:13px;color:#c9d3de}
.date b{display:block;font:900 22px/1.15 "Arial Black","Archivo Black",sans-serif;color:var(--cy)}
.empty{background:var(--card);border:1px dashed var(--line);border-radius:12px;padding:18px;color:var(--mut)}
.banner{background:light-dark(#fde7e7,#33171a);color:light-dark(#9b1c22,#ff9a9e);border-radius:8px;padding:8px 12px;
  font-size:14px;font-weight:700;margin-top:12px}
.fine{color:var(--mut);font-size:13px;margin-top:28px;border-top:1px solid var(--line);padding-top:14px}
@media (prefers-color-scheme:dark){.date{border:1px solid var(--line)}}
@media (max-width:480px){.steps li{font-size:10px;letter-spacing:-.01em;padding:0 3px}.steps li.current{font-weight:400}.steps li::before{width:26px;height:26px;line-height:22px;font-size:12px}
  .steps li::after{top:12px;left:calc(-50% + 15px);width:calc(100% - 30px)}}
`;

function head(title) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>`;
}

// logo is a data: URI (inlined so it works at any page depth) or "".
function brandHtml(logo) {
  return logo
    ? `<img class="logo" src="${logo}" alt="Build A Brand">`
    : `<div class="word" aria-label="Build A Brand">Build A <span>Brand</span></div>`;
}

function stepsHtml(current, delivered) {
  return `<ol class="steps" aria-label="Project progress">${STAGES.map((s, i) => {
    const cls = delivered || i < current ? "done" : i === current ? "current" : "";
    const aria = i === current ? ' aria-current="step"' : "";
    return `<li class="${cls}"${aria}>${esc(s.label)}</li>`;
  }).join("")}</ol>`;
}

function cardHtml(p, { timeZone, today }) {
  const idx = stageIndex(p.stage);
  const delivered = p.stage === "delivered";
  // A target date that has already passed is hidden rather than shown as missed.
  const showDate = !delivered && p.targetDelivery && p.targetDelivery >= today;
  return `<article class="card">
  <div class="top"><h3 class="name blk">${esc(p.name)}</h3><span class="pill">${esc(STAGES[idx].label)}</span></div>
  ${p.note ? `<div class="note">${esc(p.note)}</div>` : ""}
  ${stepsHtml(idx, delivered)}
  ${showDate ? `<div class="date"><div>Target delivery</div><b>${esc(fmtDate(p.targetDelivery, timeZone))}</b></div>` : ""}
</article>`;
}

export function renderClientPage({ client, active, completed, builtAt, timeZone, today, sample, logo }) {
  const opts = { timeZone, today };
  const inProd = active.filter((p) => p.stage === "production").length;
  const shipping = active.filter((p) => p.stage === "shipping").length;
  const activeHtml = active.length
    ? active.map((p) => cardHtml(p, opts)).join("\n")
    : `<div class="empty">No orders in progress right now.</div>`;
  const completedHtml = completed.length
    ? `<h2 class="blk">Recently delivered</h2>\n${completed.map((p) => cardHtml(p, opts)).join("\n")}`
    : "";
  return `${head(`${client} · Build A Brand project tracker`)}
<body>
<main class="wrap">
  ${brandHtml(logo)}
  <div style="margin-top:14px"><span class="pill">Project tracker</span></div>
  <h1 class="blk">${esc(client)}${/[.!?]$/.test(client) ? "" : "."} <span>Your orders.</span></h1>
  <p class="lead">Here's where every order stands. Updated ${esc(fmtDateTime(builtAt, timeZone))}.</p>
  ${sample ? `<div class="banner">Sample data for review. Not a real client.</div>` : ""}
  <section class="glance" aria-label="At a glance">
    <div><b>${active.length}</b>In progress</div>
    <div><b>${inProd}</b>In production</div>
    <div><b>${shipping}</b>Shipping</div>
    <div><b>${completed.length}</b>Recently delivered</div>
  </section>
  <h2 class="blk">In progress</h2>
  ${activeHtml}
  ${completedHtml}
  <p class="fine">Questions about an order? Message your Build A Brand project manager.
  Keep this link private. Anyone with it can see this page.</p>
</main>
</body>
</html>
`;
}

// Shown at the site root and for unknown links. It never lists clients.
export function renderLanding({ logo }) {
  return `${head("Build A Brand · Project tracker")}
<body>
<main class="wrap">
  ${brandHtml(logo)}
  <div style="margin-top:14px"><span class="pill">Project tracker</span></div>
  <h1 class="blk">Track your <span>order.</span></h1>
  <p class="lead">Open the personal link your project manager sent you to see where your orders are.
  Link not working? Ask your project manager for a new one.</p>
</main>
</body>
</html>
`;
}
