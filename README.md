# QuoteFlow

A cleaning-business quotation calculator for independent residential cleaners (US). Built with React + TypeScript + Vite. No backend, no paid APIs, no AI, no accounts — everything is stored in the browser's `localStorage`.

## Features

- **Dashboard** – total quotes, pending quotes, estimated revenue, monthly chart, recent quotes
- **Quote builder** – customer name/email/phone/property address, bedrooms & bathrooms, standard / deep / move-out cleaning, optional extras (oven, fridge, windows…), discount, notes — with a live running total
- **Your own prices** – base rate, per-bedroom and per-bathroom rates per service; add, edit and delete extras (flat or per-item); minimum charge, sales tax, estimate validity, terms
- **Professional estimate** – business header, customer details, scope of work, itemised lines, totals, terms. **Print / Save PDF** uses the browser's print dialog (choose "Save as PDF")
- **History** – search, filter by status, sort, view, edit, duplicate, delete, export CSV
- **Backup** – download/restore a JSON backup; load sample data; delete all quotes
- Responsive: sidebar on desktop, bottom navigation on phones

Saved quotes keep the prices they were created with. Changing prices in Settings affects new quotes and quotes you edit.

## Run locally

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then builds to dist/
npm run preview    # serve the production build
```

Sample data loads on first visit. Reset it any time under **Settings → Your data**.

## Deploy to Cloudflare Pages

The app is a static site with hash-based routing (`#/quotes`), so no redirect rules are needed.

### Option A — Git (recommended, auto-deploys on push)

1. Push this folder to a GitHub or GitLab repository.
2. In the Cloudflare dashboard go to **Workers & Pages → Create → Pages → Connect to Git** and pick the repo.
3. Build settings:
   - **Framework preset:** Vite (or None)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variable:** `NODE_VERSION` = `20`
4. Click **Save and Deploy**. You'll get a `https://<project>.pages.dev` URL. Add a custom domain under **Custom domains**.

### Option B — Direct upload from your computer

```bash
npm install
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name quoteflow
```

Or drag the `dist` folder onto **Workers & Pages → Create → Pages → Upload assets**.

## Good to know

- Data lives in each browser on each domain. A new device, a different domain (e.g. moving from `*.pages.dev` to your own domain) or cleared browser data starts empty — use **Download backup** / **Restore from backup** to move it.
- `public/_headers` adds basic security and caching headers on Cloudflare Pages.

## Project layout

```
src/
  lib/pricing.ts      pricing formula (pure function)
  lib/storage.ts      localStorage load/save + validation of imported backups
  lib/sampleData.ts   default prices and sample quotes
  store.tsx           app state + persistence
  pages/              Dashboard, QuoteEditor, QuoteHistory, EstimateView, Settings
  components/         Shell, Icon, UI pieces, Toast
  styles.css          all styling, including print styles
```

## Pricing formula

```
subtotal = base + bedrooms × rate + bathrooms × rate + extras   (raised to the minimum charge if lower)
discount = subtotal × discount%
tax      = (subtotal − discount) × tax%
total    = subtotal − discount + tax
```
