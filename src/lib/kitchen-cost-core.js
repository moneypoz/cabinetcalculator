// Kitchen cabinet cost math: layout presets, regional labor multipliers, add-ons, and the 4-tier estimate.
// Buying prices stay in prices.js. This file is inlined into the cost page after cabinet-core.js.
// Linear feet follow the site rule: one foot of wall with cabinets, counted once, appliance spaces included.
// A 10 × 10 L-shaped kitchen is 20 linear feet. tests/kitchen-cost.mjs loads this file in Node.

const COST_PRESETS = [
  { id: 'galley', name: 'Galley (Small)', size: 'Small', lf: 14, baseLf: 8, wallLf: 6, boxes: 7, shape: 0,
    blurb: 'Two facing runs. About 8 ft of base cabinets and 6 ft of wall cabinets.' },
  { id: 'lshape', name: '10×10 L-Shape (Standard)', size: 'Standard', lf: 20, baseLf: 12, wallLf: 8, boxes: 11, shape: 1,
    blurb: 'The usual 10 × 10 kitchen. About 12 ft of base cabinets and 8 ft of wall cabinets.' },
  { id: 'ushape', name: 'U-Shape (Medium)', size: 'Medium', lf: 28, baseLf: 16, wallLf: 12, boxes: 14, shape: 2,
    blurb: 'Three walls of cabinets. About 16 ft of base and 12 ft of wall cabinets.' },
  { id: 'island', name: 'L-Shape + Island (Large)', size: 'Large', lf: 34, baseLf: 20, wallLf: 14, boxes: 17, shape: 1,
    blurb: 'An L-shaped kitchen plus an island. About 20 ft of base and island runs, and 14 ft of wall cabinets.' },
];
const COST_DEFAULT_PRESET = 'lshape';

const COST_REGIONS = [
  { id: 'avg', name: 'National Average', short: 'National Average', mult: 1, note: '1.00× labor' },
  { id: 'low', name: 'Lower-Cost Markets — South/Midwest', short: 'South / Midwest', mult: 0.88, note: '0.88× labor' },
  { id: 'high', name: 'Higher-Cost Markets — Northeast/West Coast', short: 'Northeast / West Coast', mult: 1.18, note: '1.18× labor' },
  { id: 'metro', name: 'Major Metro High-Cost', short: 'Major Metro', mult: 1.3, note: '1.30× labor' },
];

// Add-on prices, US dollars. Tear-out uses a floor so a small kitchen still has a realistic minimum
// (Fixr: removing old cabinets $350 to $1,000). Hardware is materials. Tear-out and trim include labor, so they take the region multiplier.
const COST_ADDONS = {
  tearout: { id: 'tearout', name: 'Old cabinet tear-out & disposal', perLf: [18, 50], min: [350, 500], labor: true,
    hint: 'Scales with linear feet, from about $350 to $1,000 for a typical kitchen.' },
  hardware: { id: 'hardware', name: 'Soft-close hardware, pulls & hinges upgrade', perLf: [12, 28], labor: false,
    hint: 'About $12 to $28 per linear foot for quieter hinges, better pulls and soft-close slides.' },
  trim: { id: 'trim', name: 'Crown molding, toe-kick & trim', perLf: [12, 40], labor: true,
    hint: 'Fillers, toe-kick skins, scribe and crown, about $12 to $40 per linear foot.' },
};

const COST_TIERS = [
  { id: 'diy', name: 'DIY Plywood Build', short: 'DIY plywood' },
  { id: 'stock', name: 'Stock / RTA Cabinets', short: 'Stock / RTA' },
  { id: 'semi', name: 'Semi-Custom Cabinets', short: 'Semi-custom' },
  { id: 'custom', name: 'Full Custom Cabinets', short: 'Custom' },
];
const COST_DEFAULT_TIER = 'semi';

const costNear = (a, b) => Math.abs(a - b) < 1e-6;
const costClampLf = lf => {
  const n = Number(lf);
  if (!isFinite(n) || n <= 0) return 20;
  return Math.min(200, Math.max(1, n));
};
const costPair = (a, b) => [a, b];
const costMul = (pair, n) => [pair[0] * n, pair[1] * n];
const costAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const costScaleLabor = (pair, mult) => [pair[0] * mult, pair[1] * mult];

