// Unit conversion helpers, persistence, saved-mm page load, and in/mm round trips.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const root = path.join(import.meta.dirname, '..');
const store = { v: null };
const ctx = {
  localStorage: {
    getItem(k) { return k === 'cc-units' ? store.v : null; },
    setItem(k, val) { if (k === 'cc-units') store.v = val; },
  },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'src/lib/units.js'), 'utf8')
  + '\nthis.API={ccReadUnit,ccSetUnit,ccIsMm,ccToMm,ccToIn,ccFmtMm,ccFrIn,ccDim,ccDimU,ccFeet,ccSheetLabel,ccShowIn,ccBandBuy,ccInchCopy,CC_UNIT_KEY};', ctx);
const A = ctx.API;
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a); };
const near = (a, b) => Math.abs(a - b) < 1e-9;

if (A.CC_UNIT_KEY !== 'cc-units') bad('key');
if (A.ccReadUnit() !== 'in' || A.ccIsMm()) bad('default in');
if (A.ccDim(30) !== '30' || A.ccDim(34.5) !== '34 1/2') bad('imperial dim', A.ccDim(34.5));
if (A.ccSheetLabel(96, 48) !== '4×8 ft') bad('sheet in');
if (!A.ccFeet(168).includes('14 ft')) bad('feet', A.ccFeet(168));

A.ccSetUnit('mm');
if (!A.ccIsMm() || store.v !== 'mm') bad('persist mm');
if (A.ccDim(30) !== '762') bad('30 in mm', A.ccDim(30));
if (A.ccDimU(1) !== '25.4 mm') bad('1 in mm', A.ccDimU(1));
if (A.ccSheetLabel(96, 48) !== '1220×2440 mm') bad('sheet mm');
if (A.ccFeet(168) !== '4.267 m') bad('meters', A.ccFeet(168));
if (A.ccShowIn(30) !== '762') bad('show mm', A.ccShowIn(30));
if (!near(A.ccToIn(A.ccToMm(34.5)), 34.5)) bad('round trip 34.5');
if (A.ccFmtMm(0.5) !== '12.7') bad('half inch', A.ccFmtMm(0.5));
if (A.ccBandBuy(120, 0)[1] !== 'm of edge banding') bad('band mm label', A.ccBandBuy(120, 0));
if (!/mm/.test(A.ccInchCopy('1/4 × 1/4 groove 1/2 in up'))) bad('inch copy', A.ccInchCopy('1/4 × 1/4 groove 1/2 in up'));

A.ccSetUnit('in');
if (A.ccIsMm() || store.v !== 'in') bad('back to in');
if (A.ccFrIn(0.5) !== '1/2' || A.ccFrIn(0.0625) !== '1/16') bad('imperial fractions');
if (A.ccShowIn(6.000000000000001) !== '6') bad('float noise in', A.ccShowIn(6.000000000000001));
if (A.ccShowIn(31.496062992125985) !== '31.4961') bad('inch round', A.ccShowIn(31.496062992125985));
A.ccSetUnit('mm');
if (/000000|999999/.test(A.ccShowIn(6 / 25.4))) bad('float noise mm', A.ccShowIn(6 / 25.4));
A.ccSetUnit('in');

import { JSDOM } from 'jsdom';
const load = (file, unit, extra = {}) => {
  const html = fs.readFileSync(path.join(root, 'dist', file), 'utf8');
  return new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://cabinetcalculator.com/' + file.replace(/index\.html$/, ''),
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} };
      Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return 800; } });
      Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return 300; } });
      if (unit) w.localStorage.setItem('cc-units', unit);
      if (extra.modeKey && extra.mode) w.localStorage.setItem(extra.modeKey, extra.mode);
    },
  });
};
const txt = el => (el && el.textContent || '').replace(/\s+/g, ' ').trim();
const click = (win, sel) => {
  const el = win.document.querySelector(sel);
  if (!el) throw new Error('missing ' + sel);
  el.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
};
const noisy = s => /000000|999999|\d\.\d{8,}/.test(String(s));

