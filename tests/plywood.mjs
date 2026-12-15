// Exact plywood sheet math: box parts, kerf, separate thicknesses, and the spare-sheet rule.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const code = fs.readFileSync(path.join(root, 'src/lib/cabinet-core.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'src/lib/plywood-core.js'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(code + '\nthis.API={MATS,boxPanels,sheetJob,sheetsToBuy,pack};', ctx);
const { MATS, boxPanels, sheetJob, sheetsToBuy } = ctx.API;
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a); };
const near = (a, b) => Math.abs(a - b) < 1e-9;
const opt = (extra = 10, grain = true, k = 0.125) => ({ SL: 96, SW: 48, k, grain, extra });

if (!near(MATS['3/4'].t, 23 / 32) || !near(MATS['1/2'].t, 15 / 32) || !near(MATS['1/4'].t, 7 / 32)) bad('actual thickness');

const box = boxPanels({ w: 30, h: 34.5, d: 24, shelves: 1, qty: 1, thick: '3/4', back: false });
if (box.errors.length) bad('box errors', box.errors);
const by = name => box.panels.find(p => p.name === name);
const side = by('Side'), top = by('Top'), bot = by('Bottom'), shelf = by('Shelf');
if (!side || side.q !== 2 || !near(side.l, 34.5) || !near(side.w, 24)) bad('side', side);
if (!top || !near(top.l, 28.5625) || !near(top.w, 24) || top.q !== 1) bad('top', top);
if (!bot || !near(bot.l, 28.5625) || !near(bot.w, 24)) bad('bottom', bot);
if (!shelf || !near(shelf.l, 28.5) || !near(shelf.w, 23) || shelf.q !== 1) bad('shelf', shelf);
if (box.panels.some(p => p.mat !== '3/4')) bad('3/4 mat');

const half = boxPanels({ w: 30, h: 34.5, d: 24, shelves: 1, qty: 1, thick: '1/2' });
const htop = half.panels.find(p => p.name === 'Top');
const hshelf = half.panels.find(p => p.name === 'Shelf');
if (!htop || !near(htop.l, 29.0625)) bad('1/2 top', htop);
if (!hshelf || !near(hshelf.l, 29)) bad('1/2 shelf', hshelf);
if (near(htop.l, top.l)) bad('thickness should change the top');

const two = boxPanels({ w: 30, h: 34.5, d: 24, shelves: 1, qty: 2, thick: '3/4' });
if (two.panels.find(p => p.name === 'Side').q !== 4 || two.panels.find(p => p.name === 'Shelf').q !== 2) bad('qty');

const backed = boxPanels({ w: 30, h: 34.5, d: 24, shelves: 1, qty: 1, thick: '3/4', back: true });
const bs = backed.panels.find(p => p.name === 'Side');
const back = backed.panels.find(p => p.name === 'Back');
if (!bs || !near(bs.w, 24 - 7 / 32)) bad('back shortens the side', bs);
if (!back || back.mat !== '1/4' || !back.rot || !near(back.l, 34.5) || !near(back.w, 30)) bad('back panel', back);
if (backed.panels.filter(p => p.mat === '3/4').length !== 4) bad('box parts stay 3/4');

const none = boxPanels({ w: 30, h: 34.5, d: 24, shelves: 0, qty: 1, thick: '3/4' });
if (none.panels.some(p => p.name === 'Shelf') || none.panels.length !== 3) bad('no shelf', none.panels);

const tiny = boxPanels({ w: 30, h: 20, d: 0.5, shelves: 1, qty: 1, thick: '3/4' });
if (!tiny.errors.length || tiny.panels.some(p => p.name === 'Shelf')) bad('shelf setback', tiny);

if (sheetsToBuy(0, 0, 4608, 10) !== 0) bad('buy zero');
if (sheetsToBuy(1, 4608, 4608, 0) !== 1) bad('full sheet no spare');
if (sheetsToBuy(1, 4608, 4608, 10) !== 2) bad('full sheet needs spare');
if (sheetsToBuy(1, 4320, 4608, 10) !== 2) bad('90x48 spare');
if (sheetsToBuy(1, 4320, 4608, 0) !== 1) bad('90x48 no spare');

function job(parts, extra, grain, k) {
  return sheetJob(parts, opt(extra, grain, k));
}
function one(l, w, mat = '3/4', q = 1, rot = false) {
  return { name: 'Panel', l, w, q, mat, rot };
}

const full = job([one(96, 48)], 0);
if (full.groups.length !== 1 || full.groups[0].sheets !== 1 || full.groups[0].buy !== 1 || !near(full.groups[0].waste, 0)) bad('full sheet', full.groups[0]);
const fullSpare = job([one(96, 48)], 10);
if (fullSpare.groups[0].sheets !== 1 || fullSpare.groups[0].buy !== 2) bad('full sheet spare', fullSpare.groups[0].sheets, fullSpare.groups[0].buy);
if (!near(fullSpare.groups[0].waste, (2 * 4608 - 4608) / (2 * 4608))) bad('full waste', fullSpare.groups[0].waste);

const ninety = job([one(90, 48)], 10);
if (ninety.groups[0].sheets !== 1 || ninety.groups[0].buy !== 2) bad('90 buy', ninety.groups[0]);
if (!near(ninety.groups[0].waste, (9216 - 4320) / 9216) || !near((9216 - 4320) / 9216, 0.53125)) bad('90 waste');

