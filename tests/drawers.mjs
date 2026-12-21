// Drawer box math: side-mount vs undermount clearances, Blum Tandem 563H worked examples,
// openings, thickness, joinery, metric conversion, and agreement with cabinet-core.js.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const code = fs.readFileSync(path.join(root, 'src/lib/units.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'src/lib/drawer-core.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'src/lib/cabinet-core.js'), 'utf8');
const ctx = { localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(ctx);
vm.runInContext(code + '\nthis.API={drawerBox,drawerSlideLen,ccToMm,ccToIn,ccFmtMm,ccFrIn,DR_T,DR_UNDER_DEDUCT,drawers,SLIDE};', ctx);
const { drawerBox, drawerSlideLen, ccToMm, ccToIn, ccFmtMm, ccFrIn, DR_T } = ctx.API;
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a); };
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const MM = 25.4;

const def = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'half', bottom: 'quarter', joinery: 'butt' });
if (def.errors.length) bad('default errors', def.errors);
if (!near(def.boxW, 20)) bad('side width', def.boxW);
if (!near(def.boxH, 5)) bad('side height', def.boxH);
if (!near(def.slideLen, 20) || !near(def.boxD, 20)) bad('side slide', def.slideLen);
if (!near(def.T, 0.46875)) bad('1/2 actual', def.T);
const side = def.parts.find(p => p.name === 'Drawer side');
const front = def.parts.find(p => p.name === 'Drawer box front');
const back = def.parts.find(p => p.name === 'Drawer box back');
const bot = def.parts.find(p => p.name === 'Drawer bottom');
if (!side || side.q !== 2 || !near(side.l, 20) || !near(side.w, 5)) bad('side part', side);
if (!front || !near(front.l, 20 - 2 * 0.46875) || !near(front.w, 5)) bad('front butt', front);
if (!back || !near(back.l, 20 - 2 * 0.46875) || !near(back.w, 4.25)) bad('back', back);
if (!bot || !near(bot.l, 20 - 2 * 0.46875 + 0.5 - 1 / 16) || !near(bot.w, 20 - 0.46875 + 0.25 - 1 / 16)) bad('bottom', bot);
if (!/1\/4 × 1\/4 groove/.test(side.note)) bad('quarter groove note', side.note);

const under = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'under', thick: 'five8', bottom: 'quarter' });
const inside21 = 21 - 42 / MM;
const box58 = inside21 + 2 * 0.59375;
if (!near(under.insideW, inside21)) bad('under inside', under.insideW);
if (!near(under.boxW, box58)) bad('under width 19/32', under.boxW, box58);
if (!near(under.boxH, 5)) bad('under height', under.boxH);
if (!near(under.slideLen, 21)) bad('under slide', under.slideLen);
if (!near(under.T, 0.59375)) bad('under thick', under.T);
if (ccFrIn(under.boxW) !== ccFrIn(box58)) bad('under fraction', ccFrIn(under.boxW));
const uf = under.parts.find(p => p.name === 'Drawer box front');
if (!uf || !near(uf.l, under.boxW - 2 * 0.59375)) bad('under front', uf);
const ub = under.parts.find(p => p.name === 'Drawer box back');
if (!ub || !near(ub.w, 5 - 0.75)) bad('under back 1/4', ub);

// Blum 16 mm / 5/8 in nominal sides: outside = opening − 42 mm + 32 mm = 20-19/32 in when 42 mm is taken as 1-21/32.
const blum16 = 21 - 42 / MM + 2 * (16 / MM);
if (!near(blum16, 20.606299212598426, 1e-9)) bad('blum 16 mm worked example', blum16);
if (!near(21 - 1.65625 + 1.25, 20.59375)) bad('blum 20-19/32 inch form', 21 - 1.65625 + 1.25);
if (!near(21 - 1.65625 + 2 * 0.59375, 20.53125)) bad('cabinet-core 20-17/32', 21 - 1.65625 + 2 * 0.59375);
if (!near(under.boxW, 21 - 42 / MM + 2 * DR_T.five8)) bad('5/8 actual matches cabinet-core thickness', under.boxW);

const halfUnder = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'under', thick: 'half', bottom: 'quarter' });
if (halfUnder.errors.length) bad('1/2 undermount should work', halfUnder.errors);
if (!near(halfUnder.insideW, inside21)) bad('1/2 under inside', halfUnder.insideW);
if (!near(halfUnder.boxW, inside21 + 2 * 0.46875)) bad('1/2 under outside', halfUnder.boxW);
const nom13 = 21 - 16 / MM;
if (!near(21 - 42 / MM + 2 * (13 / MM), nom13)) bad('13 mm sides outside = opening − 16 mm');

const thick34 = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'under', thick: 'three4', bottom: 'quarter' });
if (!thick34.errors.some(e => /3\/4|19 mm|rabbet/.test(e))) bad('3/4 undermount should block', thick34.errors);

