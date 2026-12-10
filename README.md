# Policeye – clickable prototype

**AI risk monitor for Swiss SMEs. See the gap before it costs.**

Live prototype: **https://filipp-106.github.io/Policeye/**

Policeye is an AI-based, outsourced risk manager for Swiss SMEs with 2–49 employees. This prototype shows the whole solution with one demo company, *Holzbau Brunner GmbH* (carpentry, Winterthur, 9 employees): **Connect → Quantify → Treat → Price → Monitor → Report**. The AI handles the standard case; a licensed advisor reviews every insurance placement and, in Monitor + Advisor, the risk report.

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
| 03 Treat | Risk detail | Why the risk was flagged, a "High uncovered exposure" warning where it applies, the AI explanation, the full calculation, treatment options compared; advisor sign-off where a review is required or requested |
| 04 Price | Insurance comparison | 3 quotes per line (Insurer A/B/C), fair-price benchmark band, coverage score, disclosed commission, **Request placement** with advisor review |
| 05 Monitor | Early warning | Alerts feed, watched indicators, **Simulate change** button for the live demo |
| 06 Report | Risk report | One click creates a printable report, export to PDF via the browser. Two report types: **self-assessment** (signed by the company, every plan) or **advisor-reviewed** (Monitor + Advisor). High-exposure warnings in the analysis, values to confirm, the client's branding, report ID and QR code |
| – | Verify (`#/verify/<report ID>`) | The page the QR code on a final report opens: "Report PE-2026-0142 is authentic", who reviewed and signed it, when, and the fingerprint |
| – | Plans & pricing | Plans, current plan, upgrade path, a small insurance commission disclosure |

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
| `plans` | Get to know (free, 3 free risk checks), Monitor (CHF 49), Monitor + Advisor (CHF 99) | Plan cards: name, monthly price, features, target size, `freeRiskChecks` (how often the free check can be used, any number of documents each time; shown small under the price, not enforced) |
| `sizePricing.enabled` / `bands` | off · 2–9: ×1, 10–49: ×1.5 | Monthly price by company size |
| `subscriptionEnabled` | `true` | `false` = commission-only model (plans become free) |
| `commissionEnabled` | `true` | `false` = subscription-only model (no commission shown) |
| `commissionRate` | `0.08` | Commission shown on every quote and in the report |
| `commissionOffsetsSubscription` | `false` | `true` = commission earned is credited against the subscription |
| `freeTrialMonths` | `0` | Free months in year 1 |
| `planFeatures` | "Branded report" in Monitor and Monitor + Advisor; "Advisor-reviewed report" in Monitor + Advisor | Features only some plans include. `includedInPlans` lists the plan ids; the plans screen shows each feature under those plans. There is no one-off purchase of an advisor review |
| `advisorPlanMinimumTermMonths` | `12` | Minimum term of plans with advisor-reviewed reports (shown as "minimum term 12 months"; `0` = none). Prevents subscribing for one month just to get a signed report |
| `advisorReviewIncludedForPlacements` | `true` | The advisor review of an insurance placement through Policeye is included for every client, financed by the disclosed commission |
| `qaSampleRate` | `0.05` | Share of self-assessment reports picked at random for an internal review (quality assurance) |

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

**Checks** (section `checks` in `riskModel.ts`). None of them requires an advisor review; only insurance placements always do.