function costPresetById(id) {
  return COST_PRESETS.find(p => p.id === id) || null;
}
function costRegionById(id) {
  return COST_REGIONS.find(r => r.id === id) || COST_REGIONS[0];
}
function costMatchPreset(lf, shape) {
  const n = Number(lf);
  return COST_PRESETS.find(p => costNear(p.lf, n) && (shape == null || p.shape === shape)) || null;
}
function costBoxesFromLf(lf, preset) {
  if (preset && costNear(preset.lf, lf)) return preset.boxes;
  return Math.max(1, Math.round(costClampLf(lf) / 2));
}
function costLfFromRuns(baseLf, wallLf) {
  const b = Math.max(0, Number(baseLf) || 0), w = Math.max(0, Number(wallLf) || 0);
  return costClampLf(b + w);
}
function costAddonRange(id, lf, laborMult) {
  const a = COST_ADDONS[id];
  if (!a) return [0, 0];
  let r = costMul(a.perLf, lf);
  if (a.min) r = [Math.max(r[0], a.min[0]), Math.max(r[1], a.min[1])];
  if (a.labor) r = costScaleLabor(r, laborMult);
  return r;
}
function costAddonsTotal(lf, selected, laborMult) {
  const ids = Array.isArray(selected) ? selected : [];
  return ids.reduce((sum, id) => costAdd(sum, costAddonRange(id, lf, laborMult)), [0, 0]);
}
function costTierByKey(prices, k) {
  return (prices.TIERS || []).find(t => t.k === k);
}

// o: lf, region, addons (array of ids), diyMaterials [low, high] or null, boxes, install ('diy'|'pro') for stock/RTA
function estimateKitchenCost(o, prices) {
  const lf = costClampLf(o && o.lf);
  const region = costRegionById(o && o.region);
  const laborMult = region.mult;
  const addons = Array.isArray(o && o.addons) ? o.addons.filter(id => COST_ADDONS[id]) : [];
  const extras = costAddonsTotal(lf, addons, laborMult);
  const preset = costMatchPreset(lf, o && o.shape);
  const boxes = o && o.boxes > 0 ? o.boxes : costBoxesFromLf(lf, preset);
  const rta = costTierByKey(prices, 'rta');
  const stock = costTierByKey(prices, 'stock');
  const semi = costTierByKey(prices, 'semi');
  const custom = costTierByKey(prices, 'custom');
  const diyMat = o && o.diyMaterials && o.diyMaterials[1] > 0 ? o.diyMaterials.slice() : costMul([70, 115], lf);
  const stockInstall = o && o.install === 'diy' ? 'diy' : 'pro';

  const diyLabor = [0, 0];
  const diyTotal = costAdd(diyMat, extras);

  const stockMat = [rta.cab[0] * lf, stock.cab[1] * lf];
  const stockLaborPro = costScaleLabor([stock.labor[0] * lf, Math.max(stock.labor[1], rta.labor[1]) * lf], laborMult);
  const stockLabor = stockInstall === 'diy' ? [0, 0] : stockLaborPro;
  const stockTotal = costAdd(costAdd(stockMat, stockLabor), extras);

  const semiMat = costMul(semi.cab, lf);
  const semiLabor = costScaleLabor(costMul(semi.labor, lf), laborMult);
  const semiTotal = costAdd(costAdd(semiMat, semiLabor), extras);

  const customMat = costMul(custom.cab, lf);
  const customLabor = costScaleLabor(costMul(custom.labor, lf), laborMult);
  const customTotal = costAdd(costAdd(customMat, customLabor), extras);

  const tiers = {
    diy: { id: 'diy', name: COST_TIERS[0].name, materials: diyMat, labor: diyLabor, addons: extras, total: diyTotal,
      perLf: costMul(diyTotal, 1 / lf), boxes, install: 'diy' },
    stock: { id: 'stock', name: COST_TIERS[1].name, materials: stockMat, labor: stockLabor, laborPro: stockLaborPro,
      addons: extras, total: stockTotal, diyTotal: costAdd(stockMat, extras), proTotal: costAdd(costAdd(stockMat, stockLaborPro), extras),
      perLf: costMul(stockTotal, 1 / lf), boxes, install: stockInstall,
      rtaMaterials: costMul(rta.cab, lf), stockMaterials: costMul(stock.cab, lf) },
    semi: { id: 'semi', name: COST_TIERS[2].name, materials: semiMat, labor: semiLabor, addons: extras, total: semiTotal,
      perLf: costMul(semiTotal, 1 / lf), boxes, install: 'pro' },
    custom: { id: 'custom', name: COST_TIERS[3].name, materials: customMat, labor: customLabor, addons: extras, total: customTotal,
      perLf: costMul(customTotal, 1 / lf), boxes, install: 'pro' },
  };
  return { lf, boxes, region, laborMult, addons, extras, preset, tiers, stockInstall };
}
