// Prices for the kitchen cabinet cost calculator. Every number comes from a dated source listed in SOURCES and shown on the page.
// Update the numbers and CHECKED together, and re-run npm test (tests/cost.cjs checks the page's worked examples).
export const CHECKED = 'December 2026';
// Day the price table was last revised (see the About page). Schema dateModified uses this; the page still shows CHECKED.
export const CHECKED_ISO = '2026-12-14';

// Buying cabinets, US dollars per linear foot. A linear foot is one foot of wall with cabinets on it, counted once, appliance spaces
// included: cabinet sellers price a standard 10 x 10 ft L-shaped kitchen as 20 ft of wall (source 5). cab = cabinets only, from
// real store prices and 2026 10 x 10 prices; labor = installing them (for RTA, also putting them together). Installed = cab + labor.
// Cost guides built from homeowner reports (HomeAdvisor, Angi) give lower figures; they are shown on the page for comparison.
export const TIERS = [
  { k: 'rta', name: 'RTA (ready to assemble)', note: 'Flat-packed, all-wood. You or an installer puts them together.', cab: [90, 375], labor: [75, 240] },
  { k: 'stock', name: 'Stock', note: 'Ready-made sizes from a home center, like Home Depot or Lowe\u2019s.', cab: [125, 400], labor: [75, 200] },
  { k: 'semi', name: 'Semi-custom', note: 'Stock sizes with more styles, finishes and options.', cab: [250, 750], labor: [75, 200] },
  { k: 'custom', name: 'Custom', note: 'Built to fit by a cabinet shop.', cab: [600, 1500], labor: [75, 200] },
];
// what a cabinet job usually adds (sources 3, 6)
export const EXTRAS = 'Also budget for tax, delivery ($0 to $800), trim, fillers and end panels ($200 to $1,000) and removing old cabinets ($350 to $1,000).';

// Building your own: low and high price for each thing on the shopping list.
export const DIY = {
  case: [70, 90],     // 3/4 birch or hardwood plywood, 4 x 8 sheet (sources 9, 10)
  back: [30, 50],     // 1/4 hardwood plywood, 4 x 8 (sources 9, 10)
  dbox: [60, 75],     // 1/2 birch plywood for drawer boxes, 4 x 8 (source 9)
  dbox58: [70, 90],   // 5/8 plywood for undermount drawer boxes: priced like 3/4 (no separate source; it is not cheaper)
  dbot: [30, 50],     // 1/4 plywood for drawer bottoms
  hinge: [6.75, 9.5], // Blum soft-close clip top hinge, frameless full overlay: $13.49 to $18.99 a pair (sources 11, 12)
  side: [26, 28],     // pair of side-mount full extension slides: $26.30 a pair in a 10 pair pack to $27.99 a pair (sources 13, 14)
  under: [45, 50],    // pair of Blum Movento undermount slides, 12 to 21 in: $44.99 to $49.99 (source 15)
  pull: [5, 20],      // cabinet pull or knob (source 17)
  band: [40, 40],     // 250 ft roll of 13/16 birch iron-on edge banding (source 16)
  bandRoll: 250,
  misc: [5, 10],      // screws, glue and shelf pins per cabinet: our estimate
  finish: [10, 25],   // primer and paint, or clear coat, per cabinet: our estimate
};

