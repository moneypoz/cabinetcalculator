// Drawer box math: side-mount vs undermount clearances, openings, thickness, joinery, metric conversion.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const code = fs.readFileSync(path.join(root, 'src/lib/units.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'src/lib/drawer-core.js'), 'utf8');
const ctx = { localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(ctx);
vm.runInContext(code + '\nthis.API={drawerBox,drawerSlideLen,ccToMm,ccToIn,ccFmtMm,ccFrIn,DR_T};', ctx);
const { drawerBox, drawerSlideLen, ccToMm, ccToIn, ccFmtMm, ccFrIn } = ctx.API;
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a); };
const near = (a, b) => Math.abs(a - b) < 1e-9;

const def = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'half', bottom: 'quarter', joinery: 'butt' });
if (def.errors.length) bad('default errors', def.errors);
if (!near(def.boxW, 20)) bad('side width', def.boxW);
if (!near(def.boxH, 5)) bad('side height', def.boxH);
if (!near(def.slideLen, 20) || !near(def.boxD, 20)) bad('side slide', def.slideLen);
const side = def.parts.find(p => p.name === 'Drawer side');
const front = def.parts.find(p => p.name === 'Drawer box front');
const back = def.parts.find(p => p.name === 'Drawer box back');
const bot = def.parts.find(p => p.name === 'Drawer bottom');
if (!side || side.q !== 2 || !near(side.l, 20) || !near(side.w, 5)) bad('side part', side);
if (!front || !near(front.l, 19) || !near(front.w, 5)) bad('front butt', front);
if (!back || !near(back.l, 19) || !near(back.w, 4.75)) bad('back', back);
if (!bot || !near(bot.l, 19.5) || !near(bot.w, 19.75)) bad('bottom', bot);

const under = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'under', thick: 'five8', bottom: 'quarter' });
if (!near(under.boxW, 20.625)) bad('under width', under.boxW);
if (!near(under.boxH, 5)) bad('under height', under.boxH);
if (!near(under.slideLen, 21)) bad('under slide', under.slideLen);
if (!near(under.T, 0.625)) bad('under thick', under.T);
const uf = under.parts.find(p => p.name === 'Drawer box front');
if (!uf || !near(uf.l, 20.625 - 1.25)) bad('under front', uf);

const wide = drawerBox({ openingW: 30, openingH: 8, depth: 24, slide: 'side', thick: 'half', bottom: 'quarter' });
if (!near(wide.boxW, 29) || !near(wide.boxH, 7) || !near(wide.slideLen, 22)) bad('wide', wide);

const thick = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'five8', bottom: 'quarter' });
const tf = thick.parts.find(p => p.name === 'Drawer box front');
if (!tf || !near(tf.l, 20 - 1.25)) bad('5/8 front', tf);

const halfBot = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'half', bottom: 'half' });
const hb = halfBot.parts.find(p => p.name === 'Drawer box back');
if (!hb || !near(hb.w, 4.5)) bad('1/2 bottom back', hb);

const rabbet = drawerBox({ openingW: 21, openingH: 6, depth: 22, slide: 'side', thick: 'half', bottom: 'quarter', joinery: 'rabbet' });
const rf = rabbet.parts.find(p => p.name === 'Drawer box front');
if (!rf || !near(rf.l, 19.5)) bad('rabbet front', rf);

if (drawerSlideLen(10, 'side') !== 0) bad('too shallow side');
if (drawerSlideLen(22.5, 'side') !== 22) bad('22.5 side');
if (drawerSlideLen(21.9, 'under') !== 18) bad('under min', drawerSlideLen(21.9, 'under'));

if (!near(ccToMm(1), 25.4) || !near(ccToIn(25.4), 1)) bad('convert');
if (ccFmtMm(21) !== '533.4') bad('21 in to mm', ccFmtMm(21));
if (ccFrIn(20.625) !== '20 5/8') bad('fraction', ccFrIn(20.625));
if (!near(ccToIn(ccToMm(21)), 21)) bad('round trip');

const tiny = drawerBox({ openingW: 4, openingH: 2, depth: 8, slide: 'side', thick: 'half', bottom: 'quarter' });
if (!tiny.errors.length) bad('tiny should warn');

console.log(errs ? `drawer checks: ${errs} errors` : 'drawer checks: ok');
process.exitCode = errs ? 1 : 0;
