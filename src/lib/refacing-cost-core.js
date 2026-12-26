// Cabinet refacing cost math: layout presets, door materials, regional labor, add-ons, and four paths.
// Replacement totals reuse the semi-custom prices from prices.js so this page never disagrees with
// /kitchen-cabinet-cost-calculator/. Linear feet follow the site rule: one foot of wall with cabinets,
// counted once. A 10 × 10 L-shaped kitchen is 20 linear feet. tests/refacing-cost.mjs loads this file.

const REFACE_PRESETS = [
  { id: 'galley', name: 'Galley (Small)', size: 'Small', lf: 14, doors: 14, drawers: 5, shape: 0,
    blurb: 'Two facing runs. About 14 doors and 5 drawer fronts.' },
  { id: 'lshape', name: '10×10 L-Shape (Standard)', size: 'Standard', lf: 20, doors: 20, drawers: 7, shape: 1,
    blurb: 'The usual 10 × 10 kitchen. About 20 doors and 7 drawer fronts.' },
  { id: 'ushape', name: 'U-Shape (Medium)', size: 'Medium', lf: 28, doors: 28, drawers: 10, shape: 2,
    blurb: 'Three walls of cabinets. About 28 doors and 10 drawer fronts.' },
  { id: 'island', name: 'L-Shape + Island (Large)', size: 'Large', lf: 34, doors: 34, drawers: 12, shape: 1,
    blurb: 'An L-shaped kitchen plus an island. About 34 doors and 12 drawer fronts.' },
];
const REFACE_DEFAULT_PRESET = 'lshape';
const REFACE_DEFAULT_MATERIAL = 'veneer';
const REFACE_DEFAULT_PATH = 'pro';

const REFACE_REGIONS = [
  { id: 'avg', name: 'National Average', short: 'National Average', mult: 1, note: '1.00× labor' },
  { id: 'low', name: 'Lower-Cost Markets — South/Midwest', short: 'South / Midwest', mult: 0.88, note: '0.88× labor' },
  { id: 'high', name: 'Higher-Cost Markets — Northeast/West Coast', short: 'Northeast / West Coast', mult: 1.18, note: '1.18× labor' },
  { id: 'metro', name: 'Major Metro High-Cost', short: 'Major Metro', mult: 1.3, note: '1.30× labor' },
];

const REFACE_MATERIALS = [
  { id: 'rtf', name: 'Rigid Thermofoil (RTF) / Laminate', short: 'RTF / Laminate',
    note: 'Most budget-friendly. Smooth, wipeable, and the usual starter reface.',
    life: '10 to 15 years',
    diyDoor: [28, 55], diyDrawer: [16, 32], diyBox: [18, 40], diyHinge: [6, 12],
    proDoor: [65, 110], proDrawer: [32, 60], proBox: [38, 75], proHinge: [10, 18],
    proLaborDoor: [55, 85], proLaborDrawer: [28, 42], proLaborBox: [60, 100] },
  { id: 'veneer', name: 'Real Wood Veneer', short: 'Wood veneer',
    note: 'Mid-range standard. Maple, oak or cherry veneer on the boxes, with matching doors.',
    life: '15 to 20 years',
    diyDoor: [50, 105], diyDrawer: [30, 62], diyBox: [30, 70], diyHinge: [8, 18],
    proDoor: [90, 170], proDrawer: [45, 85], proBox: [45, 95], proHinge: [12, 22],
    proLaborDoor: [50, 90], proLaborDrawer: [25, 45], proLaborBox: [55, 110] },
  { id: 'solid', name: 'Solid Wood Shaker Doors + Veneer Boxes', short: 'Solid wood',
    note: 'Premium. Solid wood doors and drawer fronts, with veneer on the existing boxes.',
    life: '20 to 30 years',
    diyDoor: [75, 150], diyDrawer: [42, 85], diyBox: [35, 80], diyHinge: [8, 18],
    proDoor: [130, 220], proDrawer: [65, 110], proBox: [48, 90], proHinge: [12, 20],
    proLaborDoor: [52, 85], proLaborDrawer: [26, 42], proLaborBox: [58, 100] },
];

// Painting keeps the existing doors, so material does not change this path.
const REFACE_PAINT = {
  doorMat: [18, 32], drawerMat: [8, 16], boxMat: [18, 35],
  doorLabor: [50, 120], drawerLabor: [22, 60], boxLabor: [28, 85],
};