const pair0 = job([one(48, 48, '3/4', 2)], 0, true, 0);
if (pair0.groups[0].sheets !== 1) bad('two 48x48 no kerf', pair0.groups[0].sheets);
const pairK = job([one(48, 48, '3/4', 2)], 0, true, 0.125);
if (pairK.groups[0].sheets !== 2) bad('kerf splits the pair', pairK.groups[0].sheets);

const four = job([one(24, 48, '3/4', 4)], 0);
if (four.groups[0].sheets !== 2) bad('four 24x48', four.groups[0].sheets);
const placed4 = four.groups[0].layout.sheets.reduce((t, s) => t + s.items.length, 0);
if (placed4 !== 4) bad('four placed', placed4);

const turned = job([one(48, 96)], 0, true);
if (turned.groups[0].sheets !== 0 || turned.groups[0].layout.over.length !== 1) bad('grain blocks rotation', turned.groups[0]);
const loose = job([one(48, 96)], 0, false);
if (loose.groups[0].sheets !== 1 || loose.groups[0].layout.over.length) bad('rotation allowed', loose.groups[0]);

const mix = job([one(10, 10, '3/4'), one(10, 10, '1/2')], 0);
if (mix.groups.length !== 2 || mix.groups[0].mat !== '3/4' || mix.groups[1].mat !== '1/2') bad('separate sheets', mix.groups.map(g => g.mat));
if (mix.groups.some(g => g.sheets !== 1 || g.layout.sheets.some(s => s.items.length !== 1))) bad('no sharing', mix.groups);

const over = job([one(97, 10)], 0);
if (over.groups[0].sheets !== 0 || !over.errors.length) bad('oversize', over);

// a real box packs without overlaps, and the buy count matches the spare rule
const packed = sheetJob(box.panels, opt(10));
if (packed.errors.length) bad('box pack errors', packed.errors);
const g = packed.groups[0];
const area = box.panels.reduce((t, p) => t + p.l * p.w * p.q, 0);
if (g.sheets < Math.ceil(area / 4608 - 1e-9)) bad('below area bound', g.sheets, area);
if (g.buy !== sheetsToBuy(g.sheets, g.used, 4608, 10)) bad('buy formula');
if (!near(g.used, area)) bad('area placed', g.used, area);
const ids = packed.rows.map(r => r.id).join('');
if (ids !== 'ABCD') bad('ids', ids);

function overlaps(group, k) {
  for (const s of group.layout.sheets) for (const a of s.items) {
    if (a.x < -1e-9 || a.y < -1e-9 || a.x + a.l > 96 + 1e-9 || a.y + a.w > 48 + 1e-9) return 'oob';
    for (const b of s.items) if (a !== b) {
      const hit = a.x < b.x + b.l - 1e-9 && b.x < a.x + a.l - 1e-9 && a.y < b.y + b.w - 1e-9 && b.y < a.y + a.w - 1e-9;
      const gap = a.x >= b.x + b.l + k - 1e-9 || b.x >= a.x + a.l + k - 1e-9 || a.y >= b.y + b.w + k - 1e-9 || b.y >= a.y + a.w + k - 1e-9;
      if (hit) return 'overlap';
      if (!gap && k > 0) return 'kerf';
    }
  }
  return '';
}
if (overlaps(g, 0.125)) bad('box layout', overlaps(g, 0.125));
if (g.sheets !== 2 || g.buy !== 2 || !near(g.used, 3682.5)) bad('example box', g.sheets, g.buy, g.used);

// seeded random panels: every part that fits is placed, nothing overlaps, kerf is kept, buy matches
function rnd(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const r = rnd(340);
let checked = 0;
for (let i = 0; i < 200; i++) {
  const k = [0, 0.0625, 0.125][i % 3];
  const grain = i % 2 === 0;
  const extra = [0, 10][i % 2];
  const parts = [];
  const n = 1 + Math.floor(r() * 8);
  for (let j = 0; j < n; j++) {
    const l = Math.round((4 + r() * 40) * 8) / 8;
    const w = Math.round((4 + r() * 20) * 8) / 8;
    parts.push({ name: 'P' + j, l, w, q: 1 + Math.floor(r() * 3), mat: j % 5 === 0 ? '1/2' : '3/4' });
  }
  const res = sheetJob(parts, opt(extra, grain, k));
  checked++;
  for (const group of res.groups) {
    const pcs = group.layout.sheets.reduce((t, s) => t + s.items.length, 0) + group.layout.over.length;
    const want = parts.filter(p => p.mat === group.mat).reduce((t, p) => t + p.q, 0);
    if (pcs !== want) bad('count', pcs, want);
    const why = overlaps(group, k);
    if (why) bad(why, i);
    const used = group.layout.sheets.reduce((t, s) => t + s.items.reduce((u, it) => u + it.l * it.w, 0), 0);
    if (!near(used, group.used)) bad('used');
    if (group.buy !== sheetsToBuy(group.sheets, group.used, 4608, extra)) bad('random buy');
    if (group.sheets < Math.ceil(group.used / 4608 - 1e-9)) bad('random area');
    if (group.buy && (group.waste < -1e-9 || group.waste >= 1)) bad('waste range', group.waste);
  }
}
if (checked !== 200) bad('loop');

console.log(errs ? `plywood: ${errs} errors` : 'plywood: ok');
process.exitCode = errs ? 1 : 0;
