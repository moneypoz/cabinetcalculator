# cabinetcalculator.com

Free cabinet cut list calculator, built with Astro as a static site.

- `src/layouts/Base.astro`: shared head tags, styles and top bar.
- `src/pages/index.astro`: the cut list calculator (vanilla JS, inline).
- `src/lib/view3d.js`: the drag-to-turn 3D preview on the calculator pages (no libraries). `tests/view3d.cjs` checks its draw order.
- `src/lib/affiliate.js`: the Amazon Associates tag, in one constant.
- `public/`: robots.txt, `_headers`, favicon, self-hosted fonts, and the free 3-inch cabinet planning spreadsheet. The sitemap is generated at build time.
- `scripts/build-cabinet-spreadsheet.py`: regenerates `public/3-inch-cabinet-planning-spreadsheet.xlsx`.
- `src/pages/embed/`: public embed landing page, plus the iframe widget at `/embed/kitchen-cabinet-cost/`.

Run locally: `npm install`, then `npm run dev`.

`npm run build` builds the site and then runs `npm test`. The tests read `dist/`, so a failing test fails the build.

Hosting: Cloudflare Pages, auto-deploys from `main`. Build command `npm run build`, output directory `dist`. Pages sets `NODE_ENV=production`, which would skip devDependencies. `.npmrc` sets `include=dev` so the build can install jsdom and run the tests. GitHub Actions (`.github/workflows/ci.yml`) runs the same build on pull requests.

## Email signups

The form at the bottom of each page posts to `/api/subscribe`, a Cloudflare Pages Function. Addresses are stored in the D1 database `cabinetcalculator-signups` (binding `SIGNUPS`) on the site's Cloudflare account. No mailing service is in the loop, so nothing is sent automatically. The list is there for you to email people the printable cut list and notes about new calculators.

View it in the Cloudflare dashboard: Storage → D1 → cabinetcalculator-signups → Console.

```sql
SELECT email, created_at, page, updated_at FROM signups ORDER BY created_at DESC;
```

Or, from a machine logged into that Cloudflare account:

```bash
npx wrangler d1 execute cabinetcalculator-signups --remote --command "SELECT email, created_at, page, updated_at FROM signups ORDER BY created_at DESC"
```

Delete a row to unsubscribe someone. The privacy page tells people to email hello@cabinetcalculator.com.
