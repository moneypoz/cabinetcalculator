// Plywood sheet math. Inlined into the plywood page after cabinet-core.js, which provides pack().
// A simple frameless box: sides run full height, top and bottom sit between them (butt joints).
// No toe kick, doors, drawers or face frame. Those are on the cabinet calculator.
// 3/4 plywood is 23/32 in actual, 1/2 is 15/32, 1/4 backs are 7/32. Same actual sizes as the cabinet calculator.
// Shelf: (W − 2T − 1/16) by (depth − back − 1), set 1 in back from the front.
// A 1/4 back nails over the back edges, so every other part loses that thickness from its depth.
// Sheet count uses pack(): a real layout with one blade width per cut, then the same spare-sheet rule
// as the cabinet calculator (buy enough that the parts are at most 100% − allowance of the sheets).
const MATS = {
  '3/4': { key: '3/4', t: 0.71875, name: '3/4 plywood (23/32 actual)', buy: '3/4 birch plywood', cls: '--ply' },
  '1/2': { key: '1/2', t: 0.46875, name: '1/2 plywood (15/32 actual)', buy: '1/2 plywood', cls: '--sheet' },
  '1/4': { key: '1/4', t: 0.21875, name: '1/4 plywood (7/32 actual)', buy: '1/4 in plywood for backs', cls: '--bk' },
};
function sheetLetter(i) {
  let s = '', n = i + 1;
  while (n > 0) { n--; s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26); }
  return s;
}
// layoutCount sheets already hold the parts. Buy at least that many, and enough that
// used * (1 + allowance) fits, matching sheetGroups() in cabinet-core.js.
function sheetsToBuy(layoutCount, usedArea, sheetArea, extraPct) {
  if (!layoutCount || !(sheetArea > 0)) return 0;
  return Math.max(layoutCount, Math.ceil(usedArea * (1 + extraPct / 100) / sheetArea - 1e-9));
}
function boxPanels(box) {
  const mat = MATS[box.thick];
  const errors = [];
  const q = Math.round(box.qty);
  if (!mat) return { panels: [], errors: ['Pick 3/4 or 1/2 plywood.'] };
  if (!(box.w > 0 && box.h > 0 && box.d > 0) || !(q >= 1)) return { panels: [], errors: ['Enter a width, height, depth and how many.'] };
  const T = mat.t, B = box.back ? MATS['1/4'].t : 0, dp = box.d - B;
  const pref = box.label ? box.label + ' ' : '';
  const panels = [];
  const add = (name, l, w, n, m, rot) => {
    if (!(l > 0.5) || !(w > 0.5)) { errors.push(pref + name + ' comes out too small. Check the size and the plywood thickness.'); return; }
    panels.push({ name: pref + name, l, w, q: n * q, mat: m, rot: !!rot });
  };
  add('Side', box.h, dp, 2, box.thick, false);
  add('Top', box.w - 2 * T, dp, 1, box.thick, false);
  add('Bottom', box.w - 2 * T, dp, 1, box.thick, false);
  const ns = Math.round(box.shelves || 0);
  if (ns > 0) add('Shelf', box.w - 2 * T - 1 / 16, dp - 1, ns, box.thick, false);
  if (box.back) add('Back', box.h, box.w, 1, '1/4', true);
  return { panels, errors };
}
// parts: {name, l, w, q, mat, rot}. opt: {SL, SW, k, grain, extra}
function sheetJob(parts, opt) {
  const SL = opt.SL, SW = opt.SW, k = opt.k, grain = !!opt.grain, extra = opt.extra;
  const sheetArea = SL * SW;
  const buckets = {};
  const rows = [];
  const errors = [];
  parts.forEach(p => {
    if (!MATS[p.mat]) { errors.push('Pick 3/4 or 1/2 plywood.'); return; }
    const q = Math.round(p.q);
    if (!(p.l > 0) || !(p.w > 0) || !(q >= 1)) { errors.push('Each part needs a length, a width and a quantity.'); return; }
    const id = sheetLetter(rows.length);
    rows.push({ id, name: p.name, q, l: p.l, w: p.w, mat: p.mat });
    if (!buckets[p.mat]) buckets[p.mat] = [];
    for (let n = 0; n < q; n++) buckets[p.mat].push({ l: p.l, w: p.w, id, name: p.name, rot: !!p.rot });
  });
  const groups = ['3/4', '1/2', '1/4'].filter(m => buckets[m]).map(m => {
    const pcs = buckets[m];
    const layout = pack(pcs, SL, SW, k, grain);
    const placed = layout.sheets.reduce((t, s) => t + s.items.reduce((u, it) => u + it.l * it.w, 0), 0);
    const n = layout.sheets.length;
    const buy = sheetsToBuy(n, placed, sheetArea, extra);
    layout.over.forEach(p => errors.push(p.id + ' (' + p.name + ', ' + p.l + ' × ' + p.w + ' in) is bigger than the sheet.'));
    return { mat: m, info: MATS[m], layout, used: placed, sheets: n, buy, waste: buy ? (buy * sheetArea - placed) / (buy * sheetArea) : 0 };
  });
  return { groups, rows, errors };
}
