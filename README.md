# Build A Brand · Client project tracker

A client-facing status page for Build A Brand projects. Each client gets one
private link showing only their own projects and where each one is:

**Quote & Planning → Design → Proofing → Production → Shipping → Delivered**

Right now it runs on **sample data only** (fictional clients), so the concept can
be reviewed safely while the repo is public.

## How it works

- `src/build.mjs` builds one static page per client into `dist/`.
- Each client's link is `…/track-buildabrand/<20-character code>/`. The code
  comes from the client's name plus a secret key, so it stays the same between
  builds and can't be guessed.
- Pages show only the project name, stage and target delivery date. Payment,
  balances, vendors, blockers and notes are never read from Monday at all.
- `.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages.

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

To change wording or the mapping, edit `src/stages.mjs`.

## Publish the concept (first time)

1. Unzip this folder, open a terminal inside it, and push it to the empty repo:

   ```bash
   git init -b main
   git add .
   git commit -m "Client tracker concept with sample data"
   git remote add origin https://github.com/buildabrandla/track-buildabrand.git
   git push -u origin main
   ```

   (GitHub Desktop works too: File → Add local repository, then Publish.)

2. In the repo on GitHub, go to **Settings → Pages** and set **Source** to
   **GitHub Actions**.
3. Go to the **Actions** tab, open **Build and deploy tracker**, and click
   **Run workflow** (or just push again).
4. When the run finishes, open it. The summary lists the sample client links.
   The site root (`https://buildabrandla.github.io/track-buildabrand/`) shows a
   generic page and never lists clients.

## Preview on your computer

Needs Node.js 20 or newer. No packages to install.

```bash
npm run preview
```

Then open the links printed in the terminal, replacing the GitHub address
with `http://localhost:8080`.

## Logo

Save the logo as `public/logo.png` and it replaces the text wordmark. It's
inverted automatically in dark mode, so a black logo on a transparent
background works best.

## Before using real client data

Do these in order. The build blocks real data while the repo is public.
In a public repo, anyone signed into GitHub can download the build bundle
and read the logs, which would expose every client's projects and links.

1. **Make the repo private** and choose hosting. Free GitHub Pages needs a
   public repo, so pick one of:
   - Upgrade the org to GitHub Team (paid per user) and keep GitHub Pages, or
   - Deploy to Cloudflare Pages instead (free). The deploy step would change.
2. Add these under **Settings → Secrets and variables → Actions → Secrets**:
   - `LINK_SECRET`: a long random string. Make one with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
     Keep a copy in a password manager. Changing it changes every client link.
   - `MONDAY_API_TOKEN`: from an account that can read the Master Order
     Pipeline (avatar → Developers → My access tokens).
   - `CLIENT_ALIASES` (optional): fixes for duplicate client names, as JSON,
     e.g. `{"QPSKI":"QP Ski","HI Frequency":"HIgh Frequency"}`.
3. Under the **Variables** tab, add `DATA_SOURCE` = `monday`.
4. In `.github/workflows/deploy.yml`, uncomment the `schedule` lines for
   hourly updates.
5. Get the real links by running this locally (it prints them in your
   terminal only, never in GitHub logs):

   ```bash
   DATA_SOURCE=monday LINK_SECRET=... MONDAY_API_TOKEN=... PRINT_LINKS=1 node src/build.mjs
   ```

Note: the Monday connection (`src/sources/monday.mjs`) hasn't been tested
against the live board yet. Test it once before sending links to clients.

## Scheduled runs

GitHub pauses scheduled workflows after 60 days with no repo activity. If
updates stop, open the Actions tab and re-enable the workflow.
