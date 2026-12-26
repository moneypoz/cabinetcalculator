// Pure refacing cost math: presets, materials, regions, add-ons, exact door counts,
// and agreement with the kitchen cost calculator's semi-custom replacement band.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const pricesSrc = fs.readFileSync(path.join(root, 'src/lib/prices.js'), 'utf8').replace(/export const /g, 'const ');
const kitchenSrc = fs.readFileSync(path.join(root, 'src/lib/kitchen-cost-core.js'), 'utf8');
const coreSrc = fs.readFileSync(path.join(root, 'src/lib/refacing-cost-core.js'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  pricesSrc + '\n' + kitchenSrc + '\n' + coreSrc +
  '\nthis.API={TIERS,COST_REGIONS,estimateKitchenCost,REFACE_PRESETS,REFACE_REGIONS,REFACE_MATERIALS,REFACE_ADDONS,REFACE_DEFAULT_PRESET,REFACE_DEFAULT_MATERIAL,REFACE_DEFAULT_PATH,refacePresetById,refaceRegionById,refaceMaterialById,refaceMatchPreset,refaceCountsFromLf,refaceAddonRange,refaceAddonsTotal,estimateRefacingCost,refaceClampLf,refaceRangeText,refaceRound,refaceRoundPair};',
  ctx
);
const A = ctx.API;
const prices = { TIERS: A.TIERS };
let errs = 0, n = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a.map(x => typeof x === 'object' ? JSON.stringify(x) : x)); };
const near = (a, b) => Math.abs(a - b) < 1e-6;
const pairNear = (a, b) => near(a[0], b[0]) && near(a[1], b[1]);
const check = (name, cond, extra) => { n++; if (!cond) bad(name, extra); };

check('default preset is L-shape', A.REFACE_DEFAULT_PRESET === 'lshape');
check('default material is veneer', A.REFACE_DEFAULT_MATERIAL === 'veneer');
check('default path is pro reface', A.REFACE_DEFAULT_PATH === 'pro');
check('four presets', A.REFACE_PRESETS.length === 4);
check('three materials', A.REFACE_MATERIALS.length === 3);
check('four regions', A.REFACE_REGIONS.length === 4);
check('national multiplier 1', A.refaceRegionById('avg').mult === 1);
check('low multiplier 0.88', A.refaceRegionById('low').mult === 0.88);
check('high multiplier 1.18', A.refaceRegionById('high').mult === 1.18);
check('metro multiplier 1.30', A.refaceRegionById('metro').mult === 1.3);
check('region multipliers match kitchen cost', A.REFACE_REGIONS.every((r, i) => r.mult === A.COST_REGIONS[i].mult && r.id === A.COST_REGIONS[i].id));

const galley = A.refacePresetById('galley');
const lshape = A.refacePresetById('lshape');
const ushape = A.refacePresetById('ushape');
const island = A.refacePresetById('island');
check('galley counts', galley.lf === 14 && galley.doors === 14 && galley.drawers === 5);
check('lshape counts', lshape.lf === 20 && lshape.doors === 20 && lshape.drawers === 7);
check('ushape counts', ushape.lf === 28 && ushape.doors === 28 && ushape.drawers === 10);
check('island counts', island.lf === 34 && island.doors === 34 && island.drawers === 12);
check('match L preset', A.refaceMatchPreset(20) && A.refaceMatchPreset(20).id === 'lshape');
check('custom lf is not a preset', A.refaceMatchPreset(16) == null);
check('counts from L preset', A.refaceCountsFromLf(20, lshape).doors === 20 && A.refaceCountsFromLf(20, lshape).drawers === 7);
check('counts from custom 16 lf', A.refaceCountsFromLf(16).doors === 16 && A.refaceCountsFromLf(16).drawers === 6);

const base = A.estimateRefacingCost({ lf: 20, region: 'avg', material: 'veneer', addons: [] }, prices);
check('default lf 20', base.lf === 20);
check('default doors 20', base.doors === 20);
check('default drawers 7', base.drawers === 7);
check('four paths', ['paint', 'diy', 'pro', 'replace'].every(k => base.paths[k]));
check('DIY labor is zero', pairNear(base.paths.diy.labor, [0, 0]));
check('paint cheaper than pro on the low end or overlapping', base.paths.paint.total[0] < base.paths.pro.total[0]);
check('DIY cheaper than pro', base.paths.diy.total[1] < base.paths.pro.total[1]);
check('pro cheaper than replacement high', base.paths.pro.total[1] < base.paths.replace.total[1]);
check('savings replace is zero', pairNear(base.savings.replace, [0, 0]));
check('pro savings positive', base.savings.pro[0] > 0 && base.savings.pro[1] > 0);

