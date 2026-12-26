// Pure kitchen cost math: presets, custom linear feet, regional labor multipliers, add-ons, and all 4 tiers.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const pricesSrc = fs.readFileSync(path.join(root, 'src/lib/prices.js'), 'utf8')
  .replace(/export const /g, 'const ');
const coreSrc = fs.readFileSync(path.join(root, 'src/lib/kitchen-cost-core.js'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(pricesSrc + '\n' + coreSrc + '\nthis.API={TIERS,COST_PRESETS,COST_REGIONS,COST_ADDONS,COST_DEFAULT_PRESET,COST_DEFAULT_TIER,costPresetById,costRegionById,costMatchPreset,costBoxesFromLf,costLfFromRuns,costAddonRange,costAddonsTotal,estimateKitchenCost,costClampLf};', ctx);
const A = ctx.API;
const prices = { TIERS: A.TIERS };
let errs = 0, n = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a.map(x => typeof x === 'object' ? JSON.stringify(x) : x)); };
const near = (a, b) => Math.abs(a - b) < 1e-6;
const pairNear = (a, b) => near(a[0], b[0]) && near(a[1], b[1]);
const check = (name, cond, extra) => { n++; if (!cond) bad(name, extra); };

check('default preset is L-shape', A.COST_DEFAULT_PRESET === 'lshape');
check('default tier is semi', A.COST_DEFAULT_TIER === 'semi');
check('four presets', A.COST_PRESETS.length === 4);
check('four regions', A.COST_REGIONS.length === 4);
check('national multiplier 1', A.costRegionById('avg').mult === 1);
check('low multiplier 0.88', A.costRegionById('low').mult === 0.88);
check('high multiplier 1.18', A.costRegionById('high').mult === 1.18);
check('metro multiplier 1.30', A.costRegionById('metro').mult === 1.3);

const galley = A.costPresetById('galley');
const lshape = A.costPresetById('lshape');
const ushape = A.costPresetById('ushape');
const island = A.costPresetById('island');
check('galley lf/boxes', galley.lf === 14 && galley.boxes === 7 && galley.baseLf + galley.wallLf === 14);
check('lshape lf/boxes', lshape.lf === 20 && lshape.boxes === 11 && lshape.baseLf + lshape.wallLf === 20);
check('ushape lf/boxes', ushape.lf === 28 && ushape.boxes === 14 && ushape.baseLf + ushape.wallLf === 28);
check('island lf/boxes', island.lf === 34 && island.boxes === 17 && island.baseLf + island.wallLf === 34);
check('runs add to lf', A.costLfFromRuns(12, 8) === 20 && A.costLfFromRuns(8, 6) === 14);
check('match L preset', A.costMatchPreset(20, 1) && A.costMatchPreset(20, 1).id === 'lshape');
check('custom lf is not a preset', A.costMatchPreset(16, 1) == null);
check('boxes from custom 16 lf', A.costBoxesFromLf(16) === 8);
check('boxes from L preset', A.costBoxesFromLf(20, lshape) === 11);

const diyMat = [1400, 2300];
const base = A.estimateKitchenCost({ lf: 20, region: 'avg', addons: [], diyMaterials: diyMat, shape: 1 }, prices);
check('default lf 20', base.lf === 20);
check('default boxes 11', base.boxes === 11);
check('four tiers', ['diy', 'stock', 'semi', 'custom'].every(k => base.tiers[k]));
check('DIY labor is zero', pairNear(base.tiers.diy.labor, [0, 0]));
check('DIY materials pass through', pairNear(base.tiers.diy.materials, diyMat));
check('DIY total is materials with no add-ons', pairNear(base.tiers.diy.total, diyMat));

const stock = prices.TIERS.find(t => t.k === 'stock');
const rta = prices.TIERS.find(t => t.k === 'rta');
const semi = prices.TIERS.find(t => t.k === 'semi');
const custom = prices.TIERS.find(t => t.k === 'custom');
check('stock/RTA materials span RTA low to stock high', pairNear(base.tiers.stock.materials, [rta.cab[0] * 20, stock.cab[1] * 20]));
check('stock cabinets-only stock line still 20 ft', pairNear(base.tiers.stock.stockMaterials, [stock.cab[0] * 20, stock.cab[1] * 20]));
check('semi materials 20 ft', pairNear(base.tiers.semi.materials, [semi.cab[0] * 20, semi.cab[1] * 20]));
check('custom materials 20 ft', pairNear(base.tiers.custom.materials, [custom.cab[0] * 20, custom.cab[1] * 20]));
check('semi labor national', pairNear(base.tiers.semi.labor, [semi.labor[0] * 20, semi.labor[1] * 20]));
check('semi total = materials + labor', pairNear(base.tiers.semi.total, [semi.cab[0] * 20 + semi.labor[0] * 20, semi.cab[1] * 20 + semi.labor[1] * 20]));
check('custom dearer than semi', base.tiers.custom.total[0] > base.tiers.semi.total[0]);
check('semi dearer than stock materials', base.tiers.semi.materials[0] > base.tiers.stock.stockMaterials[0]);
check('per lf semi', pairNear(base.tiers.semi.perLf, [base.tiers.semi.total[0] / 20, base.tiers.semi.total[1] / 20]));

