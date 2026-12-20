# VariHub — Digital & Hotel Tax Platform (demo prototype)

A complete front end for filing and paying **digital-services tax** and **hotel tax**, with a
monitoring console for the **tax authority**. Every screen works in **English, සිංහල and தமிழ்**.

> **This is a demonstration prototype.** It is not an official government service. Every
> company, person, figure, receipt and certificate in it is sample data, and no real payment
> is processed. "VariHub" is a placeholder product name — change it in one place (see *Rebranding*).

---

## Deploy to Vercel

**Option A — Vercel CLI (fastest)**

```bash
npm install
npx vercel          # first run: log in and accept the defaults
npx vercel --prod   # publish the production URL
```

**Option B — Git**

1. Push this folder to a GitHub / GitLab / Bitbucket repository.
2. In Vercel choose **Add New → Project** and import the repository.
3. Keep the detected settings (Framework **Vite**, build `npm run build`, output `dist`) and deploy.

`vercel.json` already contains the single-page-app rewrite, so deep links such as
`/gov/compliance` work after a refresh. No environment variables are needed.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
npm run typecheck  # TypeScript check
npm run i18n:check # confirm en / si / ta dictionaries are in step
```

Requires Node 18 or newer.

## Demo accounts

The landing page and sign-in page have one-click demo buttons. Inside the app, the account menu
(top right) switches between the three at any time, and **Demo walkthrough** (bottom of the
sidebar) steps through the full cycle.

| Account | Sign-in | What is waiting |
|---|---|---|
| Hotel taxpayer — Amber Coast Hotels (Pvt) Ltd | `accounts@ambercoast.example` | A return to file, an amendment to make, a balance to pay |
| Digital platform taxpayer — StreamVista Inc. | `tax@streamvista.example` | Same, for a non-resident streaming service |
| Tax officer — Nimal Perera (Commissioner) | `n.perera@varihub.example` | Review queue, registrations, transfers, non-filers |

Any password works. Everything you do is saved in the browser (localStorage), so both sides of a
workflow stay in sync. **Settings → Reset sample data** restores the starting state.

## What is in it

**Public**
- Landing page with real photography (a Sri Lankan resort pool, a creator's phone on a tripod), animated photo transitions, a live tax estimator and a trilingual headline
- Sign-in, four-step business registration, public receipt / certificate verification

**Taxpayer portal** (`/app`)
- Dashboard: deadline countdown, balances, filing calendar, tax trend
- Return filing wizard with a live assessment slip, drafts, copy-last-period, late-filing penalty and interest, variance warning
- Amend-and-resubmit flow when an officer sends a return back
- Payments: card / bank transfer / QR (sandbox), part payments, stamped receipts with a verification QR code
- Properties (hotels) or platforms (digital), notices inbox, documents, tax clearance certificate, support requests, tax calculator, settings

**Tax authority console** (`/gov`)
- Revenue monitoring: collections by month and sector, province tile map, country of origin, filing status, work queue, activity feed, optional live simulation
- Taxpayer registry with risk scores, registration approval, taxpayer file (returns, payments, assets, documents, notices, audits)
- Return review: approve, request amendment or reject with a recorded reason, bulk approve
- Collections: confirm bank transfers, reconcile, refund
- Compliance and risk: filing compliance, overdue ageing, non-filers with bulk reminders, risk register
- Audit cases (drag-and-drop board), notices (targeted or bulk), reports with CSV export and print
- Tax rules (rates, due day, penalties — applied to every calculation), team and roles, activity log

**Across the product**
- English / Sinhala / Tamil on every screen, including dates, currency, notices and the activity log
- Light and dark themes, responsive down to mobile, keyboard-accessible, command palette (`Ctrl/⌘ K`)
- Every chart has a table view of the same numbers

## Tax rules used in the sample data

The defaults follow the levies that applied in Sri Lanka when this was built — 18% VAT on
digital services supplied by non-residents (in force from 1 July 2026, with supplies to
VAT-registered businesses excluded), and for hotels 18% VAT, 2.5% SSCL and 1% TDL — with returns
due on the 20th of the following month. The computation is deliberately simplified (each levy is
applied to the taxable value) and the penalty and interest rates are placeholders.
**Confirm every rate and rule with the client before production use**; all of them are editable
at `/gov/rules` and defined in `src/store/seed.ts` (`DEFAULT_RULES`).

## Project structure

```
src/
  i18n/            en.ts · si.ts · ta.ts dictionaries, formatting (money, dates, periods)
  store/
    types.ts       data model
    seed.ts        fictional sample data, generated relative to today
    store.ts       the "backend": every workflow action lives here
  lib/
    tax.ts         tax computation, periods, due dates, obligations, risk scoring
    analytics.ts   aggregates for the authority console
  components/      UI kit, charts, assessment slip, app shell
    Photo.tsx      photographs (list in src/lib/photos.json) with credits and a fallback
    art.tsx        floating icon tiles and the phone / guest-bill mock-ups
    motion.tsx     scroll reveals, counters, marquee (styles in src/motion.css)
  pages/
    public/        landing, sign-in, registration, verification
    taxpayer/      taxpayer portal
    authority/     tax authority console
```

Stack: React 18, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Recharts. Fonts are
self-hosted (Atkinson Hyperlegible Next, Noto Sans Sinhala, Noto Sans Tamil), so nothing is
fetched from a third party at runtime.

## Photographs

Every photograph is a real photo from [Unsplash](https://unsplash.com), free to use under the
Unsplash License. They are listed in `src/lib/photos.json` with the photographer and the source
page, and credited in the site footer.

- **Swap a photo:** replace its `src` (and `by` / `page`) in `src/lib/photos.json`.
- **Serve your own copies (recommended before going live):** run `npm run photos:download` once.
  It saves each photo to `public/photos/` and sets `"selfHosted": true`, so the site no longer
  depends on Unsplash being reachable. Commit the result and redeploy.
- By default the photos load straight from Unsplash's image server, so the visitor's browser
  needs to reach `images.unsplash.com`. If one fails to load, a plain brand-coloured panel shows
  in its place.
- The photos show real places and people who have no connection to the fictional businesses in
  the sample data.

## Connecting a real backend

All data access goes through the actions in `src/store/store.ts` (`saveReturn`, `reviewReturn`,
`pay`, `confirmPayment`, `reconcile`, `decideTaxpayer`, `sendNotice`, …). Replace the body of each
action with an API call and load the collections from the server instead of `buildSeed()`; the
pages do not need to change. Before going live you will also need real authentication and
role-based authorisation, a payment gateway integration, server-side validation of every
calculation, file storage for documents, and an audit trail kept on the server.

## Translations

`src/i18n/si.ts` and `src/i18n/ta.ts` cover every key in `en.ts` (`npm run i18n:check`
verifies this). They were written for the demo and **should be reviewed by native-speaking tax
staff before any public use**, particularly the statutory terms.

## Rebranding

- Product name and logo: `BrandMark` in `src/components/Shell.tsx`, plus `index.html` and `public/favicon.svg`
- Colours: the tokens at the top of `src/index.css` (light and dark)
- Sample taxpayers, officers and starting rates: `src/store/seed.ts`
