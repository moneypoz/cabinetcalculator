# cabinetcalculator.com

Free cabinet cut list calculator, built with Astro as a static site.

- `src/layouts/Base.astro`: shared head tags, styles and top bar.
- `src/pages/index.astro`: the cut list calculator (vanilla JS, inline).
- `public/`: robots.txt and favicon. The sitemap is generated at build time.

Run locally: `npm install`, then `npm run dev`.

Hosting: Cloudflare Workers (static assets, see `wrangler.jsonc`). Build command `npm run build`, deploy command `npx wrangler deploy`. On Cloudflare Pages instead: build command `npm run build`, output directory `dist`.
