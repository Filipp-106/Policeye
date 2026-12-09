# Policeye – clickable prototype

**AI risk monitor for Swiss SMEs. See the gap before it costs.**

Live prototype: **https://filipp-106.github.io/Policeye/**

Policeye is an AI-based, outsourced risk manager for Swiss SMEs with 2–49 employees. This prototype shows the whole solution with one demo company, *Holzbau Brunner GmbH* (carpentry, Winterthur, 9 employees): **Connect → Quantify → Treat → Price → Monitor → Report**, with a licensed advisor signing off every recommendation.

> Prototype · simulated data and AI. No backend, no login, no database. All company data, insurers and quotes are fictitious.

Student project, HSG FinTech Certificate.

---

## What the prototype shows

| Step | Screen | What you see |
|---|---|---|
| Start | Landing | The Policeye eye scanning the demo company for gaps; two entry options: "Get to know" with documents only, or connect your systems |
| 01 Connect | Upload ("Get to know") | Privacy-first entry: drop documents or use 3 sample documents, simulated AI reading, editable extracted fields with source snippets |
| 01 Connect | Connect | bexio, payroll (Swissdec), Microsoft 365 / IT, insurance policies: simulated read-only connection and what was read |
| 02 Quantify | Dashboard | Total and uncovered exposure in CHF, ranked risks, risk matrix, covered vs uncovered chart |
| 03 Treat | Risk detail | Why the risk was flagged, the AI explanation, the full calculation, treatment options compared, advisor sign-off |
| 04 Price | Insurance comparison | 3 quotes per line (Insurer A/B/C), fair-price benchmark band, coverage score, disclosed commission, advisor sign-off |
| 05 Monitor | Early warning | Alerts feed, watched indicators, **Simulate change** button for the live demo |
| 06 Report | Risk report | One click creates a printable report, export to PDF via the browser |
| – | Plans & pricing | Plans, current plan, upgrade path, what Policeye earns per client |

Every CHF figure is underlined: **click it to see how it was calculated** (formula, inputs and where each input comes from).

---

## Run it on your computer

You need [Node.js](https://nodejs.org) version 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Checks types and builds the site into `dist/` |
| `npm run preview` | Serves the built site at http://localhost:4173/Policeye/, exactly like GitHub Pages |
| `npm run typecheck` | Only checks the TypeScript types |

---

## Publish on GitHub Pages (step by step, with GitHub Desktop)

The site is built and published automatically by GitHub every time something is pushed to the `main` branch. The workflow is in `.github/workflows/deploy.yml`.

### One-time setup (2 minutes)

1. Open the repository on github.com: https://github.com/Filipp-106/Policeye
2. Click **Settings** (top bar of the repository).
3. In the left menu, click **Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.

That's all. You don't need to choose a branch or folder.

### Every time you want to publish

1. Open **GitHub Desktop** and select the **Policeye** repository.
2. The left panel lists the changed files. The folders `design/` and `agent context/` never appear: they are excluded on purpose (see below).
3. Bottom left: type a short summary (e.g. "Update prototype") and click **Commit to main**.
4. Click **Push origin** (top bar).
5. On github.com, open the **Actions** tab. A run called **Deploy to GitHub Pages** starts. After 1–2 minutes it shows a green check mark.
6. Open **https://filipp-106.github.io/Policeye/**. If you still see the old version, reload with Cmd+Shift+R (Mac) or Ctrl+F5 (Windows).

### If something goes wrong

- **The Actions run fails at "deploy" or "configure-pages":** the one-time setup above is missing. Set *Source* to *GitHub Actions* and click **Re-run all jobs** in the failed run.
- **The page is blank:** the repository was renamed. The name is set in exactly one place: `REPO_NAME` in `vite.config.ts`. It must match the repository name (currently `Policeye`).
- **404 right after the first deployment:** wait one or two minutes, then reload.

### Private files stay private

The repository is public. `.gitignore` excludes `design/` (pitch deck) and `agent context/` (interview notes), so they are never committed or published. Only the two logo images were copied into `public/brand/`.

---

## Change the business model

**All business model parameters are in one file: [`src/config/businessModel.ts`](src/config/businessModel.ts).** Every screen reads from it (quotes, plans, report). Change a value, save, and the whole app updates. Nothing is hard-coded elsewhere.

| Parameter | Default | Effect |
|---|---|---|
| `plans` | Get to know (free), Monitor (CHF 49), Monitor + Advisor (CHF 99) | Plan cards: name, monthly price, features, target size |
| `sizePricing.enabled` / `bands` | off · 2–9: ×1, 10–49: ×1.5 | Monthly price by company size |
| `subscriptionEnabled` | `true` | `false` = commission-only model (plans become free) |
| `commissionEnabled` | `true` | `false` = subscription-only model (no commission shown) |
| `commissionRate` | `0.08` | Commission shown on every quote and in the report |
| `commissionOffsetsSubscription` | `false` | `true` = commission earned is credited against the subscription |
| `freeTrialMonths` | `0` | Free months in year 1 |

To match the deck slide "Commission, not subscription", set `subscriptionEnabled: false`.

## Change the risk model

**All risk rules and parameters are in one file: [`src/config/riskModel.ts`](src/config/riskModel.ts)**, with a comment on every value. The pitch line "AI reads documents; fixed rules price each gap in CHF" is literally true: the AI never produces a number.

Core rules:

- **Expected annual loss** = frequency × average loss per event
- **Severe case** = the loss in a bad year (about 1 in 20)
- **Underinsurance**: the insurer pays only sum insured ÷ value of any loss (proportional rule, Art. 69 para. 2 VVG), waived if the gap is 10% or less
- **Cyber loss** = revenue per day × share affected × outage days + recovery costs
- **Recommended treatment** = the option with the lowest *total annual cost of risk*: cost of the measure + remaining expected loss + 10% of the remaining severe case above the company's risk tolerance (CHF 25'000)
- **Fair-price benchmark** = (base premium + rate per mille × sum insured) × industry factor × size factor, fair band ± 15%

