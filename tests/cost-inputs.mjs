// Live typing on the refacing and kitchen cost calculators: clearing a length or
// count field must not rewrite the minimum mid-keystroke, decimals must survive,
// and min/max limits clamp on blur/change. Also covers presets, the slider,
// advanced counts, and inch/metric switching including a saved metric reload.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { JSDOM } from 'jsdom';

const root = path.join(import.meta.dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let errs = 0, n = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a.map(x => typeof x === 'object' ? JSON.stringify(x) : x)); };
const check = (name, cond, extra) => { n++; if (!cond) bad(name, extra); };
const txt = el => (el && el.textContent || '').replace(/\s+/g, ' ').trim();

const pricesSrc = read('src/lib/prices.js').replace(/export const /g, 'const ');
const kitchenSrc = read('src/lib/kitchen-cost-core.js');
const refaceSrc = read('src/lib/refacing-cost-core.js');
const math = {};
vm.createContext(math);
vm.runInContext(
  pricesSrc + '\n' + kitchenSrc + '\n' + refaceSrc +
  '\nthis.API={TIERS,estimateKitchenCost,estimateRefacingCost,refaceRangeText};',
  math
);
const prices = { TIERS: math.API.TIERS };
const refaceAt = lf => math.API.estimateRefacingCost({ lf, region: 'avg', material: 'veneer', addons: [] }, prices);
const kitchenAt = lf => math.API.estimateKitchenCost({ lf, region: 'avg', addons: [], shape: 1 }, prices);
const usd = x => '$' + Math.round(x).toLocaleString('en-US');
const rnd = x => Math.round(x / 100) * 100;
const rng = ([a, b]) => {
  const x = rnd(a), y = rnd(b);
  return x === y ? usd(x) : usd(x) + ' to ' + usd(y);
};
const kitchenRnd = x => { const s = x < 1000 ? 10 : 100; return Math.round(x / s) * s; };
const kitchenRng = ([a, b]) => {
  const x = kitchenRnd(a), y = kitchenRnd(b);
  return x === y ? usd(x) : usd(x) + ' to ' + usd(y);
};

const load = (file, extra = {}) => {
  const html = read('dist/' + file);
  return new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: extra.url || ('https://cabinetcalculator.com/' + file.replace(/index\.html$/, '')),
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} };
      Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return extra.width || 800; } });
      Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return 300; } });
      if (extra.unit) w.localStorage.setItem('cc-units', extra.unit);
      if (extra.modeKey && extra.mode) w.localStorage.setItem(extra.modeKey, extra.mode);
    },
  });
};

const fire = (win, el, type) => el.dispatchEvent(new win.Event(type, { bubbles: true }));
const click = (win, sel) => {
  const el = win.document.querySelector(sel);
  if (!el) throw new Error('missing ' + sel);
  el.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
};
const typeInto = (win, sel, value) => {
  const el = win.document.querySelector(sel);
  el.focus();
  el.value = value;
  fire(win, el, 'input');
  return el;
};
const clearThenType = (win, sel, value) => {
  const el = win.document.querySelector(sel);
  el.focus();
  // Reproduce the reported backspace path from "20": first "2", then empty, then the new digits.
  if (String(el.value) === '20') {
    el.value = '2';
    fire(win, el, 'input');
    check(sel + ' first backspace stays 2', el.value === '2', el.value);
  }
  el.value = '';
  fire(win, el, 'input');
  check(sel + ' can be fully cleared', el.value === '', el.value);
  let typed = '';
  for (const ch of String(value)) {
    typed += ch;
    el.value = typed;
    fire(win, el, 'input');
    // type=number sanitizes incomplete values such as "15." to "", which is a
    // browser editing state. Complete numbers and decimals must survive.
    if (typed.endsWith('.')) continue;
    check(sel + ' keeps "' + typed + '" while typing', el.value === typed, el.value);
  }
  return el;
};
const commit = (win, sel) => {
  const el = win.document.querySelector(sel);
  fire(win, el, 'change');
  fire(win, el, 'blur');
  return el;
};