const REFACE_ADDONS = {
  drawers: { id: 'drawers', name: 'New dovetail drawer boxes', labor: true,
    hint: 'Replaces worn boxes along with the new fronts. Priced per drawer.' },
  hardware: { id: 'hardware', name: 'Soft-close concealed hinges & new pulls/knobs', labor: false,
    hint: 'Quieter hinges and new pulls. Materials only; DIY paths assume you fit them.' },
  trim: { id: 'trim', name: 'Matching crown molding, light rail & toe-kick veneer', labor: true,
    hint: 'Crown, light rail and toe-kick skins, about $12 to $40 per linear foot.' },
};

const REFACE_PATHS = [
  { id: 'paint', name: 'Pro Cabinet Painting', short: 'Painting' },
  { id: 'diy', name: 'DIY Cabinet Refacing', short: 'DIY refacing' },
  { id: 'pro', name: 'Pro Cabinet Refacing', short: 'Pro refacing' },
  { id: 'replace', name: 'Full Semi-Custom Replacement', short: 'Replacement' },
];

const refaceNear = (a, b) => Math.abs(a - b) < 1e-6;
const refaceClampLf = lf => {
  const n = Number(lf);
  if (!isFinite(n) || n <= 0) return 20;
  return Math.min(200, Math.max(1, n));
};
const refaceClampCount = (n, fallback, max) => {
  const v = Number(n);
  if (!isFinite(v) || v < 0) return fallback;
  return Math.min(max, Math.round(v));
};
const refaceMul = (pair, n) => [pair[0] * n, pair[1] * n];
const refaceAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const refaceScaleLabor = (pair, mult) => [pair[0] * mult, pair[1] * mult];
const refaceZero = () => [0, 0];

function refacePresetById(id) {
  return REFACE_PRESETS.find(p => p.id === id) || null;
}
function refaceRegionById(id) {
  return REFACE_REGIONS.find(r => r.id === id) || REFACE_REGIONS[0];
}
function refaceMaterialById(id) {
  return REFACE_MATERIALS.find(m => m.id === id) || REFACE_MATERIALS.find(m => m.id === REFACE_DEFAULT_MATERIAL);
}
function refaceMatchPreset(lf) {
  const n = Number(lf);
  return REFACE_PRESETS.find(p => refaceNear(p.lf, n)) || null;
}
function refaceCountsFromLf(lf, preset) {
  const n = refaceClampLf(lf);
  if (preset && refaceNear(preset.lf, n)) return { doors: preset.doors, drawers: preset.drawers };
  return { doors: Math.max(1, Math.round(n)), drawers: Math.max(0, Math.round(n * 7 / 20)) };
}
function refaceTierByKey(prices, k) {
  return (prices && prices.TIERS || []).find(t => t.k === k);
}

function refaceFrontsCost(doors, drawers, lf, doorPair, drawerPair, boxPair) {
  return refaceAdd(refaceAdd(refaceMul(doorPair, doors), refaceMul(drawerPair, drawers)), refaceMul(boxPair, lf));
}

function refaceAddonRange(id, doors, drawers, lf, laborMult, pathId) {
  if (id === 'drawers') {
    if (pathId === 'replace') return refaceZero();
    const mat = refaceMul([45, 95], drawers);
    if (pathId === 'diy') return mat;
    return refaceAdd(mat, refaceScaleLabor(refaceMul([40, 80], drawers), laborMult));
  }
  if (id === 'hardware') {
    if (pathId === 'replace') return refaceZero();
    const mat = refaceAdd(refaceMul([12, 24], doors), refaceMul([6, 14], drawers));
    if (pathId === 'diy') return mat;
    return refaceAdd(mat, refaceScaleLabor(refaceAdd(refaceMul([8, 18], doors), refaceMul([4, 10], drawers)), laborMult));
  }
  if (id === 'trim') {
    return refaceScaleLabor(refaceMul([12, 40], lf), laborMult);
  }
  return refaceZero();
}
function refaceAddonsTotal(doors, drawers, lf, selected, laborMult, pathId) {
  const ids = Array.isArray(selected) ? selected : [];
  return ids.reduce((sum, id) => refaceAdd(sum, refaceAddonRange(id, doors, drawers, lf, laborMult, pathId)), refaceZero());
}

