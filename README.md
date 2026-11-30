# Build A Brand · Client project tracker

A client-facing status page for Build A Brand projects. Each client gets one
private link showing only their own projects and where each one is:

**Quote & Planning → Design → Proofing → Production → Shipping → Delivered**

Built with SvelteKit as a static site and published to GitHub Pages.
Clients receive plain HTML pages: no JavaScript, no data files.

## How it works

The build runs in three steps (`npm run build`):

1. **`scripts/prepare-data.mjs`** reads projects (sample data, or a Monday
   board), applies the client-facing rules, and writes `.data/site.json`.
2. **SvelteKit** turns that into one page per client at
   `/track-buildabrand/<20-character code>/`. Each page receives only its
   own client's data.
3. **`scripts/check-output.mjs`** removes files SvelteKit adds that the pages
   don't use, then checks the result. The build fails if any page has a script,
   links to another file, misses the noindex tag, or lists a project that isn't
   that client's.

Pages show only the project name, stage and target delivery date. Payment,
balances, vendors, blockers and notes are never read from Monday.

| Internal gate | Client sees |
|---|---|
| 1, 1.5 | Quote & Planning |
| 2 | Design |
| 3 | Proofing |
| 4 | Production |
| 5 | Shipping, with the note "Ready to ship, awaiting final payment" |
| 6 | Shipping |
| 7, 8, Delivered and Closed | Delivered (closed projects show for 60 days) |
| On Standby, Discontinued | Hidden |

A client with nothing visible still gets a page saying "No orders in progress",
so their link never looks broken.

## Where things live

| To change… | Edit |
|---|---|
| Stage names, gate mapping, the Gate 5 note, how long closed projects show | `src/lib/stages.js` |
| Page layout | `src/routes/[code]/+page.svelte`, `src/lib/components/` |
| Colors and styles | `src/app.css` |
| Landing page (site root and unknown links) | `src/routes/+page.svelte` |
| Monday board, columns, gate groups | `src/lib/server/config.js` |
| Logo | Save it as `public/logo.png` (inverted automatically in dark mode) |

## Run it on your computer

Needs Node.js 22 or newer.

```bash
npm install
npm run dev      # sample data, live reload at http://localhost:5173/track-buildabrand/
npm run build    # full build into dist/, including the output check
npm run preview  # serve the built site
```

The client links are printed in the terminal.

## GitHub settings

All under the repo's **Settings → Secrets and variables → Actions**.
GitHub never shows a secret's value again after you save it, so keep copies
in a password manager.

| Name | Type | What it does |
|---|---|---|
| `MONDAY_API_TOKEN` | Secret | Lets the build read Monday. Can read anything its owner can. |
| `LINK_SECRET` | Secret | The key that makes every client's link code. Required for real boards. |
| `CLIENT_ALIASES` | Secret | Optional. Merges duplicate client names, e.g. `{"QPSKI":"QP Ski"}`. |
| `CLIENT_LINK_VERSIONS` | Secret | Optional. Gives one client a new link, e.g. `{"QP Ski":2}`. |
| `DATA_SOURCE` | Variable | `monday` to read Monday. Without it, the site uses sample data. |
| `MONDAY_BOARD_ID` | Variable | Board to read. Without it, the test board. `18402399422` = Master Order Pipeline. |

### Creating LINK_SECRET

It's a random string you make once:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Save the output in your password manager, then add it as the `LINK_SECRET`
secret. **Changing it changes every client's link**, so set it once before
sending real links and leave it.

### Do links change between builds?

No. A link is calculated from the client's name and `LINK_SECRET`, so it stays
the same on every run. It changes only if `LINK_SECRET` changes, the client's
name changes in Monday's Client list (add a `CLIENT_ALIASES` entry from the new
name to the old one to keep it), or you bump that client in `CLIENT_LINK_VERSIONS`.

### Giving one client a new link

If a client's link gets shared where it shouldn't, edit the
`CLIENT_LINK_VERSIONS` secret and raise that client's number, e.g.
`{"QP Ski":2}` (next time `3`). Run the workflow, get their new link (see
"Getting real links"), and send it to them. Their old link stops working.
Use the client's name exactly as it appears in Monday (after any alias).
Because GitHub hides secrets, keep your own copy of this list.

## Automatic updates from Monday

1. Uncomment the `schedule` lines in `.github/workflows/deploy.yml`. It runs
   daily at 11:17 PM Philippine time.
2. Make sure `DATA_SOURCE` = `monday` and `MONDAY_API_TOKEN` are set.
3. In a public repo, GitHub pauses scheduled runs after 60 days with no
   commits. Check the Actions tab now and then.

For an urgent update, use **Actions → Build and deploy tracker → Run workflow**.

## Going live on the Master Order Pipeline

The build refuses any board other than the test board while the repo is
public: anyone signed into GitHub can download a public repo's build bundle
and read its logs.

1. Upgrade the org to GitHub Team (1 seat) and make the repo private
   (Settings → General → Danger Zone → Change visibility).
2. Set `LINK_SECRET` (above).
3. Add the variable `MONDAY_BOARD_ID` = `18402399422` and run the workflow.
   Real-board runs log counts only, never names or links.

### Getting real links

Real-board links are never printed in GitHub. Print them on your computer:

```bash
DATA_SOURCE=monday MONDAY_BOARD_ID=18402399422 LINK_SECRET=... \
  MONDAY_API_TOKEN=... PRINT_LINKS=1 node scripts/prepare-data.mjs
```

Add `CLIENT_ALIASES` and `CLIENT_LINK_VERSIONS` too if you use them. Values
must match the GitHub secrets exactly, or the links won't match.

## Test board

**[Packaging]: Test Order Pipeline** (board 18441824959) has fictional
`TEST - …` clients. It's the default board, it's allowed from a public repo,
and its links appear in each run's summary.