const kitchen = A.estimateKitchenCost({ lf: 20, region: 'avg', addons: [], shape: 1 }, prices);
check('10x10 replacement matches kitchen semi-custom', pairNear(base.paths.replace.total, kitchen.tiers.semi.total));
check('10x10 replacement is 6500 to 19000', pairNear(base.paths.replace.total, [6500, 19000]));
check('10x10 replacement display', A.refaceRangeText(base.paths.replace.total) === '$6,500 to $19,000');
check('10x10 replacement rows add up', pairNear(base.paths.replace.materials, [5000, 15000]) && pairNear(base.paths.replace.labor, [1500, 4000]));
check('10x10 pro rows add up', pairNear(base.paths.pro.materials, [3300, 6300]) && pairNear(base.paths.pro.labor, [2300, 4300]) && pairNear(base.paths.pro.total, [5600, 10600]));
check('10x10 pro savings from displayed totals', pairNear(base.savings.pro, [900, 8400]));

const paintBand = A.refaceRangeText(base.paths.paint.total);
const diyBand = A.refaceRangeText(base.paths.diy.total);
const proBand = A.refaceRangeText(base.paths.pro.total);
check('10x10 paint near 2000-6000', base.paths.paint.total[0] >= 1800 && base.paths.paint.total[1] <= 6500, paintBand);
check('10x10 DIY veneer near 1800-4500', base.paths.diy.total[0] >= 1600 && base.paths.diy.total[1] <= 4800, diyBand);
check('10x10 pro veneer in 5000-11500', base.paths.pro.total[0] >= 4500 && base.paths.pro.total[1] <= 12000, proBand);

A.REFACE_PRESETS.forEach(p => {
  const e = A.estimateRefacingCost({ lf: p.lf, region: 'avg', material: 'veneer', addons: [] }, prices);
  const k = A.estimateKitchenCost({ lf: p.lf, region: 'avg', addons: [], shape: p.shape }, prices);
  check(p.id + ' lf', e.lf === p.lf);
  check(p.id + ' doors', e.doors === p.doors);
  check(p.id + ' drawers', e.drawers === p.drawers);
  check(p.id + ' preset match', e.preset && e.preset.id === p.id);
  check(p.id + ' replacement display matches kitchen', A.refaceRangeText(e.paths.replace.total) === A.refaceRangeText(k.tiers.semi.total));
  check(p.id + ' four totals ordered', e.paths.diy.total[0] < e.paths.pro.total[0] && e.paths.pro.total[1] < e.paths.replace.total[1]);
  ['paint', 'diy', 'pro', 'replace'].forEach(id => {
    const t = e.paths[id];
    check(p.id + ' ' + id + ' rows add up', pairNear(t.total, [t.materials[0] + t.labor[0] + t.addons[0], t.materials[1] + t.labor[1] + t.addons[1]]));
    const save = id === 'replace' ? [0, 0] : [Math.max(0, e.paths.replace.total[0] - t.total[0]), Math.max(0, e.paths.replace.total[1] - t.total[1])];
    check(p.id + ' ' + id + ' savings match displayed totals', pairNear(e.savings[id], save));
  });
});

A.REFACE_MATERIALS.forEach(m => {
  const e = A.estimateRefacingCost({ lf: 20, region: 'avg', material: m.id, addons: [] }, prices);
  check(m.id + ' material selected', e.material.id === m.id);
  check(m.id + ' DIY materials positive', e.paths.diy.materials[0] > 0 && e.paths.diy.materials[1] > e.paths.diy.materials[0]);
  check(m.id + ' pro total above DIY', e.paths.pro.total[0] > e.paths.diy.total[0]);
  check(m.id + ' paint ignores material', pairNear(e.paths.paint.total, base.paths.paint.total));
  check(m.id + ' replacement ignores material', pairNear(e.paths.replace.total, base.paths.replace.total));
});
const rtf = A.estimateRefacingCost({ lf: 20, material: 'rtf', addons: [] }, prices);
const solid = A.estimateRefacingCost({ lf: 20, material: 'solid', addons: [] }, prices);
check('RTF cheaper than veneer DIY', rtf.paths.diy.total[0] < base.paths.diy.total[0]);
check('solid dearer than veneer pro', solid.paths.pro.total[1] > base.paths.pro.total[1]);
check('solid pro high near 11500', solid.paths.pro.total[1] <= 12500, A.refaceRangeText(solid.paths.pro.total));
check('RTF pro low near 5000', rtf.paths.pro.total[0] >= 4500 && rtf.paths.pro.total[0] <= 5500, A.refaceRangeText(rtf.paths.pro.total));