All values are illustrative placeholders, not actuarial data.

## Change the demo data

The demo company is in `src/data/` as JSON: `company.json`, `bexio.json` (financials, inventory, payments), `payroll.json`, `it.json`, `policies.json` (4 policies), `quotes.json` (Insurer A/B/C), `alerts.json`, `extraction.json` (what the "AI" reads from the documents), `aiTexts.json` (explanations written as if by the AI, with live figures filled in), `simulatedChange.json` (what "Simulate change" does). The sample documents are in `public/samples/`.

---

## What is simulated

- **No backend, login or database.** Everything runs in the browser. The demo state is saved in the browser (localStorage), so a page refresh keeps the demo where it was.
- **AI:** document reading and explanations go through one module, [`src/services/ai.ts`](src/services/ai.ts), with a clean interface. It returns prepared results, so a real AI (hosted in Switzerland in the production setup) can replace it later without touching the screens.
- **Uploads:** any uploaded file maps to the demo company's prepared results. Files never leave the browser; only file names are kept.
- **Integrations:** connecting bexio, payroll, Microsoft 365 and policies is simulated with the seed data.
- **Quotes:** insurers A–D are fictitious, premiums are simulated relative to the benchmark. Exception: carpentry firms are insured with Suva for accident insurance (UVG) by law, so the existing UVG policy names Suva.
- **Advisor sign-off:** the button simulates the review by a fictitious licensed advisor (Sandra Keller).

## Demo mode

Bottom right on every screen: **Demo mode**.

- **Simulate change:** 3 new hires + inventory +40% (same as the button on the Monitor screen)
- **Jump to fully connected state:** fallback during the live demo, loads everything connected
- **Reset all data:** clears the demo and goes back to the start page

---

## Demo script (about 4 minutes)

*"From company data to risk report." Numbers are those of the default configuration.*

**Before you start:** open https://filipp-106.github.io/Policeye/ in Chrome, click **Demo mode → Reset all data**, set browser zoom to 100%, and go full screen (Cmd+Ctrl+F on Mac, F11 on Windows). Best at 1440×900.

**Tip:** the bar at the bottom of every screen shows the step you are on, and its blue button (bottom right) always takes you to the next step. If something must be done on the screen first, the bar says what.