const narrow = drawerBox({ openingW: 8, openingH: 6, depth: 22, slide: 'under', thick: 'five8', bottom: 'quarter' });
if (!narrow.errors.some(e => /170 mm|6-11\/16/.test(e))) bad('min inside width', narrow.errors);
const justOk = drawerBox({ openingW: 170 / MM + 42 / MM, openingH: 6, depth: 22, slide: 'under', thick: 'half', bottom: 'quarter' });
if (justOk.errors.some(e => /170 mm|6-11\/16/.test(e))) bad('min inside at limit', justOk.errors);

const wide = drawerBox({ openingW: 30, openingH: 8, depth: 24, slide: 'side', thick: 'half', bottom: 'quarter' });
if (!near(wide.boxW, 29) || !near(wide.boxH, 7) || !near(wide.slideLen, 22)) bad('wide', wide);

const thick = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'five8', bottom: 'quarter' });
const tf = thick.parts.find(p => p.name === 'Drawer box front');
if (!tf || !near(tf.l, 20 - 2 * 0.59375)) bad('5/8 front', tf);

const halfBot = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'half', bottom: 'half' });
const hb = halfBot.parts.find(p => p.name === 'Drawer box back');
const hs = halfBot.parts.find(p => p.name === 'Drawer side');
if (!hb || !near(hb.w, 4)) bad('1/2 bottom back', hb);
if (!hs || !/1\/2 × 1\/4 groove/.test(hs.note)) bad('half groove note', hs && hs.note);
if (!near(halfBot.groove, 0.5)) bad('half groove width', halfBot.groove);
const hbot = halfBot.parts.find(p => p.name === 'Drawer bottom');
const halfInner = halfBot.inner;
if (!hbot || !near(hbot.l, halfInner + 2 * 0.25 - 1 / 16)) bad('1/2 bottom width uses 1/4 in groove depth', hbot && hbot.l, halfInner + 2 * 0.25 - 1 / 16);
if (hbot && near(hbot.l, halfInner + 2 * 0.5 - 1 / 16)) bad('1/2 bottom must not use bottom thickness as groove depth', hbot.l);

const rabbet = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'half', bottom: 'quarter', joinery: 'rabbet' });
const rf = rabbet.parts.find(p => p.name === 'Drawer box front');
if (!rf || !near(rf.l, 20 - 2 * 0.46875 + 0.5)) bad('rabbet front', rf);

if (drawerSlideLen(10, 'side') !== 0) bad('too shallow side');
if (drawerSlideLen(22.5, 'side') !== 22) bad('22.5 side');
if (drawerSlideLen(21.9, 'under') !== 18) bad('under min', drawerSlideLen(21.9, 'under'));

if (!near(ccToMm(1), 25.4) || !near(ccToIn(25.4), 1)) bad('convert');
if (ccFmtMm(21) !== '533.4') bad('21 in to mm', ccFmtMm(21));
if (ccFrIn(20.625) !== '20 5/8') bad('fraction', ccFrIn(20.625));
if (!near(ccToIn(ccToMm(21)), 21)) bad('round trip');

const tiny = drawerBox({ openingW: 4, openingH: 2, depth: 8, slide: 'side', thick: 'half', bottom: 'quarter' });
if (!tiny.errors.length) bad('tiny should warn');

// Cross-check: same undermount opening, 5/8 sides and 1/4 bottom as cabinet-core.js.
const S = { t: 0.71875, bt: 0.21875, mdf: false, SL: 96, SW: 48, k: 0.125, toe: 4, extra: 10, doors: true, grain: true, style: 'fl', slide: 'under' };
const cabW = 21 + 2 * 0.71875;
const cab = { type: 'base', w: cabW, h: 34.5, d: 24, s: 0, dr: 1 };
const built = ctx.API.drawers(cab, S, [{ kind: 'drawer', h: 6, y: 28, n: 1, w: cabW - 0.125, top: true }], { T: S.t, FF: false, toe: 4, Hb: 30.5, W: cabW, dp: 24 - 0.21875 });
if (!built.boxes.length) bad('cabinet-core drawer missing', built);
else {
  const O = cabW - 2 * S.t;
  const coreBox = drawerBox({ openingW: O, openingH: built.boxes[0].space, depth: 24 - 0.21875, slide: 'under', thick: 'five8', bottom: 'quarter' });
  if (!near(built.BW, coreBox.boxW, 1e-9)) bad('cabinet-core vs drawer-core width', built.BW, coreBox.boxW, O);
  const cabBack = built.parts.find(p => p[0] === 'Drawer box back');
  if (!cabBack || !near(cabBack[2], built.boxes[0].h - 0.75)) bad('cabinet-core back height', cabBack);
  const pageBack = coreBox.parts.find(p => p.name === 'Drawer box back');
  if (!pageBack || !near(pageBack.w, coreBox.boxH - 0.75)) bad('drawer-core back height', pageBack);
  if (cabBack && pageBack && Math.abs((built.boxes[0].h - cabBack[2]) - (coreBox.boxH - pageBack.w)) > 1e-9) bad('back drop mismatch');
}

console.log(errs ? `drawer checks: ${errs} errors` : 'drawer checks: ok');
process.exitCode = errs ? 1 : 0;