A.COST_PRESETS.forEach(p => {
  const e = A.estimateKitchenCost({ lf: p.lf, region: 'avg', addons: [], diyMaterials: [p.lf * 70, p.lf * 115], shape: p.shape }, prices);
  check(p.id + ' lf', e.lf === p.lf);
  check(p.id + ' boxes', e.boxes === p.boxes);
  check(p.id + ' preset match', e.preset && e.preset.id === p.id);
  check(p.id + ' stock scales', pairNear(e.tiers.stock.stockMaterials, [stock.cab[0] * p.lf, stock.cab[1] * p.lf]));
  check(p.id + ' four totals rise', e.tiers.diy.total[0] < e.tiers.stock.total[0] && e.tiers.semi.materials[0] > e.tiers.stock.stockMaterials[0] && e.tiers.custom.materials[0] > e.tiers.semi.materials[0]);
});

const customLf = A.estimateKitchenCost({ lf: 16, region: 'avg', addons: [], diyMaterials: [1100, 1800] }, prices);
check('custom 16 lf', customLf.lf === 16 && customLf.preset == null);
check('custom 16 boxes', customLf.boxes === 8);
check('custom 16 semi materials', pairNear(customLf.tiers.semi.materials, [semi.cab[0] * 16, semi.cab[1] * 16]));

const low = A.estimateKitchenCost({ lf: 20, region: 'low', addons: [], diyMaterials: diyMat, shape: 1 }, prices);
const high = A.estimateKitchenCost({ lf: 20, region: 'high', addons: [], diyMaterials: diyMat, shape: 1 }, prices);
const metro = A.estimateKitchenCost({ lf: 20, region: 'metro', addons: [], diyMaterials: diyMat, shape: 1 }, prices);
check('region does not change cabinet materials', pairNear(low.tiers.semi.materials, base.tiers.semi.materials) && pairNear(metro.tiers.custom.materials, base.tiers.custom.materials));
check('region does not change DIY materials', pairNear(low.tiers.diy.materials, diyMat));
check('low labor is 0.88x', pairNear(low.tiers.semi.labor, [base.tiers.semi.labor[0] * 0.88, base.tiers.semi.labor[1] * 0.88]));
check('high labor is 1.18x', pairNear(high.tiers.semi.labor, [base.tiers.semi.labor[0] * 1.18, base.tiers.semi.labor[1] * 1.18]));
check('metro labor is 1.30x', pairNear(metro.tiers.custom.labor, [base.tiers.custom.labor[0] * 1.3, base.tiers.custom.labor[1] * 1.3]));
check('low installed total drops', low.tiers.semi.total[0] < base.tiers.semi.total[0]);
check('metro installed total rises', metro.tiers.semi.total[1] > base.tiers.semi.total[1]);
check('DIY total unchanged by region with no add-ons', pairNear(metro.tiers.diy.total, diyMat));

const tear = A.costAddonRange('tearout', 20, 1);
check('tear-out 20 ft uses per-foot and floor', tear[0] === Math.max(18 * 20, 350) && tear[1] === Math.max(50 * 20, 500));
const tearSmall = A.costAddonRange('tearout', 6, 1);
check('tear-out small kitchen uses the floor', tearSmall[0] === 350 && tearSmall[1] === 500);
const tearMetro = A.costAddonRange('tearout', 20, 1.3);
check('tear-out takes labor multiplier', pairNear(tearMetro, [tear[0] * 1.3, tear[1] * 1.3]));
const hw = A.costAddonRange('hardware', 20, 1.3);
check('hardware ignores labor multiplier', pairNear(hw, [12 * 20, 28 * 20]));
const trim = A.costAddonRange('trim', 20, 1);
check('trim 20 ft', pairNear(trim, [12 * 20, 40 * 20]));

const withAdds = A.estimateKitchenCost({ lf: 20, region: 'avg', addons: ['tearout', 'hardware', 'trim'], diyMaterials: diyMat, shape: 1 }, prices);
const extra = A.costAddonsTotal(20, ['tearout', 'hardware', 'trim'], 1);
check('addons total', pairNear(withAdds.extras, extra));
check('semi total includes addons', pairNear(withAdds.tiers.semi.total, [base.tiers.semi.total[0] + extra[0], base.tiers.semi.total[1] + extra[1]]));
check('DIY total includes addons', pairNear(withAdds.tiers.diy.total, [diyMat[0] + extra[0], diyMat[1] + extra[1]]));
check('unknown addon ignored', pairNear(A.estimateKitchenCost({ lf: 20, addons: ['nope'], diyMaterials: diyMat }, prices).extras, [0, 0]));

const diyInstall = A.estimateKitchenCost({ lf: 20, region: 'avg', addons: [], diyMaterials: diyMat, install: 'diy', shape: 1 }, prices);
check('stock DIY install labor 0', pairNear(diyInstall.tiers.stock.labor, [0, 0]));
check('stock DIY install total is materials', pairNear(diyInstall.tiers.stock.total, diyInstall.tiers.stock.materials));
check('stock pro total higher than DIY install', base.tiers.stock.proTotal[0] > base.tiers.stock.diyTotal[0]);

check('clamp low', A.costClampLf(0) === 20);
check('clamp high', A.costClampLf(500) === 200);
check('clamp keeps 14', A.costClampLf(14) === 14);

console.log(`kitchen cost math: ${n} checks, errors: ${errs}`);
process.exitCode = errs ? 1 : 0;
