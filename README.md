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
| 06 Report | Risk report | One click creates a printable report, export to PDF via the browser. **Branded & signed:** the client's logo, colours and font, a "Prepared for" line, advisor review, company signature, report ID and QR code |
| – | Verify (`#/verify/<report ID>`) | The page the QR code on a final report opens: "Report PE-2026-0142 is authentic", who reviewed and signed it, when, and the fingerprint |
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
| `planFeatures` | "Branded & signed report" in Monitor + Advisor | Features only some plans include. `includedInPlans` lists the plan ids; the plans screen shows the feature under those plans. Other plans get the report in the Policeye design with an upgrade hint |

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

The demo company is in `src/data/` as JSON: `company.json`, `bexio.json` (financials, inventory, payments), `payroll.json`, `it.json`, `policies.json` (4 policies), `quotes.json` (Insurer A/B/C), `alerts.json`, `extraction.json` (what the "AI" reads from the documents), `aiTexts.json` (explanations written as if by the AI, with live figures filled in), `simulatedChange.json` (what "Simulate change" does). The sample documents are in `public/samples/`. The report branding presets (Policeye default and Holzbau Brunner) are in `src/data/brandingPresets.ts`, the fictitious Brunner logo in `src/assets/`.

---

## Branded & signed risk report

SMEs pass the risk report on to their board, bank, insurer, auditor or large customers. So the report can carry the client's own corporate design, and signatures that confirm a human reviewed it.

**Branding (Report screen → Report branding).** Company name and address, logo (PNG, JPG or SVG), primary and secondary colour, font (DM Sans, Inter, Lato, Source Serif or Merriweather), optional footer text. A live preview of the cover updates while you type. **Holzbau Brunner preset** loads the demo company's fictitious design, and **Reset to Policeye default** goes back. The branding is saved in this browser only, in its own localStorage key.

- The branding applies to the report only (cover, page header and footer, section titles, tiles and tables). The rest of the app keeps the Policeye design.
- **Readability guard:** if a brand colour has less than 4.5:1 contrast on white (WCAG AA), it is used only for lines and fills. Text automatically gets a darkened version. The Brunner wood colour shows this.
- A small, fixed **"Prepared with Policeye"** mark always stays in the footer.
- **Prepared for** (Board of directors, Bank / lender, Insurer, Auditor, Customer / tender) only changes that line on the cover.

**Review and signatures (section 7 of the report).** Status: **Draft → Reviewed by advisor → Signed by company → Final.**

1. **Advisor review:** the licensed advisor confirms a human reviewed the analysis and recommendations (name, FINMA-registered insurance intermediary, register number, date, signature). This also signs off every recommendation and insurance proposal that is still pending in the app, so the app and the report show the same status.
2. **Management confirmation:** a company officer confirms the data is complete and accurate (name, role, date, signature).
3. **Issue final report:** the report gets a report ID (PE-2026-0142), a version number, a SHA-256 fingerprint of its content and signatures (Web Crypto API) and a QR code that opens the verify page.

Signing opens a window where the signer types their name and either draws a signature or uses a typed one. Name, time and signature image are stored. Until the report is final, every page shows a light diagonal **"DRAFT – not yet reviewed"** watermark.

**Back to draft.** Any change to the report content after signing sends it back to Draft, and a final report gets a new version: new data (e.g. **Simulate change**), another quote, a different recipient or plan, a regenerated report, or an advisor sign-off undone in the app. Branding changes only the look and keeps the signatures. The verify page then says that the old version is no longer valid.

**PDF.** Export PDF uses the browser's print dialog (A4 portrait, background graphics on). Page 1 is the cover; every other page has the logo and company name in the header and the footer text, "Prepared with Policeye" and report ID in the footer. Tables and signature blocks are never split across pages, and the app's navigation, buttons and panels never appear in the PDF. Tested in Chrome.

**Plans.** The feature is included in Monitor + Advisor (see `planFeatures` above). In other plans, the report uses the Policeye design without signatures and shows an upgrade hint. **Demo mode → Unlock all features** (on by default) unlocks it in every plan for presentations.