try {
  const dIn = load('drawer-box-calculator/index.html', 'in');
  if (!/20/.test(txt(dIn.window.document.querySelector('#big'))) || !/in/.test(txt(dIn.window.document.querySelector('#big')))) bad('drawer default imperial', txt(dIn.window.document.querySelector('#big')));
  const dMm = load('drawer-box-calculator/index.html', 'mm');
  const dMmBig = txt(dMm.window.document.querySelector('#big'));
  if (!/mm/.test(dMmBig) || dMmBig === '–' || !/\d/.test(dMmBig)) bad('drawer metric', dMmBig);
  if (dMm.window.document.querySelector('#ow').value === '21') bad('drawer mm input stayed imperial', dMm.window.document.querySelector('#ow').value);
  const dNotes = txt(dMm.window.document.querySelector('#cl'));
  if (/1\/4 × 1\/4 groove 1\/2 in/.test(dNotes)) bad('drawer groove note stayed imperial', dNotes);

  const fMm = load('cabinet-filler-strip-calculator/index.html', 'mm');
  const fBig = txt(fMm.window.document.querySelector('#big'));
  if (!/mm/.test(fBig) || !/76/.test(fBig)) bad('filler metric', fBig);
  if (fMm.window.document.querySelector('#wall').value === '96') bad('filler mm input stayed imperial', fMm.window.document.querySelector('#wall').value);

  const home = load('index.html', 'mm');
  const hd = home.window.document;
  if (!hd.querySelector('#u-mm') || hd.querySelector('#u-mm').getAttribute('aria-pressed') !== 'true') bad('home metric toggle');
  const homeBuy = hd.querySelector('#buy') ? hd.querySelector('#buy').textContent : '';
  if (/5\.6 in/.test(homeBuy) || /7\/32 in/.test(homeBuy)) bad('home metric back label', homeBuy);
  if (!/5\.6 mm plywood for backs/.test(homeBuy)) bad('home metric back thickness', homeBuy);
  if (/ft of edge banding/.test(homeBuy)) bad('home edge banding stayed feet', homeBuy);
  if (!/m of edge banding/.test(homeBuy)) bad('home edge banding meters', homeBuy);
  const homeW = hd.querySelector('#w0');
  if (homeW && homeW.tagName === 'SELECT' && ![...homeW.options].some(o => /762/.test(o.textContent))) bad('home simple width stayed imperial', homeW && homeW.innerHTML);

  const homeAdv = load('index.html', 'mm', { modeKey: 'cc-mode', mode: 'a' });
  const toe = homeAdv.window.document.querySelector('#toe');
  if (!toe) bad('home advanced toe missing');
  else {
    const toeV = parseFloat(toe.value);
    if (!(toeV > 90 && toeV < 110)) bad('home advanced toe parsed as mm leftover', toe.value);
    if (toe.value === '4') bad('home advanced toe stayed 4', toe.value);
  }

  const kitchen = load('kitchen-cabinet-calculator/index.html', 'mm');
  const kd = kitchen.window.document;
  if (kd.querySelector('#wall-mm') && kd.querySelector('#wall-mm').hidden) bad('kitchen meters input hidden on mm load');
  if (kd.querySelector('#wall-in') && !kd.querySelector('#wall-in').hidden) bad('kitchen feet inputs still visible on mm load');
  const kitchenCss = fs.readFileSync(path.join(root, 'dist', 'kitchen-cabinet-calculator/index.html'), 'utf8');
  if (!/\[hidden\]\{display:none!important\}/.test(kitchenCss)) bad('hidden attribute must override grid display');
  const kBuy = kd.querySelector('#buy') ? kd.querySelector('#buy').textContent : '';
  if (/ft of edge banding/.test(kBuy)) bad('kitchen edge banding stayed feet', kBuy);
  if (!kd.querySelector('#cabl') || !/\d/.test(kd.querySelector('#cabl').textContent)) bad('kitchen mm produced empty layout', kd.querySelector('#cabl') && kd.querySelector('#cabl').textContent);
  const kCabl = kd.querySelector('#cabl') ? kd.querySelector('#cabl').textContent : '';
  if (/×\s*24 deep/.test(kCabl) || /×\s*12 deep/.test(kCabl)) bad('kitchen mm leftover inch depths', kCabl);
  const kBuyMm = kd.querySelector('#buy') ? kd.querySelector('#buy').textContent : '';
  if (/3\/4 plywood/.test(kBuyMm) || /\b22 in\b/.test(kBuyMm)) bad('kitchen mm leftover imperial buy labels', kBuyMm);

  const door = load('cabinet-door-calculator/index.html', 'mm');
  const doorBig = txt(door.window.document.querySelector('#big'));
  if (doorBig === '–' || !/mm/.test(doorBig)) bad('door metric load', doorBig);
  if (door.window.document.querySelector('#w').value === '30') bad('door mm width stayed 30', door.window.document.querySelector('#w').value);

  const cost = load('kitchen-cabinet-cost-calculator/index.html', 'mm');
  const cd = cost.window.document;
  const ftVal = parseFloat(cd.querySelector('#ft').value);
  if (!(ftVal > 5 && ftVal < 7)) bad('cost mm length treated 20 ft as 20 m', cd.querySelector('#ft').value);
  if (!/linear m/.test(cd.querySelector('#s-stock2').textContent + cd.querySelector('#lfnote').textContent)) bad('cost linear m label', cd.querySelector('#s-stock2').textContent, cd.querySelector('#lfnote').textContent);
  if (/a ft/.test(cd.querySelector('#ct').textContent)) bad('cost per ft stayed imperial', cd.querySelector('#ct').textContent);
  if (cd.querySelector('#s-diy').textContent === '–') bad('cost mm diy blank');

  const reface = load('cabinet-refacing-cost-calculator/index.html', 'mm');
  const rd = reface.window.document;
  const refaceFt = parseFloat(rd.querySelector('#ft').value);
  if (!(refaceFt > 5 && refaceFt < 7)) bad('reface mm length treated 20 ft as 20 m', rd.querySelector('#ft').value);
  if (!/Linear meters/.test(rd.querySelector('#ftlab').textContent)) bad('reface mm label', rd.querySelector('#ftlab').textContent);
  if (!/a m/.test(rd.querySelector('#breakdown').textContent)) bad('reface per m label', rd.querySelector('#breakdown').textContent);
  if (/a ft/.test(rd.querySelector('#breakdown').textContent)) bad('reface per ft stayed imperial', rd.querySelector('#breakdown').textContent);
  if (!rd.querySelector('#t-replace') || rd.querySelector('#t-replace').textContent === '') bad('reface mm totals blank');

  const ply = load('plywood-sheet-calculator/index.html', 'mm');
  const pd = ply.window.document;
  if (!pd.querySelector('#cl tbody tr')) bad('plywood mm empty cut list');
  const plyW = pd.querySelector('#w0');
  if (plyW && plyW.value === '30') bad('plywood mm width stayed imperial', plyW.value);
  if (/3\/4 in/.test(pd.querySelector('#t34').textContent) && !/mm/.test(pd.querySelector('#t34').textContent)) bad('plywood thickness label', pd.querySelector('#t34').textContent);

  const shelf = load('shelf-spacing-calculator/index.html', 'mm');
  const shelfBig = txt(shelf.window.document.querySelector('#big'));
  if (shelfBig === '–' || !/mm/.test(shelfBig)) bad('shelf metric load', shelfBig);
  if (shelf.window.document.querySelector('#H').value === '30') bad('shelf mm height stayed imperial', shelf.window.document.querySelector('#H').value);

  // Door: custom input survives in -> mm -> in, with no reset and no float noise.
  const doorIn = load('cabinet-door-calculator/index.html', 'in');
  const dw = doorIn.window, dd = dw.document;
  dd.querySelector('#w').value = '24';
  dd.querySelector('#h').value = '18 1/4';
  dd.querySelector('#w').dispatchEvent(new dw.Event('input', { bubbles: true }));
  dd.querySelector('#h').dispatchEvent(new dw.Event('input', { bubbles: true }));
  click(dw, '#u-mm');
  if (dd.querySelector('#w').value === '30' || dd.querySelector('#h').value === '30 1/2') bad('door reset on in->mm', dd.querySelector('#w').value, dd.querySelector('#h').value);
  if (noisy(dd.querySelector('#w').value) || noisy(dd.querySelector('#h').value)) bad('door mm float noise', dd.querySelector('#w').value, dd.querySelector('#h').value);
  const doorMmBig = txt(dd.querySelector('#big'));
  if (doorMmBig === '–' || !/mm/.test(doorMmBig)) bad('door after in->mm', doorMmBig);
  click(dw, '#u-in');
  if (dd.querySelector('#w').value === '30' && dd.querySelector('#h').value === '30 1/2') bad('door reset on mm->in');
  const wBack = parseFloat(dd.querySelector('#w').value);
  if (!(Math.abs(wBack - 24) < 0.02)) bad('door mm->in width', dd.querySelector('#w').value);
  if (noisy(dd.querySelector('#w').value) || noisy(dd.querySelector('#h').value) || noisy(txt(dd.querySelector('#big')))) bad('door in float noise', dd.querySelector('#w').value, dd.querySelector('#h').value, txt(dd.querySelector('#big')));
  if (txt(dd.querySelector('#big')) === '–') bad('door mm->in blank');

  const pages = [
    ['index.html', '#sum'],
    ['kitchen-cabinet-calculator/index.html', '#cabl'],
    ['cabinet-door-calculator/index.html', '#big'],
    ['kitchen-cabinet-cost-calculator/index.html', '#s-stock'],
    ['cabinet-refacing-cost-calculator/index.html', '#t-pro'],
    ['plywood-sheet-calculator/index.html', '#sum'],
    ['shelf-spacing-calculator/index.html', '#big'],
    ['drawer-box-calculator/index.html', '#big'],
    ['cabinet-filler-strip-calculator/index.html', '#big'],
  ];
  pages.forEach(([file, sel]) => {
    const win = load(file, 'in').window;
    const doc = win.document;
    click(win, '#u-mm');
    const afterMm = txt(doc.querySelector(sel));
    if (!afterMm || afterMm === '–') bad(file + ' blank after in->mm', afterMm);
    if (noisy(afterMm)) bad(file + ' float noise mm', afterMm);
    click(win, '#u-in');
    const afterIn = txt(doc.querySelector(sel));
    if (!afterIn || afterIn === '–') bad(file + ' blank after mm->in', afterIn);
    if (noisy(afterIn)) bad(file + ' float noise in', afterIn);
  });
} catch (e) {
  bad('metric page load', e.stack || e.message);
}

console.log(errs ? `unit checks: ${errs} errors` : 'unit checks: ok');
process.exitCode = errs ? 1 : 0;