check('reface page built', fs.existsSync(path.join(root, 'dist/cabinet-refacing-cost-calculator/index.html')));
check('kitchen cost page built', fs.existsSync(path.join(root, 'dist/kitchen-cabinet-cost-calculator/index.html')));

{
  const src = read('dist/cabinet-refacing-cost-calculator/index.html');
  check('reface input no longer writes the field on every keystroke', !/\$\('#ft'\)\.addEventListener\('input',\(\)=>\{if\(syncing\)return;syncing=true;read\(\);writeLens\(\)/.test(src));
  check('reface clamps length on blur', src.includes("addEventListener('blur',commitFt)"));
}

{
  const src = read('dist/kitchen-cabinet-cost-calculator/index.html');
  check('kitchen cost input no longer writes the field on every keystroke', !/\$\('#ft'\)\.addEventListener\('input',\(\)=>\{if\(syncing\)return;syncing=true;read\(\);readRunsFromTotal\(\);writeLens\(\)/.test(src));
  check('kitchen cost clamps length on blur', src.includes("addEventListener('blur',commitLens)"));
}

// --- Refacing calculator ---
{
  const page = load('cabinet-refacing-cost-calculator/index.html');
  const win = page.window, d = win.document;
  const defPro = txt(d.querySelector('#t-pro'));
  const defReplace = txt(d.querySelector('#t-replace'));
  check('reface starts at 20 ft', d.querySelector('#ft').value === '20' || Number(d.querySelector('#ft').value) === 20, d.querySelector('#ft').value);
  check('reface default pro total', defPro === '$5,600 to $10,600', defPro);

  const ft = clearThenType(win, '#ft', '15');
  check('reface clear then 15 stays 15', ft.value === '15', ft.value);
  check('reface 15 is not clamped to 200 while typing', ft.value !== '200' && ft.value !== '215', ft.value);
  const want15 = refaceAt(15);
  check('reface 15 updates pro cost', txt(d.querySelector('#t-pro')) === rng(want15.paths.pro.total), txt(d.querySelector('#t-pro')));
  check('reface 15 updates replacement cost', txt(d.querySelector('#t-replace')) === rng(want15.paths.replace.total), txt(d.querySelector('#t-replace')));
  check('reface 15 costs differ from 20 ft', txt(d.querySelector('#t-pro')) !== defPro && txt(d.querySelector('#t-replace')) !== defReplace);
  check('reface 15 slider follows', Number(d.querySelector('#ftslide').value) === 15, d.querySelector('#ftslide').value);
  commit(win, '#ft');
  check('reface 15 stays 15 after blur', d.querySelector('#ft').value === '15' || Number(d.querySelector('#ft').value) === 15, d.querySelector('#ft').value);

  const ftDec = clearThenType(win, '#ft', '15.5');
  check('reface decimal 15.5 stays while typing', ftDec.value === '15.5', ftDec.value);
  const want155 = refaceAt(15.5);
  check('reface 15.5 updates pro cost', txt(d.querySelector('#t-pro')) === rng(want155.paths.pro.total), txt(d.querySelector('#t-pro')));
  typeInto(win, '#ft', '12.5');
  check('reface decimal 12.5 stays while typing', d.querySelector('#ft').value === '12.5', d.querySelector('#ft').value);
  const want125 = refaceAt(12.5);
  check('reface 12.5 updates pro cost', txt(d.querySelector('#t-pro')) === rng(want125.paths.pro.total), txt(d.querySelector('#t-pro')));
  commit(win, '#ft');
  check('reface 12.5 stays after blur', Number(d.querySelector('#ft').value) === 12.5, d.querySelector('#ft').value);

  typeInto(win, '#ft', '500');
  check('reface 500 is not rewritten mid-typing', d.querySelector('#ft').value === '500', d.querySelector('#ft').value);
  commit(win, '#ft');
  check('reface 500 clamps to 200 on blur', Number(d.querySelector('#ft').value) === 200, d.querySelector('#ft').value);
  check('reface 200 replacement matches max clamp', txt(d.querySelector('#t-replace')) === rng(refaceAt(200).paths.replace.total), txt(d.querySelector('#t-replace')));

  typeInto(win, '#ft', '0');
  check('reface 0 is not rewritten mid-typing', d.querySelector('#ft').value === '0', d.querySelector('#ft').value);
  commit(win, '#ft');
  check('reface 0 clamps to 1 on blur', Number(d.querySelector('#ft').value) === 1, d.querySelector('#ft').value);

  click(win, '.preset[data-preset="galley"]');
  check('reface galley preset sets 14', Number(d.querySelector('#ft').value) === 14, d.querySelector('#ft').value);
  check('reface galley slider 14', Number(d.querySelector('#ftslide').value) === 14, d.querySelector('#ftslide').value);
  check('reface galley pressed', d.querySelector('.preset[data-preset="galley"]').getAttribute('aria-pressed') === 'true');
  click(win, '.preset[data-preset="ushape"]');
  check('reface ushape preset sets 28', Number(d.querySelector('#ft').value) === 28, d.querySelector('#ft').value);
  click(win, '.preset[data-preset="island"]');
  check('reface island preset sets 34', Number(d.querySelector('#ft').value) === 34, d.querySelector('#ft').value);
  click(win, '.preset[data-preset="lshape"]');
  check('reface lshape preset restores 20', Number(d.querySelector('#ft').value) === 20, d.querySelector('#ft').value);

  d.querySelector('#ftslide').value = '28';
  fire(win, d.querySelector('#ftslide'), 'input');
  check('reface slider writes 28 into the length field', Number(d.querySelector('#ft').value) === 28, d.querySelector('#ft').value);
  check('reface slider 28 updates replacement', txt(d.querySelector('#t-replace')) === rng(refaceAt(28).paths.replace.total), txt(d.querySelector('#t-replace')));

  click(win, '#m-a');
  check('reface advanced panel opens', d.querySelector('#adv').hidden === false);
  const doors = clearThenType(win, '#doors', '24');
  check('reface door count 24 stays while typing', doors.value === '24', doors.value);
  const drawers = clearThenType(win, '#drawers', '9');
  check('reface drawer count 9 stays while typing', drawers.value === '9', drawers.value);
  const customCounts = math.API.estimateRefacingCost({ lf: 28, region: 'avg', material: 'veneer', addons: [], doors: 24, drawers: 9 }, prices);
  check('reface custom counts update pro cost', txt(d.querySelector('#t-pro')) === rng(customCounts.paths.pro.total), txt(d.querySelector('#t-pro')));
  typeInto(win, '#doors', '999');
  check('reface door 999 stays while typing', d.querySelector('#doors').value === '999', d.querySelector('#doors').value);
  commit(win, '#doors');
  check('reface door 999 clamps to 200 on blur', d.querySelector('#doors').value === '200', d.querySelector('#doors').value);
  typeInto(win, '#drawers', '400');
  commit(win, '#drawers');
  check('reface drawers 400 clamp to 120 on blur', d.querySelector('#drawers').value === '120', d.querySelector('#drawers').value);

  click(win, '#u-mm');
  const mmVal = parseFloat(d.querySelector('#ft').value);
  check('reface metric switch converts 28 ft', mmVal > 8 && mmVal < 9, d.querySelector('#ft').value);
  check('reface metric label', /Linear meters/.test(d.querySelector('#ftlab').textContent), d.querySelector('#ftlab').textContent);
  check('reface metric per m', /a m/.test(d.querySelector('#breakdown').textContent), d.querySelector('#breakdown').textContent);
  const mmTyped = clearThenType(win, '#ft', '4.572');
  check('reface metric decimal stays while typing', mmTyped.value === '4.572', mmTyped.value);
  commit(win, '#ft');
  click(win, '#u-in');
  check('reface metric round trip near 15 ft', Math.abs(parseFloat(d.querySelector('#ft').value) - 15) < 0.05, d.querySelector('#ft').value);
}

{
  const saved = load('cabinet-refacing-cost-calculator/index.html', { unit: 'mm' });
  const d = saved.window.document;
  const ftVal = parseFloat(d.querySelector('#ft').value);
  check('reface saved metric reload converts 20 ft', ftVal > 5 && ftVal < 7, d.querySelector('#ft').value);
  check('reface saved metric label', /Linear meters/.test(d.querySelector('#ftlab').textContent), d.querySelector('#ftlab').textContent);
  check('reface saved metric totals stay filled', txt(d.querySelector('#t-pro')) !== '', txt(d.querySelector('#t-pro')));
  const typed = clearThenType(saved.window, '#ft', '4.5');
  check('reface saved metric can clear and type 4.5', typed.value === '4.5', typed.value);
}

// --- Kitchen cabinet cost calculator ---
{
  const page = load('kitchen-cabinet-cost-calculator/index.html');
  const win = page.window, d = win.document;
  const defSemi = txt(d.querySelector('#t-semi'));
  check('kitchen cost starts at 20 ft', Number(d.querySelector('#ft').value) === 20, d.querySelector('#ft').value);
  check('kitchen cost default semi total', defSemi === '$6,500 to $19,000', defSemi);

  const ft = clearThenType(win, '#ft', '15');
  check('kitchen cost clear then 15 stays 15', ft.value === '15', ft.value);
  check('kitchen cost 15 is not clamped to 200 while typing', ft.value !== '200' && ft.value !== '215', ft.value);
  const want15 = kitchenAt(15);
  check('kitchen cost 15 updates semi total', txt(d.querySelector('#t-semi')) === kitchenRng(want15.tiers.semi.total), txt(d.querySelector('#t-semi')));
  check('kitchen cost 15 differs from 20 ft', txt(d.querySelector('#t-semi')) !== defSemi, txt(d.querySelector('#t-semi')));
  check('kitchen cost 15 slider follows', Number(d.querySelector('#ftslide').value) === 15, d.querySelector('#ftslide').value);
  commit(win, '#ft');
  check('kitchen cost 15 stays after blur', Number(d.querySelector('#ft').value) === 15, d.querySelector('#ft').value);

  const ftDec = clearThenType(win, '#ft', '15.5');
  check('kitchen cost decimal 15.5 stays while typing', ftDec.value === '15.5', ftDec.value);
  check('kitchen cost 15.5 updates semi total', txt(d.querySelector('#t-semi')) === kitchenRng(kitchenAt(15.5).tiers.semi.total), txt(d.querySelector('#t-semi')));
  typeInto(win, '#ft', '12.5');
  check('kitchen cost decimal 12.5 stays while typing', d.querySelector('#ft').value === '12.5', d.querySelector('#ft').value);
  commit(win, '#ft');
  check('kitchen cost 12.5 stays after blur', Number(d.querySelector('#ft').value) === 12.5, d.querySelector('#ft').value);

  typeInto(win, '#ft', '500');
  check('kitchen cost 500 is not rewritten mid-typing', d.querySelector('#ft').value === '500', d.querySelector('#ft').value);
  commit(win, '#ft');
  check('kitchen cost 500 clamps to 200 on blur', Number(d.querySelector('#ft').value) === 200, d.querySelector('#ft').value);

  typeInto(win, '#ft', '0.2');
  check('kitchen cost 0.2 stays while typing', d.querySelector('#ft').value === '0.2', d.querySelector('#ft').value);
  commit(win, '#ft');
  check('kitchen cost 0.2 clamps to 1 on blur', Number(d.querySelector('#ft').value) === 1, d.querySelector('#ft').value);

  click(win, '.preset[data-preset="galley"]');
  check('kitchen cost galley preset sets 14', Number(d.querySelector('#ft').value) === 14, d.querySelector('#ft').value);
  check('kitchen cost galley base run 8', Number(d.querySelector('#baseft').value) === 8, d.querySelector('#baseft').value);
  click(win, '.preset[data-preset="lshape"]');
  check('kitchen cost lshape restores 20', Number(d.querySelector('#ft').value) === 20, d.querySelector('#ft').value);

  d.querySelector('#ftslide').value = '34';
  fire(win, d.querySelector('#ftslide'), 'input');
  check('kitchen cost slider writes 34', Number(d.querySelector('#ft').value) === 34, d.querySelector('#ft').value);

  click(win, '#m-a');
  check('kitchen cost advanced runs visible', d.querySelector('#runs').hidden === false);
  const base = clearThenType(win, '#baseft', '10.5');
  check('kitchen cost base run decimal stays', base.value === '10.5', base.value);
  typeInto(win, '#wallft', '6.5');
  check('kitchen cost wall run decimal stays', d.querySelector('#wallft').value === '6.5', d.querySelector('#wallft').value);
  check('kitchen cost runs update total length', Number(d.querySelector('#ft').value) === 17, d.querySelector('#ft').value);
  typeInto(win, '#baseft', '');
  check('kitchen cost base run can be cleared', d.querySelector('#baseft').value === '', d.querySelector('#baseft').value);
  typeInto(win, '#baseft', '12');
  typeInto(win, '#wallft', '8');
  commit(win, '#baseft');
  check('kitchen cost runs restore 20 ft', Number(d.querySelector('#ft').value) === 20, d.querySelector('#ft').value);

  click(win, '#u-mm');
  const mmVal = parseFloat(d.querySelector('#ft').value);
  check('kitchen cost metric switch converts 20 ft', mmVal > 5 && mmVal < 7, d.querySelector('#ft').value);
  check('kitchen cost metric label', /Meters of wall/.test(d.querySelector('#ftlab').textContent), d.querySelector('#ftlab').textContent);
  const mmTyped = clearThenType(win, '#ft', '4.572');
  check('kitchen cost metric decimal stays while typing', mmTyped.value === '4.572', mmTyped.value);
  commit(win, '#ft');
  click(win, '#u-in');
  check('kitchen cost metric round trip near 15 ft', Math.abs(parseFloat(d.querySelector('#ft').value) - 15) < 0.05, d.querySelector('#ft').value);
}

{
  const saved = load('kitchen-cabinet-cost-calculator/index.html', { unit: 'mm' });
  const d = saved.window.document;
  const ftVal = parseFloat(d.querySelector('#ft').value);
  check('kitchen cost saved metric reload converts 20 ft', ftVal > 5 && ftVal < 7, d.querySelector('#ft').value);
  check('kitchen cost saved metric linear m label', /linear m/.test(d.querySelector('#s-stock2').textContent + d.querySelector('#lfnote').textContent));
  const typed = clearThenType(saved.window, '#ft', '4.5');
  check('kitchen cost saved metric can clear and type 4.5', typed.value === '4.5', typed.value);
}

{
  const embed = load('embed/kitchen-cabinet-cost/index.html', { url: 'https://cabinetcalculator.com/embed/kitchen-cabinet-cost/' });
  const win = embed.window, d = win.document;
  const ft = clearThenType(win, '#ft', '15');
  check('embed clear then 15 stays 15', ft.value === '15', ft.value);
  check('embed 15 updates semi total', txt(d.querySelector('#t-semi')) === kitchenRng(kitchenAt(15).tiers.semi.total), txt(d.querySelector('#t-semi')));
  typeInto(win, '#ft', '15.5');
  check('embed decimal 15.5 stays while typing', d.querySelector('#ft').value === '15.5', d.querySelector('#ft').value);
  typeInto(win, '#ft', '500');
  commit(win, '#ft');
  check('embed 500 clamps to 200 on blur', Number(d.querySelector('#ft').value) === 200, d.querySelector('#ft').value);
}

console.log(`cost inputs: ${n} checks, errors: ${errs}`);
process.exitCode = errs ? 1 : 0;