A.REFACE_REGIONS.forEach(r => {
  const e = A.estimateRefacingCost({ lf: 20, region: r.id, material: 'veneer', addons: [] }, prices);
  const k = A.estimateKitchenCost({ lf: 20, region: r.id, addons: [], shape: 1 }, prices);
  check(r.id + ' replacement display matches kitchen', A.refaceRangeText(e.paths.replace.total) === A.refaceRangeText(k.tiers.semi.total));
  check(r.id + ' materials ignore region', pairNear(e.paths.pro.materials, base.paths.pro.materials));
  check(r.id + ' DIY materials ignore region', pairNear(e.paths.diy.materials, base.paths.diy.materials));
  check(r.id + ' labor follows region', r.mult === 1 ? pairNear(e.paths.pro.labor, base.paths.pro.labor) : (r.mult < 1 ? e.paths.pro.labor[0] < base.paths.pro.labor[0] : e.paths.pro.labor[1] > base.paths.pro.labor[1]));
  ['paint', 'diy', 'pro', 'replace'].forEach(id => {
    const t = e.paths[id];
    check(r.id + ' ' + id + ' rows add up', pairNear(t.total, [t.materials[0] + t.labor[0] + t.addons[0], t.materials[1] + t.labor[1] + t.addons[1]]));
  });
});
const low = A.estimateRefacingCost({ lf: 20, region: 'low', material: 'veneer', addons: [] }, prices);
const metro = A.estimateRefacingCost({ lf: 20, region: 'metro', material: 'veneer', addons: [] }, prices);
check('low labor drops pro total', low.paths.pro.total[0] < base.paths.pro.total[0]);
check('metro labor raises replacement', metro.paths.replace.total[1] > base.paths.replace.total[1]);
check('DIY total unchanged by region with no add-ons', pairNear(metro.paths.diy.total, base.paths.diy.total));

const drawersAdd = A.refaceAddonRange('drawers', 20, 7, 20, 1, 'diy');
check('DIY drawer boxes materials only', pairNear(drawersAdd, [45 * 7, 95 * 7]));
const drawersPro = A.refaceAddonRange('drawers', 20, 7, 20, 1, 'pro');
check('pro drawer boxes include labor', pairNear(drawersPro, [45 * 7 + 40 * 7, 95 * 7 + 80 * 7]));
const drawersMetro = A.refaceAddonRange('drawers', 20, 7, 20, 1.3, 'pro');
check('drawer install takes labor multiplier', drawersMetro[1] > drawersPro[1]);
const hw = A.refaceAddonRange('hardware', 20, 7, 20, 1.3, 'diy');
check('DIY hardware ignores labor multiplier', pairNear(hw, [12 * 20 + 6 * 7, 24 * 20 + 14 * 7]));
const trim = A.refaceAddonRange('trim', 20, 7, 20, 1, 'pro');
check('trim 20 ft', pairNear(trim, [12 * 20, 40 * 20]));
check('replacement skips drawer boxes', pairNear(A.refaceAddonRange('drawers', 20, 7, 20, 1, 'replace'), [0, 0]));
check('replacement still takes trim', pairNear(A.refaceAddonRange('trim', 20, 7, 20, 1, 'replace'), [240, 800]));

