// Amazon Associates tracking tag. Swap this one constant if the tag changes.
export const AMAZON_TAG = 'cabinetcal-20';

// Required Associates disclosure. Use this sentence unchanged next to the links.
export const DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.';

/** Generic Amazon search URL. Prefer this over a specific product unless the product is certain. */
export function amazonUrl(query) {
  const url = new URL('https://www.amazon.com/s');
  url.searchParams.set('k', query);
  url.searchParams.set('tag', AMAZON_TAG);
  return url.href;
}
