const ORIGIN = 'https://cabinetcalculator.com';

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORIGIN + '/#organization',
        name: 'Cabinet Calculator',
        url: ORIGIN + '/',
        logo: ORIGIN + '/favicon.svg',
        email: 'hello@cabinetcalculator.com',
        description: 'Free cabinet cut list, plywood and shelf calculators for DIY builders.',
      },
      {
        '@type': 'WebSite',
        '@id': ORIGIN + '/#website',
        name: 'CabinetCalculator.com',
        url: ORIGIN + '/',
        publisher: { '@id': ORIGIN + '/#organization' },
      },
    ],
  };
}

export function webApp({ name, url, description, dateModified }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isAccessibleForFree: true,
    url,
    description,
    dateModified,
    author: { '@type': 'Organization', name: 'Cabinet Calculator', url: ORIGIN + '/' },
    provider: { '@type': 'Organization', name: 'Cabinet Calculator', url: ORIGIN + '/' },
  };
}

export function breadcrumbLd(name, pageUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Cabinet calculator', item: ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name, item: pageUrl },
    ],
  };
}