---

## What is simulated

- **No backend, login or database.** Everything runs in the browser. The demo state is saved in the browser (localStorage), so a page refresh keeps the demo where it was.
- **AI:** document reading and explanations go through one module, [`src/services/ai.ts`](src/services/ai.ts), with a clean interface. It returns prepared results, so a real AI (hosted in Switzerland in the production setup) can replace it later without touching the screens.
- **Uploads:** any uploaded file maps to the demo company's prepared results. Files never leave the browser; only file names are kept.
- **Integrations:** connecting bexio, payroll, Microsoft 365 and policies is simulated with the seed data.
- **Quotes:** insurers A–D are fictitious, premiums are simulated relative to the benchmark. Exception: carpentry firms are insured with Suva for accident insurance (UVG) by law, so the existing UVG policy names Suva.
- **Advisor sign-off:** the button simulates the review by a fictitious licensed advisor (Sandra Keller).
- **Signatures and verification:** signatures are typed or drawn in the browser and stored in localStorage with the name and time. The report ID, fingerprint and verify page also read from localStorage, so the QR code only verifies in the browser that created the report (scanning it with a phone shows "not found on this device"). In production: a **qualified electronic signature (QES) through a Swiss provider** for advisor and company, and a verification service hosted by Policeye. The FINMA register number is a placeholder.

## Demo mode

Bottom right on every screen: **Demo mode**.

- **Simulate change:** 3 new hires + inventory +40% (same as the button on the Monitor screen)
- **Jump to fully connected state:** fallback during the live demo, loads everything connected
- **Unlock all features:** on by default. Makes the branded & signed report available in every plan. Switch it off to show the upgrade hint on the Monitor plan
- **Reset all data:** clears the demo, including the report branding, and goes back to the start page

---

## Demo script (about 5 minutes)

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
| 3:45 | **06 Report** → **Generate risk report** | "One click: summary, risks in CHF, measures, insurance proposal with disclosed commission, assumptions. Ready for the fiduciary, the bank or the board." |
| 4:00 | **Report branding** → **Holzbau Brunner preset** → **Done** | "But the owner wants to send this to the bank. So it should look like *their* document: their logo, colours and font. Policeye keeps the light wood colour for accents only, so the text stays readable." Set **Prepared for** to *Bank / lender*. |
| 4:15 | Point at the watermark, then **Advisor review** → tick the box → **Sign** | "Until humans have reviewed it, every page says DRAFT. First our licensed advisor confirms she reviewed the analysis. That also signs off every recommendation in the app." |
| 4:30 | **Company signature** → **Draw** a signature → tick the box → **Sign** | "Then the managing director confirms the data is complete and accurate." |
| 4:40 | **Issue final report**, scroll to section 7 | "Final: report ID, version, a fingerprint of the content and a QR code. If any figure changes later, the report goes back to draft with a new version." Optional: **Export PDF**. |
| 4:50 | **Open verify page** | "The bank scans the QR code: report PE-2026-0142 is authentic, who reviewed and signed it, and when." |
| 5:00 | Close | "From company data to a signed risk report in five minutes. See the gap before it costs." |

**If something goes wrong:** Demo mode → **Jump to fully connected state**, then continue at 1:35.

**Branding and signatures:** if the **Report branding** button or the signature steps are missing, open **Demo mode** and switch on **Unlock all features**. Open the verify page with the button (or the link under the QR code) on the presenting laptop: verification is simulated in this browser.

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
src/components/report/   Branded & signed report: cover, branding panel, signatures, status bar
src/assets/              Fictitious Holzbau Brunner logo (branding preset)
src/pages/               One file per screen (Verify.tsx = QR code verification page)
.github/workflows/       GitHub Pages deployment
vite.config.ts           REPO_NAME (repository name for the GitHub Pages path)
```

Built with Vite, React, TypeScript, Tailwind CSS, React Router (HashRouter, so refreshing any page works on GitHub Pages), Recharts, lucide-react and qrcode.react. Design follows the pitch deck: DM Sans, navy and blue palette, flat and calm.