function refaceRound(x) {
  return Math.round(x / 100) * 100;
}
function refaceRoundPair(pair) {
  return [refaceRound(pair[0]), refaceRound(pair[1])];
}
function refaceRangeText(pair) {
  const a = refaceRound(pair[0]), b = refaceRound(pair[1]);
  const usd = n => '$' + Math.round(n).toLocaleString('en-US');
  return a === b ? usd(a) : usd(a) + ' to ' + usd(b);
}

function refacePath(id, name, materials, labor, addons, lf, doors, drawers, install) {
  // Round each displayed row first, then add those rows so the breakdown never drifts by $100.
  const mat = refaceRoundPair(materials);
  const lab = refaceRoundPair(labor);
  const extra = refaceRoundPair(addons);
  const total = refaceAdd(refaceAdd(mat, lab), extra);
  return { id, name, materials: mat, labor: lab, addons: extra, total, perLf: refaceMul(total, 1 / lf), doors, drawers, install };
}

// o: lf, region, material, addons, doors, drawers (optional exact counts)
function estimateRefacingCost(o, prices) {
  const lf = refaceClampLf(o && o.lf);
  const region = refaceRegionById(o && o.region);
  const laborMult = region.mult;
  const material = refaceMaterialById(o && o.material);
  const addons = Array.isArray(o && o.addons) ? o.addons.filter(id => REFACE_ADDONS[id]) : [];
  const preset = refaceMatchPreset(lf);
  const guessed = refaceCountsFromLf(lf, preset);
  const doors = o && o.doors != null && o.doors !== '' ? refaceClampCount(o.doors, guessed.doors, 200) : guessed.doors;
  const drawers = o && o.drawers != null && o.drawers !== '' ? refaceClampCount(o.drawers, guessed.drawers, 120) : guessed.drawers;

  const paintMat = refaceFrontsCost(doors, drawers, lf, REFACE_PAINT.doorMat, REFACE_PAINT.drawerMat, REFACE_PAINT.boxMat);
  const paintLabor = refaceScaleLabor(refaceFrontsCost(doors, drawers, lf, REFACE_PAINT.doorLabor, REFACE_PAINT.drawerLabor, REFACE_PAINT.boxLabor), laborMult);
  const paintAdd = refaceAddonsTotal(doors, drawers, lf, addons, laborMult, 'paint');

  const diyMat = refaceAdd(
    refaceFrontsCost(doors, drawers, lf, material.diyDoor, material.diyDrawer, material.diyBox),
    refaceMul(material.diyHinge, doors)
  );
  const diyLabor = refaceZero();
  const diyAdd = refaceAddonsTotal(doors, drawers, lf, addons, laborMult, 'diy');

  const proMat = refaceAdd(
    refaceFrontsCost(doors, drawers, lf, material.proDoor, material.proDrawer, material.proBox),
    refaceMul(material.proHinge, doors)
  );
  const proLabor = refaceScaleLabor(
    refaceFrontsCost(doors, drawers, lf, material.proLaborDoor, material.proLaborDrawer, material.proLaborBox),
    laborMult
  );
  const proAdd = refaceAddonsTotal(doors, drawers, lf, addons, laborMult, 'pro');

  const semi = refaceTierByKey(prices, 'semi') || { cab: [250, 750], labor: [75, 200] };
  const replaceMat = refaceMul(semi.cab, lf);
  const replaceLabor = refaceScaleLabor(refaceMul(semi.labor, lf), laborMult);
  const replaceAdd = refaceAddonsTotal(doors, drawers, lf, addons, laborMult, 'replace');

  const paths = {
    paint: refacePath('paint', REFACE_PATHS[0].name, paintMat, paintLabor, paintAdd, lf, doors, drawers, 'pro'),
    diy: refacePath('diy', REFACE_PATHS[1].name, diyMat, diyLabor, diyAdd, lf, doors, drawers, 'diy'),
    pro: refacePath('pro', REFACE_PATHS[2].name, proMat, proLabor, proAdd, lf, doors, drawers, 'pro'),
    replace: refacePath('replace', REFACE_PATHS[3].name, replaceMat, replaceLabor, replaceAdd, lf, doors, drawers, 'pro'),
  };

  const savings = {};
  ['paint', 'diy', 'pro', 'replace'].forEach(id => {
    const p = paths[id].total, r = paths.replace.total;
    savings[id] = id === 'replace' ? [0, 0] : [Math.max(0, r[0] - p[0]), Math.max(0, r[1] - p[1])];
  });

  return { lf, doors, drawers, guessed, region, laborMult, material, addons, preset, paths, savings };
}
