import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_UPDATED } from './src/lib/site.js';

export default defineConfig({
  site: 'https://cabinetcalculator.com',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap({
    filter: (page) => !page.includes('/404'),
    lastmod: new Date(`${SITE_UPDATED}T00:00:00.000Z`),
  })],
});
