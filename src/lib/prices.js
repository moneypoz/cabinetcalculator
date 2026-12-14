// Prices for the kitchen cabinet cost calculator. Every number comes from a dated source listed in SOURCES and shown on the page.
// Update the numbers and CHECKED together, and re-run npm test (tests/cost.cjs checks the page's worked examples).
export const CHECKED = 'December 2026';

// Buying cabinets, US dollars per linear foot. A linear foot is one foot of wall with cabinets on it, counted once, appliance spaces
// included: HomeAdvisor counts a 10 x 10 ft kitchen as about 20 linear feet. cab = cabinets only, inst = installed (cabinets + labor).
// RTA has no installed figure in its source, so installed = RTA cabinets + HomeAdvisor's labor for stock cabinets.
export const TIERS = [
  { k: 'rta', name: 'RTA (ready to assemble)', note: 'Flat-packed. You or an installer puts them together.', cab: [60, 220], labor: [50, 100], src: [3, 2] },
  { k: 'stock', name: 'Stock', note: 'Ready-made sizes from a home center.', cab: [50, 100], inst: [100, 300], src: [1] },
  { k: 'semi', name: 'Semi-custom', note: 'Stock sizes with more styles, finishes and options.', cab: [75, 400], inst: [150, 650], src: [1] },
  { k: 'custom', name: 'Custom', note: 'Built to fit by a cabinet shop.', cab: [300, 750], inst: [500, 1200], src: [1] },
];

// Building your own: low and high price for each thing on the shopping list.
export const DIY = {
  case: [70, 90],     // 3/4 birch or hardwood plywood, 4 x 8 sheet (sources 4, 5)
  back: [30, 50],     // 1/4 hardwood plywood, 4 x 8 (sources 4, 5)
  dbox: [60, 75],     // 1/2 birch plywood for drawer boxes, 4 x 8 (source 4)
  dbox58: [70, 90],   // 5/8 plywood for undermount drawer boxes: priced like 3/4 (no separate source; it is not cheaper)
  dbot: [30, 50],     // 1/4 plywood for drawer bottoms
  hinge: [6.75, 9.5], // Blum soft-close clip top hinge, frameless full overlay: $13.49 to $18.99 a pair (sources 6, 7)
  side: [26, 28],     // pair of side-mount full extension slides: $26.30 a pair in a 10 pair pack to $27.99 a pair (sources 8, 9)
  under: [45, 50],    // pair of Blum Movento undermount slides, 12 to 21 in: $44.99 to $49.99 (source 10)
  pull: [5, 20],      // cabinet pull or knob (source 1)
  band: [40, 40],     // 250 ft roll of 13/16 birch iron-on edge banding (source 11)
  bandRoll: 250,
  misc: [5, 10],      // screws, glue and shelf pins per cabinet: our estimate
};

export const SOURCES = [
  { n: 1, name: 'HomeAdvisor, How Much Do Kitchen Cabinets Cost?', date: 'updated June 17, 2026', url: 'https://www.homeadvisor.com/cost/cabinets/', used: 'Stock, semi-custom and custom cabinets per linear foot, cabinets only and installed; a 10 × 10 kitchen is 20 to 25 linear feet; pulls $5 to $20.' },
  { n: 2, name: 'HomeAdvisor, Cabinet Installation Cost', date: 'checked December 2026', url: 'https://www.homeadvisor.com/cost/cabinets-and-countertops/install-cabinets/', used: 'Labor to install stock cabinets, $50 to $100 per linear foot.' },
  { n: 3, name: 'Next Day Cabinets, RTA Cabinets Cost Guide 2026 (a cabinet seller)', date: 'updated August 21, 2026', url: 'https://nextdaycabinets.com/rta-cabinets-cost-guide-2026/', used: 'RTA cabinets for a 10 × 10 kitchen, $1,200 to $4,400, about $60 to $220 per linear foot.' },
  { n: 4, name: 'CutListPal, How Much Does Plywood Cost?', date: 'Home Depot prices checked December 13, 2026', url: 'https://cutlistpal.com/how-much-does-plywood-cost/', used: '3/4 hardwood and birch plywood $69.67 to $86.44 a sheet, 1/2 birch $60.58 to $75.00, 1/4 hardwood $32.32 to $49.68.' },
  { n: 5, name: 'Plywood Calculator, Plywood and Lumber Prices', date: 'verified November 2026', url: 'https://plywood-calculator.com/guides/plywood-prices', used: '3/4 birch plywood $55 to $90 a sheet.' },
  { n: 6, name: 'Rockler, Blum Soft-Close Clip Top Hinge Kit for Frameless Cabinets', date: 'checked December 2026', url: 'https://www.rockler.com/blumreg-110deg-soft-close-blumotion-clip-top-overlay-hinges-for-frameless-cabinets-hinges', used: '$13.49 a pair (sale price).' },
  { n: 7, name: 'Woodcraft, Blum Clip Top Frameless Full Overlay Hinges with Blumotion', date: 'checked December 2026', url: 'https://www.woodcraft.com/products/blum-clip-top-hinges-for-frameless-cabinets-full-overlay-110-degree-with-blumotion-1-pair', used: '$18.99 a pair.' },
  { n: 8, name: 'Zoro, CSH 22 in soft-close full extension slides, 10 pairs', date: 'checked December 2026', url: 'https://www.zoro.com/csh-drawer-slide-22-in-side-mount-full-extension-soft-close-pk-20-39114522x10/i/G601010436', used: '$262.99 for 10 pairs ($26.30 a pair).' },
  { n: 9, name: 'Ace Hardware, Laurey 22 in full extension drawer slide', date: 'checked December 2026', url: 'https://www.acehardware.com/p/5040218', used: '$27.99 a pair.' },
  { n: 10, name: 'Rockler, Blum Movento soft-close undermount slides', date: 'checked December 2026', url: 'https://rockler.com/blum-movento-soft-close-undermount-drawer-slides-pairs', used: '$44.99 to $49.99 a pair, 12 to 21 in.' },
  { n: 11, name: 'Rockler, Hot Melt Edge Banding, 250 ft rolls', date: 'checked December 2026', url: 'https://www.rockler.com/hot-melt-edge-bandings-250-foot-rolls', used: 'Birch 13/16 in × 250 ft, $39.99.' },
];
