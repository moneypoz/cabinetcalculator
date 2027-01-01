// How-to videos and guides. Append a row when a new demo or article is published.
// Article pages live at /how-to/<slug>/ .
export const YT_CHANNEL = 'https://www.youtube.com/@cabinetcalculator';

export const WALKTHROUGH = {
  id: 'YxK3lx-Bidw',
  title: 'How to Use Cabinet Calculator: Free Cut List & Kitchen Walkthrough',
  description: 'A full walkthrough of the cut list calculator and a kitchen layout. If you want to try the same sizes, start on the home page and follow along.',
  href: '/',
  hrefLabel: 'Open the cabinet calculator',
};

export const DEMOS = [
  {
    id: 'ywdhl1T9VoY',
    title: 'How Many Sheets of Plywood for 4 Base Cabinets?',
    href: '/plywood-sheet-calculator/',
    hrefLabel: 'Plywood sheet calculator',
  },
  {
    id: 'k9McqplI5TQ',
    title: 'How Many Cabinets Fit on a 12-Foot Kitchen Wall?',
    href: '/kitchen-cabinet-calculator/',
    hrefLabel: 'Kitchen cabinet calculator',
  },
];

// { slug, title, summary } — slug becomes /how-to/<slug>/
export const GUIDES = [
  { slug: 'build-a-plywood-drawer-box', title: 'How to Build a Simple Plywood Drawer Box Step by Step', summary: 'Clearances you can trust, a worked 21 × 6 × 22 in cut list, and step-by-step assembly for side-mount or undermount slides.' },
  { slug: 'overlay-vs-inset-cabinet-doors', title: 'Overlay vs. Inset Cabinet Doors: How to Measure and Size Them', summary: 'Where to measure, the overlay and inset formulas, and worked sizes for a 30 in base pair and an 18 in wall door.' },
  { slug: 'paint-reface-or-replace-kitchen-cabinets', title: 'Paint, Reface, or Replace Kitchen Cabinets: How to Choose', summary: 'A 5-minute box check, a side-by-side comparison, and 10 × 10 costs for painting, refacing, or replacing.' },
  { slug: 'scribe-and-install-cabinet-filler-strip', title: 'How to Scribe and Install a Cabinet Filler Strip Against an Uneven Wall', summary: 'Measure a wavy wall, scribe a 2-1/2 in filler, and fasten it flush so doors and drawers clear.' },
  { slug: 'plywood-sheets-for-base-cabinets', title: 'How Many Sheets of Plywood Do You Need for Base Cabinets?', summary: 'Count sheets for base cabinets from the real part sizes, 23/32 in plywood, 1/8 in kerf, and a worked four-box example.' },
];

export function embedUrl(id) {
  return 'https://www.youtube-nocookie.com/embed/' + id;
}

export function guideHref(slug) {
  return '/how-to/' + slug + '/';
}