export const SOURCES = [
  { n: 1, name: 'Home Depot, Hampton Bay Shaker 30 in assembled base cabinet', date: 'checked December 2026', url: 'https://www.homedepot.com/p/Hampton-Bay-Shaker-30-in-W-x-24-in-D-x-34-5-in-H-Assembled-Base-Kitchen-Cabinet-in-Java-with-Ball-Bearing-Drawer-Glides-KB30-SJM/204310776', used: '$278.52 for one 30 in base cabinet, the cheapest in-stock line.' },
  { n: 2, name: 'Home Depot, Hampton Bay 30 × 30 in assembled wall cabinet', date: 'checked December 2026', url: 'https://www.homedepot.com/p/Hampton-Bay-Hampton-30-in-W-x-12-in-D-x-30-in-H-Assembled-Wall-Kitchen-Cabinet-in-Satin-White-KW3030-SW/325134688', used: '$219.00. A base and wall cabinet together cost about $200 per foot of wall before trim, panels and tax.' },
  { n: 3, name: 'Quik Cabinets, How Much Does a 10x10 Kitchen Cost in 2026? (a cabinet seller)', date: 'April 11, 2026', url: 'https://quikcabinets.com/blogs/kitchen-remodeling-guides/how-much-does-a-10x10-kitchen-cost-in-2026', used: 'Cabinets only for a 10 × 10: RTA $1,800 to $5,500, Home Depot in-stock $4,000 to $10,000, semi-custom $8,000 to $15,000, custom $15,000 to $25,000+. Installing $1,500 to $4,000. Shipping $0 to $800+, trim $200 to $1,000.' },
  { n: 4, name: 'USA Cabinet Store, How Much Does a 10×10 Kitchen Remodel Cost in 2026? (a cabinet seller)', date: 'updated October 2026', url: 'https://www.usacabinetstore.com/10x10-kitchen-remodel/', used: 'Per linear foot: stock $120 to $400, semi-custom $200 to $700, custom $500 to $1,500+. Installing a 10 × 10 $1,500 to $3,000. Imported cabinets carry a 25% tariff, rising to 50% on January 1, 2027.' },
  { n: 5, name: 'Best Online Cabinets, 10x10 Kitchen Cabinet Cost (a cabinet seller)', date: 'checked December 2026', url: 'https://www.bestonlinecabinets.com/10x10-kitchen-cabinet-cost', used: 'A 10 × 10 is 20 ft of wall. RTA sets $2,276 to $7,886, cabinets only.' },
  { n: 6, name: 'Fixr, Kitchen Cabinet Installation Cost', date: 'updated January 22, 2026', url: 'https://www.fixr.com/costs/cabinets-installation', used: 'Installers charge $50 to $200 per linear foot; removing old cabinets $350 to $1,000. Average job $7,000, most $4,000 to $14,000.' },
  { n: 7, name: 'Angi, How Much Does Cabinet Installation Cost?', date: 'updated October 16, 2026', url: 'https://www.angi.com/articles/wood-kitchen-cabinets-types-costs-and-installation.htm', used: 'Average reported job $6,189, most $1,936 to $10,769. These include small and partial jobs, so they run lower than a full kitchen.' },
  { n: 8, name: 'RTA Cabinet Store, Artisan Shaker 10x10 Kitchen', date: 'checked December 2026', url: 'https://www.rtacabinetstore.com/RTA-Kitchen-Cabinets/item/10X10-SA', used: '$1,560.92 on sale (regular $2,081.23); assembly $75 per cabinet.' },
  { n: 9, name: 'CutListPal, How Much Does Plywood Cost?', date: 'Home Depot prices checked December 13, 2026', url: 'https://cutlistpal.com/how-much-does-plywood-cost/', used: '3/4 hardwood and birch plywood $69.67 to $86.44 a sheet, 1/2 birch $60.58 to $75.00, 1/4 hardwood $32.32 to $49.68.' },
  { n: 10, name: 'Plywood Calculator, Plywood and Lumber Prices', date: 'verified November 2026', url: 'https://plywood-calculator.com/guides/plywood-prices', used: '3/4 birch plywood $55 to $90 a sheet.' },
  { n: 11, name: 'Rockler, Blum Soft-Close Clip Top Hinge Kit for Frameless Cabinets', date: 'checked December 2026', url: 'https://www.rockler.com/blumreg-110deg-soft-close-blumotion-clip-top-overlay-hinges-for-frameless-cabinets-hinges', used: '$13.49 a pair (sale price).' },
  { n: 12, name: 'Woodcraft, Blum Clip Top Frameless Full Overlay Hinges with Blumotion', date: 'checked December 2026', url: 'https://www.woodcraft.com/products/blum-clip-top-hinges-for-frameless-cabinets-full-overlay-110-degree-with-blumotion-1-pair', used: '$18.99 a pair.' },
  { n: 13, name: 'Zoro, CSH 22 in soft-close full extension slides, 10 pairs', date: 'checked December 2026', url: 'https://www.zoro.com/csh-drawer-slide-22-in-side-mount-full-extension-soft-close-pk-20-39114522x10/i/G601010436', used: '$262.99 for 10 pairs ($26.30 a pair).' },
  { n: 14, name: 'Ace Hardware, Laurey 22 in full extension drawer slide', date: 'checked December 2026', url: 'https://www.acehardware.com/p/5040218', used: '$27.99 a pair.' },
  { n: 15, name: 'Rockler, Blum Movento soft-close undermount slides', date: 'checked December 2026', url: 'https://rockler.com/blum-movento-soft-close-undermount-drawer-slides-pairs', used: '$44.99 to $49.99 a pair, 12 to 21 in.' },
  { n: 16, name: 'Rockler, Hot Melt Edge Banding, 250 ft rolls', date: 'checked December 2026', url: 'https://www.rockler.com/hot-melt-edge-bandings-250-foot-rolls', used: 'Birch 13/16 in × 250 ft, $39.99.' },
  { n: 17, name: 'HomeAdvisor, How Much Do Kitchen Cabinets Cost?', date: 'updated June 17, 2026', url: 'https://www.homeadvisor.com/cost/cabinets/', used: 'Pulls $5 to $20. Its per-foot cabinet prices (stock $50 to $100 cabinets only, $100 to $300 installed) are below current store prices, so we do not use them.' },
];