| Time | Click | Say |
|---|---|---|
| 0:00 | Start page | "This is Holzbau Brunner, a carpentry in Winterthur with 9 employees. Like most SMEs, they have nobody managing risk. And the first question they ask us is: where does my data go? So they can start without connecting anything." |
| 0:20 | **Get to know: upload documents** | Point at the dark panel: "Only the documents you choose, processed for this analysis only." |
| 0:30 | **Use sample documents** | While the AI reads (5 seconds): "Our AI reads their insurance policy, inventory list and payroll declaration. In production it runs on Swiss servers." |
| 0:40 | Scroll through the review | "Every value comes with its source in the document, and the owner can correct anything. What the AI can't find, it asks: how many employees today? Nine." |
| 0:55 | **Run first risk check** (or the blue button bottom right) | "From three documents: CHF 435'640 of risk that is not insured. Some figures are estimates, and three checks need data we don't have yet." |
| 1:10 | **Next: connect for the full picture** → **Connect all four** → **Next: run full analysis** | "Once they trust us, they connect bexio, payroll, Microsoft 365 and their policies. Read-only." |
| 1:35 | Dashboard: click the big number **CHF 743'960** | "Now all seven risks. Every number is traceable: here's exactly how it is calculated, and where each input comes from." Close the popup (Esc). |
| 1:55 | Click marker **7** in the risk matrix (Underinsured stock) | "Remember the carpenter from our problem slide?" |
| 2:00 | Risk detail | "Stock worth CHF 60'000, insured for CHF 30'000. A fire destroys half: the insurer pays only 50%, so CHF 15'000 comes out of their pocket. The chart says it all: the business changes, the cover doesn't." |
| 2:20 | Scroll to **Treatment options** | "We compare every option in CHF. Recommended: raise the sum insured, for CHF 130 more per year." |
| 2:35 | **Compare insurers** | "Three insurers, same cover, checked against a fair-price band for carpentry firms this size. Insurer C is above the band. We recommend Insurer B. Full transparency: we earn CHF 158 on it, and we show that on every quote." |
| 2:55 | **Sign off as advisor** | "No recommendation is final until a licensed advisor signs it off." |
| 3:05 | **Next: early warning** → **Simulate change** | "Policeye keeps watching. Three new hires, and inventory up 40%. Three alerts: six employees without sickness cover, stock only about 36% insured." |
| 3:30 | **See updated dashboard** | "Uncovered exposure up CHF 24'000, and the stock risk moved from medium to high. The owner knows before the claim, not after." |
| 3:45 | **06 Report** → **Generate risk report** | "One click: summary, risks in CHF, measures, insurance proposal with disclosed commission, assumptions. Ready for the fiduciary, the bank or the board." Optional: **Export PDF**. |
| 4:05 | Close | "From company data to risk report in four minutes. See the gap before it costs." |

**If something goes wrong:** Demo mode → **Jump to fully connected state**, then continue at 1:35.

**Likely questions:**

- *Where does my data go?* Production setup: data and AI hosted in Switzerland, read-only access, or documents only with "Get to know".
- *Does the AI invent numbers?* No. The AI reads documents and writes explanations; all CHF figures come from fixed, transparent rules (`src/config/riskModel.ts`).
- *So you're a broker?* Legally yes, registered with FINMA. The difference: we work from the company's own data, continuously, and we disclose every commission.

---

## Project structure

```
public/brand/            Logo images (from the pitch deck)
public/samples/          3 sample documents of the demo company (fictitious)
src/config/              businessModel.ts, riskModel.ts  <- the two files to edit
src/data/                Seed data (JSON) and typed access
src/services/ai.ts       Simulated AI behind one interface
src/logic/               Risk engine, benchmark, earnings, alerts, Swiss formatting
src/state/               Demo state (React context + localStorage)
src/components/          Design system and shared components
src/pages/               One file per screen
.github/workflows/       GitHub Pages deployment
vite.config.ts           REPO_NAME (repository name for the GitHub Pages path)
```

Built with Vite, React, TypeScript, Tailwind CSS, React Router (HashRouter, so refreshing any page works on GitHub Pages), Recharts and lucide-react. Design follows the pitch deck: DM Sans, navy and blue palette, flat and calm.
