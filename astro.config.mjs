import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_UPDATED } from './src/lib/site.js';

export default defineConfig({
  site: 'https://cabinetcalculator.com',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap({
    filter: (page) => !page.includes('/404') && !page.includes('/embed/kitchen-cabinet-cost'),
    lastmod: new Date(`${SITE_UPDATED}T00:00:00.000Z`),
    // Canonicals use a trailing slash. Keep the sitemap on the same URLs.
    serialize(item) {
      const u = new URL(item.url);
      if (u.pathname !== '/' && !u.pathname.endsWith('/')) u.pathname += '/';
      return { ...item, url: u.href };
    },
  })],
});
