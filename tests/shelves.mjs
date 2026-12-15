// Exact shelf spacing, 32 mm holes and the sag formula, including one published number.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const code = fs.readFileSync(path.join(root, 'src/lib/shelf-core.js'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(code + '\nthis.API={MATERIALS,LOADS,sagAmount,sagPublished36,evenShelves,systemHoles,planShelves,PITCH_MM,SETBACK_MM,HOLE_MM,MM};', ctx);
const { MATERIALS, LOADS, sagAmount, sagPublished36, evenShelves, systemHoles, planShelves, PITCH_MM, SETBACK_MM, HOLE_MM, MM } = ctx.API;
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a); };
const near = (a, b) => Math.abs(a - b) < 1e-9;

if (PITCH_MM !== 32 || SETBACK_MM !== 37 || HOLE_MM !== 5) bad('32 mm constants');
if (!near(MATERIALS.ply34.t, 23 / 32) || !near(MATERIALS.ply12.t, 15 / 32)) bad('ply thickness');
if (MATERIALS.ply34.E !== 1.01e6 || MATERIALS.mdf.E !== 0.52e6 || MATERIALS.chip.E !== 0.40e6 || MATERIALS.oak.E !== 1.78e6) bad('E');
if (LOADS.light.lbPerFt !== 10 || LOADS.kitchen.lbPerFt !== 20 || LOADS.books.lbPerFt !== 40) bad('loads');

const pub = sagPublished36();
if (!near(pub.delta, 0.09216) || !near(pub.limit, 0.06) || pub.ok) bad('published 36 in', pub);
const at24 = sagAmount(24, 11.25, 0.75, 1e6, 20);
if (!near(at24.delta, 2764800 / 151875000) || !at24.ok) bad('24 in passes', at24);

// 23/32 sags more than a full 3/4 by (24/23)^3, because stiffness is thickness cubed
const real = sagAmount(36, 11.25, 23 / 32, 1.01e6, 20);
const ratio = Math.pow(24 / 23, 3) * (1e6 / 1.01e6);
if (!near(real.delta, 0.09216 * ratio)) bad('23/32 ratio', real.delta, 0.09216 * ratio);
if (!(sagAmount(36, 11.25, 15 / 32, 1.01e6, 20).delta > real.delta)) bad('1/2 sags more');
if (!(sagAmount(30, 11.25, 0.75, 0.52e6, 20).delta > sagAmount(30, 11.25, 0.75, 1.01e6, 20).delta)) bad('mdf');
if (!(sagAmount(30, 11.25, 0.75, 0.40e6, 20).delta > sagAmount(30, 11.25, 0.75, 0.52e6, 20).delta)) bad('chip');
if (!(sagAmount(30, 11.25, 0.75, 1.78e6, 20).delta < sagAmount(30, 11.25, 0.75, 1.01e6, 20).delta)) bad('oak');
// double the depth, half the sag, at the same pounds per foot
const deep = sagAmount(36, 22.5, 0.75, 1e6, 20);
if (!near(deep.delta * 2, pub.delta)) bad('depth', deep.delta);

const ev = evenShelves(30, 2, 0.75);
if (!near(ev.gap, 9.5) || ev.shelves.length !== 2) bad('gap', ev);
if (!near(ev.shelves[0].bottom, 9.5) || !near(ev.shelves[0].top, 10.25)) bad('shelf 1', ev.shelves[0]);
if (!near(ev.shelves[1].bottom, 19.75) || !near(ev.shelves[1].top, 20.5)) bad('shelf 2', ev.shelves[1]);
if (!near(ev.shelves[1].top + ev.gap, 30)) bad('fills the height');
const one = evenShelves(10, 1, 0.75);
if (!near(one.gap, 4.625) || !near(one.shelves[0].bottom, 4.625)) bad('one shelf', one);
const zero = evenShelves(30, 0, 0.75);
if (!near(zero.gap, 30) || zero.shelves.length) bad('no shelves', zero);
if (!evenShelves(3, 4, 0.75).error) bad('too thick');
if (!evenShelves(0, 1, 0.75).error) bad('bad height');

const holes = systemHoles(30, 0.75);
const pitch = 32 / 25.4;
if (!near(holes[0].y, pitch) || !near(holes[1].y, 2 * pitch)) bad('pitch', holes[0]);
const last = holes[holes.length - 1];
if (last.y + 0.75 > 30 + 1e-9) bad('hole too high', last);
if (systemHoles(30, 0.75).some((h, i) => i && h.k !== holes[i - 1].k + 1)) bad('hole index');
// k max: k * 32/25.4 + 0.75 <= 30
const kMax = Math.floor((30 - 0.75) * 25.4 / 32 + 1e-9);
if (holes.length !== kMax) bad('hole count', holes.length, kMax);

