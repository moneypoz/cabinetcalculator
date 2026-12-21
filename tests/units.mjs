// Unit conversion helpers and persistence key. Existing imperial defaults stay inches.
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
  + '\nthis.API={ccReadUnit,ccSetUnit,ccIsMm,ccToMm,ccToIn,ccFmtMm,ccFrIn,ccDim,ccDimU,ccFeet,ccSheetLabel,ccShowIn,CC_UNIT_KEY};', ctx);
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

A.ccSetUnit('in');
if (A.ccIsMm() || store.v !== 'in') bad('back to in');
if (A.ccFrIn(0.5) !== '1/2' || A.ccFrIn(0.0625) !== '1/16') bad('imperial fractions');

// Built pages: default stays imperial; stored mm preference converts the drawer and filler results.
import { JSDOM } from 'jsdom';
const load = (file, unit) => {
  const html = fs.readFileSync(path.join(root, 'dist', file), 'utf8');
  return new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://cabinetcalculator.com/' + file.replace(/index\.html$/, ''),
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} };
      if (unit) w.localStorage.setItem('cc-units', unit);
    },
  }).window.document;
};
try {
  const dIn = load('drawer-box-calculator/index.html', 'in');
  if (!/20/.test(dIn.querySelector('#big').textContent) || !/in/.test(dIn.querySelector('#big').textContent)) bad('drawer default imperial', dIn.querySelector('#big').textContent);
  const dMm = load('drawer-box-calculator/index.html', 'mm');
  if (!/mm/.test(dMm.querySelector('#big').textContent) || !/508/.test(dMm.querySelector('#big').textContent)) bad('drawer metric', dMm.querySelector('#big').textContent);
  const fMm = load('cabinet-filler-strip-calculator/index.html', 'mm');
  if (!/mm/.test(fMm.querySelector('#big').textContent) || !/76/.test(fMm.querySelector('#big').textContent)) bad('filler metric', fMm.querySelector('#big').textContent);
  const home = load('index.html', 'mm');
  if (!home.querySelector('#u-mm') || home.querySelector('#u-mm').getAttribute('aria-pressed') !== 'true') bad('home metric toggle');
  const homeBuy = home.querySelector('#buy') ? home.querySelector('#buy').textContent : '';
  if (/5\.6 in/.test(homeBuy) || /7\/32 in/.test(homeBuy)) bad('home metric back label', homeBuy);
  if (!/5\.6 mm plywood for backs/.test(homeBuy)) bad('home metric back thickness', homeBuy);
} catch (e) {
  bad('metric page load', e.message);
}

console.log(errs ? `unit checks: ${errs} errors` : 'unit checks: ok');
process.exitCode = errs ? 1 : 0;
