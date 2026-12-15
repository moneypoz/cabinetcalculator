# cabinetcalculator.com

Free cabinet cut list calculator, built with Astro as a static site.

- `src/layouts/Base.astro`: shared head tags, styles and top bar.
- `src/pages/index.astro`: the cut list calculator (vanilla JS, inline).
- `src/lib/view3d.js`: the drag-to-turn 3D preview on the calculator pages (no libraries). `tests/view3d.cjs` checks its draw order.
- `src/lib/affiliate.js`: the Amazon Associates tag, in one constant.
- `public/`: robots.txt, favicon and self-hosted fonts. The sitemap is generated at build time.

Run locally: `npm install`, then `npm run dev`.

`npm run build` builds the site and then runs `npm test`. The tests read `dist/`, so a failing test fails the build.

Hosting: Cloudflare Pages, auto-deploys from `main`. Build command `npm run build`, output directory `dist`. Pages sets `NODE_ENV=production`, which would skip devDependencies. `.npmrc` sets `include=dev` so the build can install jsdom and run the tests. GitHub Actions (`.github/workflows/ci.yml`) runs the same build on pull requests.
