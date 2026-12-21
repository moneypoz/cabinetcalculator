// Filler strip math: one-side vs two-side split, narrow/wide warnings, fractions, metric.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const code = fs.readFileSync(path.join(root, 'src/lib/units.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'src/lib/filler-core.js'), 'utf8');
const ctx = { localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(ctx);
vm.runInContext(code + '\nthis.API={fillerPlan,fillerSum,ccFrIn,ccFmtMm,ccToMm};', ctx);
const { fillerPlan, fillerSum, ccFrIn, ccFmtMm, ccToMm } = ctx.API;
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a); };
const near = (a, b) => Math.abs(a - b) < 1e-9;

if (!near(fillerSum([30, 30, 33]), 93)) bad('sum');

const one = fillerPlan({ wall: 96, cabinets: 93, place: 'one' });
if (one.errors.length) bad('one errors', one.errors);
if (one.fillers.length !== 1 || !near(one.fillers[0], 3) || !near(one.leftover, 3)) bad('one side', one);
if (one.warnings.length) bad('3 in should be in range', one.warnings);

const both = fillerPlan({ wall: 96, cabinets: 93, place: 'both' });
if (both.fillers.length !== 2 || !near(both.fillers[0], 1.5) || !near(both.fillers[1], 1.5)) bad('both split', both);

const corner = fillerPlan({ wall: 40, cabinets: 36, place: 'corner' });
if (corner.fillers.length !== 1 || !near(corner.fillers[0], 4)) bad('corner', corner);
if (!corner.warnings.some(w => /over 3/.test(w))) bad('wide warning', corner.warnings);

const narrow = fillerPlan({ wall: 36.5, cabinets: 36, place: 'one' });
if (!near(narrow.fillers[0], 0.5)) bad('narrow size', narrow);
if (!narrow.warnings.some(w => /under 1/.test(w))) bad('narrow warning', narrow.warnings);

const mid = fillerPlan({ wall: 37.25, cabinets: 36, place: 'one' });
if (!near(mid.fillers[0], 1.25)) bad('mid', mid);
if (!mid.warnings.some(w => /1-1\/2 to 3/.test(w))) bad('below standard', mid.warnings);

const over = fillerPlan({ wall: 30, cabinets: 36, place: 'one' });
if (!over.errors.length) bad('too wide cabinets');

const even = fillerPlan({ wall: 96, cabinets: 96, place: 'one' });
if (even.fillers.length) bad('no leftover', even);

if (ccFrIn(1.5) !== '1 1/2' || ccFrIn(1.0625) !== '1 1/16' || ccFrIn(3) !== '3') bad('fractions', ccFrIn(1.5), ccFrIn(1.0625));
if (ccFmtMm(1.5) !== '38.1') bad('1.5 in mm', ccFmtMm(1.5));
if (!near(ccToMm(3), 76.2)) bad('3 in mm');

const stock = fillerPlan({ wall: 96, cabinets: 93, place: 'one', height: 34.5 });
if (stock.stockLen !== 36 || stock.stockW !== 3) bad('stock', stock);

const tall = fillerPlan({ wall: 96, cabinets: 93, place: 'one', height: 42 });
if (tall.stockLen !== 42) bad('42 stock', tall);

const swing = fillerPlan({ wall: 37, cabinets: 36, place: 'one', checkSwing: true });
if (!swing.warnings.some(w => /swing/.test(w))) bad('swing', swing.warnings);

console.log(errs ? `filler checks: ${errs} errors` : 'filler checks: ok');
process.exitCode = errs ? 1 : 0;
