// Filler strip math: one-side vs two-side split, wall vs corner warnings, tall stock, fractions, metric.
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
if (corner.warnings.some(w => /over 3/.test(w))) bad('4 in corner must not get wall over-3 warning', corner.warnings);

const corner35 = fillerPlan({ wall: 39.5, cabinets: 36, place: 'corner' });
if (corner35.warnings.some(w => /over 3/.test(w))) bad('3-1/2 in corner must not get wall over-3 warning', corner35.warnings);

const cornerNarrow = fillerPlan({ wall: 37.5, cabinets: 36, place: 'corner' });
if (!near(cornerNarrow.fillers[0], 1.5)) bad('1-1/2 corner size', cornerNarrow);
if (!cornerNarrow.warnings.some(w => /drawer|pull|3 to 3-1\/2|handle/.test(w))) bad('1-1/2 corner should warn about drawers/hardware', cornerNarrow.warnings);

const cornerWide = fillerPlan({ wall: 43, cabinets: 36, place: 'corner' });
if (!cornerWide.warnings.some(w => /over 6/.test(w))) bad('7 in corner should warn', cornerWide.warnings);

const wallWide = fillerPlan({ wall: 40, cabinets: 36, place: 'one' });
if (!wallWide.warnings.some(w => /over 3/.test(w))) bad('4 in wall should still warn over 3', wallWide.warnings);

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

const pantry = fillerPlan({ wall: 96, cabinets: 93, place: 'one', height: 90 });
if (pantry.stockLen !== 96) bad('90 in tall needs 96 stock, not 42', pantry);
if (pantry.stockLen === 42) bad('90 in fell back to 42', pantry);

const over96 = fillerPlan({ wall: 96, cabinets: 93, place: 'one', height: 108 });
if (!over96.splice) bad('over 96 should splice', over96);
if (!/custom|spliced/.test(over96.spliceNote || '')) bad('over 96 note', over96.spliceNote);

const twoShort = fillerPlan({ wall: 96, cabinets: 90, place: 'both', height: 36 });
if (twoShort.fillers.length !== 2) bad('two fillers', twoShort);
if (twoShort.stockQty !== 1 || twoShort.stockLen < 72) bad('two 36 in fillers should share one long strip', twoShort);

const swing = fillerPlan({ wall: 37, cabinets: 36, place: 'one', checkSwing: true });
if (!swing.warnings.some(w => /swing/.test(w))) bad('swing', swing.warnings);

// Worked example on /how-to/scribe-and-install-cabinet-filler-strip/
if (!near(fillerSum([30, 30, 33]), 93)) bad('guide cabinets');
const guidePlan = fillerPlan({ wall: 95.5, cabinets: 93, place: 'one', height: 36 });
if (guidePlan.errors.length) bad('guide plan errors', guidePlan.errors);
if (guidePlan.warnings.length) bad('guide 2-1/2 in should be in range', guidePlan.warnings);
if (guidePlan.fillers.length !== 1 || !near(guidePlan.fillers[0], 2.5) || !near(guidePlan.leftover, 2.5)) bad('guide leftover', guidePlan);
if (ccFrIn(guidePlan.leftover) !== '2 1/2') bad('guide leftover fraction', ccFrIn(guidePlan.leftover));
if (guidePlan.stockW !== 3 || guidePlan.stockLen !== 36 || guidePlan.stockQty !== 1) bad('guide stock', guidePlan);
const guideTop = fillerPlan({ wall: 95.625, cabinets: 93, place: 'one', height: 36 });
const guideMid = fillerPlan({ wall: 95.5, cabinets: 93, place: 'one', height: 36 });
const guideBot = fillerPlan({ wall: 95.375, cabinets: 93, place: 'one', height: 36 });
if (!near(guideTop.leftover, 2.625) || ccFrIn(guideTop.leftover) !== '2 5/8') bad('guide top gap', guideTop.leftover, ccFrIn(guideTop.leftover));
if (!near(guideMid.leftover, 2.5) || ccFrIn(guideMid.leftover) !== '2 1/2') bad('guide middle gap', guideMid.leftover);
if (!near(guideBot.leftover, 2.375) || ccFrIn(guideBot.leftover) !== '2 3/8') bad('guide bottom gap', guideBot.leftover, ccFrIn(guideBot.leftover));
if (!near(guideTop.leftover - guideBot.leftover, 0.25) || ccFrIn(0.25) !== '1/4') bad('guide out of plumb');
if (!near(2.75 - guideBot.leftover, 0.375) || ccFrIn(0.375) !== '3/8') bad('guide scribe overlap');
if (!/overlaps the cabinet edge at the tightest spot/.test(guidePlan.scribe || '')) bad('guide scribe note', guidePlan.scribe);
if (/widest gap/.test(guidePlan.scribe || '') && /set a compass or scribe to the widest gap/.test(guidePlan.scribe || '')) bad('old widest-gap scribe note', guidePlan.scribe);

console.log(errs ? `filler checks: ${errs} errors` : 'filler checks: ok');
process.exitCode = errs ? 1 : 0;