const plan = planShelves({ H: 30, n: 2, material: 'ply34', load: 'kitchen', span: 30, depth: 11.25, system32: false });
if (!near(plan.gap, (30 - 2 * (23 / 32)) / 3)) bad('plan gap', plan.gap);
if (plan.shelves.some(s => !near(s.hole, s.bottom))) bad('exact holes');
if (plan.pins !== 8) bad('pins', plan.pins);
if (plan.messages.includes('sag')) bad('30 in 3/4 should pass or be checked', plan.sag);
// record the real 23/32 result: it must match sagAmount exactly
if (!near(plan.sag.delta, sagAmount(30, 11.25, 23 / 32, 1.01e6, 20).delta)) bad('plan sag');

const sys = planShelves({ H: 30, n: 2, material: 'ply34', load: 'kitchen', span: 30, depth: 11.25, system32: true });
if (sys.snapError) bad('snap', sys.snapError);
const ideal = evenShelves(30, 2, 23 / 32);
sys.shelves.forEach((s, i) => {
  const want = Math.round(ideal.shelves[i].bottom / pitch);
  if (s.k !== want) bad('nearest hole', i, s.k, want, s.hole);
  if (!near(s.hole, s.k * pitch)) bad('hole height', s);
});
if (new Set(sys.shelves.map(s => s.k)).size !== sys.shelves.length) bad('duplicate hole');
if (!near(sys.setback, 37 / 25.4)) bad('setback');
if (sys.rowsClose) bad('11.25 depth fits two rows');
const tight = planShelves({ H: 30, n: 1, material: 'ply34', load: 'light', span: 20, depth: 2, system32: true });
if (!tight.rowsClose) bad('rows overlap on a 2 in shelf');

const long = planShelves({ H: 30, n: 2, material: 'ply34', load: 'kitchen', span: 36, depth: 11.25, system32: false });
if (!long.messages.includes('sag') || !long.messages.includes('edge') || long.messages.includes('divider')) bad('36 in warning', long.messages, long.sag);
const over36 = planShelves({ H: 30, n: 2, material: 'ply34', load: 'kitchen', span: 36.25, depth: 11.25, system32: false });
if (!over36.messages.includes('sag') || !over36.messages.includes('divider') || over36.messages.includes('edge')) bad('over 36 divider', over36.messages);
const edge = planShelves({ H: 30, n: 1, material: 'ply34', load: 'light', span: 33, depth: 11.25, system32: false });
if (edge.messages.includes('sag') || !edge.messages.includes('edge') || edge.messages.includes('divider')) bad('32 in edge', edge.messages, edge.sag);
const at32 = planShelves({ H: 30, n: 1, material: 'ply34', load: 'light', span: 32, depth: 11.25, system32: false });
if (at32.messages.includes('edge') || at32.messages.includes('divider')) bad('32 in is not over 32', at32.messages);
const halfLong = planShelves({ H: 24, n: 1, material: 'ply12', load: 'kitchen', span: 24, depth: 11.25, system32: false });
if (!halfLong.messages.includes('sag')) bad('1/2 at 24 should warn', halfLong.sag);
if (halfLong.messages.includes('edge')) bad('edge rule is for 3/4');

// five shelves in a short opening: not enough 32 mm holes
const crowded = planShelves({ H: 6, n: 5, material: 'mdf', load: 'light', span: 20, depth: 11.25, system32: true });
if (!crowded.snapError) bad('not enough holes', crowded);
// holes that do get used are unique and on the grid
const many = planShelves({ H: 60, n: 8, material: 'oak', load: 'books', span: 28, depth: 11.25, system32: true });
if (many.error || many.snapError) bad('many', many.error, many.snapError);
const ks = many.shelves.map(s => s.k);
if (new Set(ks).size !== ks.length) bad('unique', ks);
if (many.shelves.some(s => !near(s.hole, s.k * pitch) || s.hole + MATERIALS.oak.t > 60 + 1e-9)) bad('grid fit');
// openings still add up when not snapped
const sum = many.gap * (8 + 1) + 8 * MATERIALS.oak.t;
if (!near(sum, 60)) bad('openings fill 60', sum);

console.log(errs ? `shelves: ${errs} errors` : 'shelves: ok');
process.exitCode = errs ? 1 : 0;