const withAdds = A.estimateRefacingCost({ lf: 20, region: 'avg', material: 'veneer', addons: ['drawers', 'hardware', 'trim'] }, prices);
check('addons raise pro total', withAdds.paths.pro.total[0] > base.paths.pro.total[0]);
check('addons raise DIY total', withAdds.paths.diy.total[0] > base.paths.diy.total[0]);
check('replacement with only trim-capable addons: drawers/hardware skipped', pairNear(withAdds.paths.replace.addons, [200, 800]));
['paint', 'diy', 'pro', 'replace'].forEach(id => {
  const t = withAdds.paths[id];
  check('addons ' + id + ' rows add up', pairNear(t.total, [t.materials[0] + t.labor[0] + t.addons[0], t.materials[1] + t.labor[1] + t.addons[1]]));
  const save = id === 'replace' ? [0, 0] : [Math.max(0, withAdds.paths.replace.total[0] - t.total[0]), Math.max(0, withAdds.paths.replace.total[1] - t.total[1])];
  check('addons ' + id + ' savings match displayed totals', pairNear(withAdds.savings[id], save));
});
check('unknown addon ignored', pairNear(A.estimateRefacingCost({ lf: 20, addons: ['nope'] }, prices).paths.pro.addons, [0, 0]));
check('no addons keeps replacement band', pairNear(base.paths.replace.total, [6500, 19000]));

const override = A.estimateRefacingCost({ lf: 20, region: 'avg', material: 'veneer', addons: [], doors: 24, drawers: 9 }, prices);
check('override doors', override.doors === 24 && override.drawers === 9);
check('override raises pro materials', override.paths.pro.materials[0] > base.paths.pro.materials[0]);
check('override does not change replacement materials', pairNear(override.paths.replace.materials, base.paths.replace.materials));
check('override still matches kitchen replacement', A.refaceRangeText(override.paths.replace.total) === A.refaceRangeText(kitchen.tiers.semi.total));
const fewer = A.estimateRefacingCost({ lf: 20, doors: 12, drawers: 4, material: 'veneer' }, prices);
check('fewer fronts lower paint total', fewer.paths.paint.total[0] < base.paths.paint.total[0]);

const customLf = A.estimateRefacingCost({ lf: 16, region: 'avg', material: 'veneer', addons: [] }, prices);
const kitchen16 = A.estimateKitchenCost({ lf: 16, region: 'avg', addons: [], shape: 1 }, prices);
check('custom 16 lf', customLf.lf === 16 && customLf.preset == null);
check('custom 16 doors', customLf.doors === 16 && customLf.drawers === 6);
check('custom 16 replacement display matches kitchen', A.refaceRangeText(customLf.paths.replace.total) === A.refaceRangeText(kitchen16.tiers.semi.total));

check('clamp low', A.refaceClampLf(0) === 20);
check('clamp high', A.refaceClampLf(500) === 200);
check('clamp keeps 14', A.refaceClampLf(14) === 14);
check('per lf pro', pairNear(base.paths.pro.perLf, [base.paths.pro.total[0] / 20, base.paths.pro.total[1] / 20]));
check('pro total = materials + labor + addons', pairNear(base.paths.pro.total, [base.paths.pro.materials[0] + base.paths.pro.labor[0] + base.paths.pro.addons[0], base.paths.pro.materials[1] + base.paths.pro.labor[1] + base.paths.pro.addons[1]]));
['paint', 'diy', 'pro', 'replace'].forEach(id => {
  const t = base.paths[id];
  check('default ' + id + ' rows add up', pairNear(t.total, [t.materials[0] + t.labor[0] + t.addons[0], t.materials[1] + t.labor[1] + t.addons[1]]));
  check('default ' + id + ' totals are display-rounded', t.total[0] === A.refaceRound(t.total[0]) && t.total[1] === A.refaceRound(t.total[1]));
});
check('solid pro savings clamped at zero', solid.savings.pro[0] === 0 && solid.savings.pro[1] > 0);

console.log('10x10 national veneer:', {
  paint: A.refaceRangeText(base.paths.paint.total),
  diy: A.refaceRangeText(base.paths.diy.total),
  pro: A.refaceRangeText(base.paths.pro.total),
  replace: A.refaceRangeText(base.paths.replace.total),
  rtfPro: A.refaceRangeText(rtf.paths.pro.total),
  solidPro: A.refaceRangeText(solid.paths.pro.total),
  paintRaw: base.paths.paint.total,
  diyRaw: base.paths.diy.total,
  proRaw: base.paths.pro.total,
});
console.log(`refacing cost math: ${n} checks, errors: ${errs}`);
process.exitCode = errs ? 1 : 0;
