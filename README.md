# Build A Brand · Client project tracker

A client-facing status page for Build A Brand projects. Each client gets one
private link showing only their own projects and where each one is:

**Quote & Planning → Design → Proofing → Production → Shipping → Delivered**

It runs on **sample data** by default (fictional clients, safe in a public repo),
or on a Monday board once the repo is private. See "Reading from Monday".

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

## Reading from Monday (test board first)

The build reads **[Packaging]: Test Order Pipeline** (board 18441824959) by
default. It has fictional `TEST - …` clients and is safe to experiment on.
It shares column and group IDs with the Master Order Pipeline, so going live
is just a change of board ID.

**Testing from a public repo:** allowed for the test board only. Add the
`MONDAY_API_TOKEN` secret and the variable `DATA_SOURCE` = `monday`, then run
the workflow. The run summary lists the test client links. `LINK_SECRET` is
optional here. Adding it later changes the test links.

**Any other board needs a private repo.** The build refuses it while the repo
is public, because anyone signed into GitHub can download the build bundle
and read the logs.

1. **Upgrade the org to GitHub Team** (1 seat), then **make the repo private**
   (Settings → General → Danger Zone → Change visibility). Pages keeps working
   and the client links stay public-by-link.
2. Add under **Settings → Secrets and variables → Actions → Secrets**:
   - `LINK_SECRET`: a long random string. Make one with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
     Keep a copy in a password manager. Changing it changes every client link.
   - `MONDAY_API_TOKEN`: Monday → avatar → Developers → My access tokens.
     The token can read whatever its owner can read.
   - `CLIENT_ALIASES` (optional): fixes for duplicate client names, as JSON,
     e.g. `{"QPSKI":"QP Ski","HI Frequency":"HIgh Frequency"}`.
3. Under the **Variables** tab, add `DATA_SOURCE` = `monday`.
4. Push, or click **Run workflow**. Real-data runs log counts only, never
   names or links.
5. Get the client links on your own computer (printed to your terminal only):

   ```bash
   DATA_SOURCE=monday LINK_SECRET=... MONDAY_API_TOKEN=... PRINT_LINKS=1 node src/build.mjs
   ```

   Use the same `LINK_SECRET` as the GitHub secret, or the links won't match.
6. Daily updates: in `.github/workflows/deploy.yml`, uncomment the `schedule`
   lines (runs 11:17 PM Philippine time).

### Going live on the Master Order Pipeline

Add the variable `MONDAY_BOARD_ID` = `18402399422` and run the workflow.
Get the new links with step 5, adding `MONDAY_BOARD_ID=18402399422`.
Remove the variable to go back to the test board.

## Scheduled runs

GitHub pauses scheduled workflows after 60 days with no repo activity. If
updates stop, open the Actions tab and re-enable the workflow.