- **High uncovered exposure:** a risk whose uncovered severe-case loss (severe case minus what existing insurance pays, after the underinsurance reduction) is above **`highExposureShareOfRevenue`** × annual revenue (default 9%), but never below **`highExposureMinimumCHF`** (default CHF 50'000), gets a warning, e.g. *"High uncovered exposure: CHF 187'920, about 10% of your annual revenue."* It appears as a label on the dashboard, at the top of the risk page and under the risk in "Top risks" (also in the PDF). After the measures, a calm hint follows: *"Planning to show this report to your bank, auditor or board? With Monitor + Advisor, a licensed advisor reviews and signs the report."* In Monitor + Advisor it reads *"Included in your plan: request advisor review"*. The hint never appears in the PDF. For Holzbau Brunner (revenue CHF 1.8m) the line is CHF 162'000: key person dependency and business interruption are flagged, cyber and payroll are not.
- **Low extraction confidence:** a value read from the documents with a confidence below **`extractionConfidenceThreshold`** (default 0.8) is highlighted: *"Please confirm this value – we are not sure we read it correctly."* The client confirms or corrects it on the upload review or the report screen; the company can sign (and the report become final) only after that. Only for reports built from documents; in the demo the "Key exclusions" field (72%).

## Change the demo data

The demo company is in `src/data/` as JSON: `company.json`, `bexio.json` (financials, inventory, payments), `payroll.json`, `it.json`, `policies.json` (4 policies), `quotes.json` (Insurer A/B/C), `alerts.json`, `extraction.json` (what the "AI" reads from the documents), `aiTexts.json` (explanations written as if by the AI, with live figures filled in), `simulatedChange.json` (what "Simulate change" does). The sample documents are in `public/samples/`. The report branding presets (Policeye default and Holzbau Brunner) are in `src/data/brandingPresets.ts`, the fictitious Brunner logo in `src/assets/`.

---

## Branded report, report types and advisor review

SMEs pass the risk report on to their board, bank, insurer, auditor or large customers. So the report can carry the client's own corporate design and signatures. An advisor review on every report would not scale, so the review is **risk-based**: the AI handles the standard case, and a licensed advisor reviews (a) reports the client has reviewed, (b) every insurance placement through Policeye and (c) exceptions and random samples.

**Branding (Report screen → Report branding, plans with "Branded report").** Company name and address, logo (PNG, JPG or SVG), primary and secondary colour, font (DM Sans, Inter, Lato, Source Serif or Merriweather), optional footer text. A live preview of the cover updates while you type. **Holzbau Brunner preset** loads the demo company's fictitious design, and **Reset to Policeye default** goes back. The branding is saved in this browser only, in its own localStorage key. In Get to know, the report uses the Policeye design with a small upgrade hint.

- The branding applies to the report only (cover, page header and footer, section titles, tiles and tables). The rest of the app keeps the Policeye design.
- **Readability guard:** if a brand colour has less than 4.5:1 contrast on white (WCAG AA), it is used only for lines and fills. Text automatically gets a darkened version. The Brunner wood colour shows this.
- A small, fixed **"Prepared with Policeye"** mark always stays in the footer.
- **Prepared for** (Board of directors, Bank / lender, Insurer, Auditor, Customer / tender) only changes that line on the cover.

**Two report types** (chosen on the report screen; the cover and verify page show the type):

| | Self-assessment report | Advisor-reviewed report |
|---|---|---|
| Signatures | Management confirmation (a company officer confirms the data is complete and accurate) | Advisor review (name, FINMA-registered insurance intermediary, register number) + management confirmation |
| Status | Draft → Signed by company → Final | Draft → Reviewed by advisor → Signed by company → Final |
| Watermark until final | "DRAFT" | "DRAFT – not yet reviewed" |
| Scope statement and footer | "Generated by Policeye. Not reviewed by a Policeye advisor." | The advisor's review scope |
| Available | Every plan | Plans with "Advisor-reviewed report" (Monitor + Advisor). Other plans show it locked with **Upgrade to Monitor + Advisor** |

**Insurance placement (every plan).** Every quote has **Request placement** (it also selects the quote). Placement through Policeye is insurance intermediation, so a licensed advisor always reviews it: the status is "Placement pending advisor review", and in the demo **Approve placement (simulated advisor)** approves it. The report screen shows the status, and the report says *"Advisor review included, financed by the commission disclosed above."* (`advisorReviewIncludedForPlacements`). A placement does not turn the report into an advisor-reviewed report.

**Labels in the app.** "Recommended by Policeye AI · pending review by licensed advisor" appears only where a review is required or requested: placements and everything in an advisor-reviewed report. Everything else says "Generated by Policeye AI".

**Internal quality assurance.** When a self-assessment becomes final, `qaSampleRate` (5%) of them are picked at random for an internal advisor review. The report screen shows this as a small internal demo note; it never appears in the PDF.

**Signing and final report.** Signing opens a window where the signer types their name and either draws a signature or uses a typed one. Name, time and signature image are stored. **Issue final report** adds a report ID (PE-2026-0142), a version number, a SHA-256 fingerprint of the content and signatures (Web Crypto API) and a QR code that opens the verify page. The advisor review also signs off every recommendation still pending in the app.

**Back to draft.** Any change to the report content after signing sends it back to Draft, and a final report gets a new version: new data (e.g. **Simulate change**), another quote, a placement request, a different report type, recipient or plan, a regenerated report, or an advisor sign-off undone in the app. Branding changes only the look and keeps the signatures. The verify page then says that the old version is no longer valid.

**PDF.** Export PDF uses the browser's print dialog (A4 portrait, background graphics on). Page 1 is the cover; every other page has the logo and company name in the header and the footer text, "Prepared with Policeye" and report ID in the footer. Tables and signature blocks are never split across pages, and the app's navigation, buttons and panels never appear in the PDF. Tested in Chrome.

---

## What is simulated

- **No backend, login or database.** Everything runs in the browser. The demo state is saved in the browser (localStorage), so a page refresh keeps the demo where it was.
- **AI:** document reading and explanations go through one module, [`src/services/ai.ts`](src/services/ai.ts), with a clean interface. It returns prepared results, so a real AI (hosted in Switzerland in the production setup) can replace it later without touching the screens.
- **Uploads:** any uploaded file maps to the demo company's prepared results. Files never leave the browser; only file names are kept.
- **Integrations:** connecting bexio, payroll, Microsoft 365 and policies is simulated with the seed data.
- **Quotes:** insurers A–D are fictitious, premiums are simulated relative to the benchmark. Exception: carpentry firms are insured with Suva for accident insurance (UVG) by law, so the existing UVG policy names Suva.
- **Advisor sign-off and placement approval:** the buttons simulate the review by a fictitious licensed advisor (Sandra Keller).
- **QA sample:** the random pick of self-assessments for internal review is simulated in the browser.
- **Signatures and verification:** signatures are typed or drawn in the browser and stored in localStorage with the name and time. The report ID, fingerprint and verify page also read from localStorage, so the QR code only verifies in the browser that created the report (scanning it with a phone shows "not found on this device"). In production: a **qualified electronic signature (QES) through a Swiss provider** for advisor and company, and a verification service hosted by Policeye. The FINMA register number is a placeholder.

## Demo mode

Bottom right on every screen: **Demo mode**.

- **Simulate change:** 3 new hires + inventory +40% (same as the button on the Monitor screen)
- **Jump to fully connected state:** fallback during the live demo, loads everything connected
- **Plan:** switch between Get to know, Monitor and Monitor + Advisor to show how the report behaves in each plan (branding, advisor-reviewed report, upgrade hint)
- **Reset all data:** clears the demo, including the report branding, and goes back to the start page

---

## Demo script (about 6 minutes)

*"From company data to risk report." Numbers are those of the default configuration. To stay within 5 minutes, skip the stock deep dive (1:55–2:35) and the branding step (4:00). Start with **Demo mode → Reset all data** (Monitor plan after connecting).*

**Before you start:** open https://filipp-106.github.io/Policeye/ in Chrome, click **Demo mode → Reset all data**, set browser zoom to 100%, and go full screen (Cmd+Ctrl+F on Mac, F11 on Windows). Best at 1440×900.

**Tip:** the bar at the bottom of every screen shows the step you are on, and its blue button (bottom right) always takes you to the next step. If something must be done on the screen first, the bar says what.

| Time | Click | Say |
|---|---|---|
| 0:00 | Start page | "This is Holzbau Brunner, a carpentry in Winterthur with 9 employees. Like most SMEs, they have nobody managing risk. And the first question they ask us is: where does my data go? So they can start without connecting anything." |
| 0:20 | **Get to know: upload documents** | Point at the dark panel: "Only the documents you choose, processed for this analysis only." |
| 0:30 | **Use sample documents** | While the AI reads (5 seconds): "Our AI reads their insurance policy, inventory list and payroll declaration. In production it runs on Swiss servers." |
| 0:40 | Scroll through the review | "Every value comes with its source in the document, and the owner can correct anything. What the AI can't find, it asks: how many employees today? Nine. And where it isn't sure, here the key exclusions at 72%, it asks the owner to confirm." Click **Confirm value**. |
| 0:55 | **Run first risk check** (or the blue button bottom right) | "From three documents: CHF 435'640 of risk that is not insured. Some figures are estimates, and three checks need data we don't have yet." |
| 1:10 | **Next: connect for the full picture** → **Connect all four** → **Next: run full analysis** | "Once they trust us, they connect bexio, payroll, Microsoft 365 and their policies. Read-only." |
| 1:35 | Dashboard: click the big number **CHF 743'960** | "Now all seven risks. Every number is traceable: here's exactly how it is calculated, and where each input comes from." Close the popup (Esc). |
| 1:55 | Click marker **7** in the risk matrix (Underinsured stock) | "Remember the carpenter from our problem slide?" |
| 2:00 | Risk detail | "Stock worth CHF 60'000, insured for CHF 30'000. A fire destroys half: the insurer pays only 50%, so CHF 15'000 comes out of their pocket. The chart says it all: the business changes, the cover doesn't." |
| 2:20 | Scroll to **Treatment options** | "We compare every option in CHF. Recommended: raise the sum insured, for CHF 130 more per year." |
| 2:35 | **Compare insurers** | "Three insurers, same cover, checked against a fair-price band for carpentry firms this size. Insurer C is above the band. We recommend Insurer B. Full transparency: we earn CHF 158 on it, and we show that on every quote." |
| 2:55 | Point at the panel below the quotes: **Generated by Policeye AI** | "A CHF 130 adjustment doesn't need a human. Our advisors review only where it matters, and I'll show you where in a minute." |
| 3:05 | **Next: early warning** → **Simulate change** | "Policeye keeps watching. Three new hires, and inventory up 40%. Three alerts: six employees without sickness cover, stock only about 36% insured." |
| 3:30 | **See updated dashboard** | "Uncovered exposure up CHF 24'000, and the stock risk moved from medium to high. The owner knows before the claim, not after." |
| 3:45 | **06 Report** → **Generate risk report** | "One click: summary, risks in CHF, measures, insurance proposal with disclosed commission, assumptions. Ready for the fiduciary, the bank or the board." |
| 4:00 | **Report branding** → **Holzbau Brunner preset** → **Done** | "If the owner passes this on, it should look like *their* document: their logo, colours and font. The light wood colour is used for accents only, so the text stays readable." |
| 4:10 | **02 Quantify**: point at the two **High uncovered exposure** labels → open **Key person dependency** | "Two risks would each cost about 10% of annual revenue if they hit uninsured. That's a warning for the owner, not paperwork." |
| 4:20 | Story 1, risk page: warning at the top → scroll to **Treatment options** → hint at the bottom | "First the facts, then what to do: a deputy for the key accounts and documented customer relationships, CHF 1'200 a year. Only at the end, quietly: if they want to show the report to their bank or board, Monitor + Advisor includes an advisor review." |
| 4:40 | **Demo mode → Plan → Monitor + Advisor** → **Request advisor review** → **Sign off as advisor** (panel above) | "They upgrade. Now our advisor reviews the key person recommendation and signs it off. No insurance sold, no commission: the review doesn't depend on selling insurance." |
| 5:00 | Story 2: **04 Price** → **Business interruption** → **Request placement** on Insurer C (Recommended) → **Approve placement (simulated advisor)** | "Business interruption is different: they want the cover. Placing insurance is intermediation, so a licensed advisor always reviews it, in every plan, financed by the commission we disclose on every quote." |
| 5:20 | **06 Report** → set **Prepared for** to *Bank / lender* → **Advisor review** → **Company signature** → **Issue final report** | "An advisor-reviewed report: the advisor signs, then the managing director. Final: report ID, version, fingerprint and QR code. The warnings stay in the analysis; the plan hint never appears in the PDF." Optional: **Export PDF**. |
| 5:45 | **Open verify page** | "The bank scans the QR code: report PE-2026-0142, advisor-reviewed, who reviewed and signed it, and when." |
| 5:55 | Close | "From company data to a reviewed risk report. The AI does the routine, a human where it matters. See the gap before it costs." |

**If something goes wrong:** Demo mode → **Jump to fully connected state**, then continue at 1:35.

**Plans in the demo:** the script starts in the Monitor plan (set automatically when systems are connected) and switches to Monitor + Advisor at 4:40 with **Demo mode → Plan**. In Get to know there is no branding; in Get to know and Monitor the advisor-reviewed report is locked with an upgrade button. Open the verify page with the button (or the link under the QR code) on the presenting laptop: verification is simulated in this browser.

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
src/logic/               Risk engine, benchmark, earnings, alerts, review and checks, Swiss formatting
src/state/               Demo state (React context + localStorage)
src/components/          Design system and shared components
src/components/report/   Report: cover, branding panel, report type and review options, signatures, status bar
src/assets/              Fictitious Holzbau Brunner logo (branding preset)
src/pages/               One file per screen (Verify.tsx = QR code verification page)
.github/workflows/       GitHub Pages deployment
vite.config.ts           REPO_NAME (repository name for the GitHub Pages path)
```

Built with Vite, React, TypeScript, Tailwind CSS, React Router (HashRouter, so refreshing any page works on GitHub Pages), Recharts, lucide-react and qrcode.react. Design follows the pitch deck: DM Sans, navy and blue palette, flat and calm.
