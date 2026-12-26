// Checks the embeddable kitchen cost widget and the public /embed/ landing page.
// Reads dist/. npm test runs this after the build.
import fs from 'fs';
import path from 'path';
import { JSDOM } from 'jsdom';

const root = path.join(import.meta.dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let errs = 0, n = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a.map(x => typeof x === 'object' ? JSON.stringify(x) : x)); };
const check = (name, cond, extra) => { n++; if (!cond) bad(name, extra); };

const widgetPath = 'dist/embed/kitchen-cabinet-cost/index.html';
const landPath = 'dist/embed/index.html';
check('widget built', fs.existsSync(path.join(root, widgetPath)));
check('landing built', fs.existsSync(path.join(root, landPath)));

const widget = read(widgetPath);
const land = read(landPath);
const core = read('src/lib/kitchen-cost-core.js');

check('widget reuses kitchen-cost-core', widget.includes('function estimateKitchenCost') && widget.includes('COST_PRESETS') && core.includes('function estimateKitchenCost'));
check('widget has noindex follow', /<meta name="robots" content="noindex, follow">/.test(widget));
check('widget attribution', widget.includes('Powered by') && widget.includes('https://cabinetcalculator.com/kitchen-cabinet-cost-calculator/') && widget.includes('Cabinet Calculator'));
check('widget attribution target', widget.includes('target="_blank"') && widget.includes('rel="noopener"'));
check('widget has no site header', !widget.includes('class="top"') && !widget.includes('id="signup"') && !widget.includes('class="foot"'));
check('widget has four presets', ['galley', 'lshape', 'ushape', 'island'].every(id => widget.includes(`data-preset="${id}"`)));
check('widget has region and slider', widget.includes('id="region"') && widget.includes('id="ftslide"') && widget.includes('id="ft"'));
check('widget broadcasts height', widget.includes("type:'cabinetcalculator-embed-height'") || widget.includes('cabinetcalculator-embed-height'));
check('widget brand', !/cabinetcal(?!culator)/i.test(widget.replace(/cabinetcalculator/ig, '')));

check('landing uses site chrome', land.includes('class="top"') && land.includes('class="foot') && land.includes('id="signup"'));
check('landing preview iframe', land.includes('src="/embed/kitchen-cabinet-cost/"') && land.includes('height="780"'));
check('landing snippet', land.includes('https://cabinetcalculator.com/embed/kitchen-cabinet-cost/') && land.includes('Copy embed code'));
check('landing attribution snippet', land.includes('Kitchen Cabinet Cost Calculator') && land.includes('by Cabinet Calculator'));
check('landing copy mentions free embed', /no account/i.test(land) && /no API key/i.test(land) && /email gate/i.test(land));

const headers = fs.existsSync(path.join(root, 'public/_headers')) ? read('public/_headers') : '';
check('headers allow embed framing', headers.includes('/embed/*') && headers.includes('frame-ancestors *'));
check('headers keep other routes framed same-origin', headers.includes('X-Frame-Options: SAMEORIGIN'));
check('built headers copied', fs.existsSync(path.join(root, 'dist/_headers')) && read('dist/_headers').includes('frame-ancestors *'));

const sitemap = fs.readdirSync(path.join(root, 'dist')).filter(f => /^sitemap-\d+\.xml$/.test(f)).map(f => read('dist/' + f)).join('\n');
check('landing in sitemap', sitemap.includes('https://cabinetcalculator.com/embed/'));
check('widget excluded from sitemap', !sitemap.includes('https://cabinetcalculator.com/embed/kitchen-cabinet-cost/'));

const cost = read('dist/kitchen-cabinet-cost-calculator/index.html');
const reface = read('dist/cabinet-refacing-cost-calculator/index.html');
const home = read('dist/index.html');
check('cost page discovery link', cost.includes('Embed this calculator on your site') && cost.includes('href="/embed/"'));
check('reface page discovery link', reface.includes('Embed this calculator on your site') && reface.includes('href="/embed/"'));
check('footer embed link in guides column', /Guides &amp; info[\s\S]*href="\/embed\/"/.test(home) || /Guides & info[\s\S]*href="\/embed\/"/.test(home));
check('footer keeps calculators in column 1', /Calculators[\s\S]*kitchen-cabinet-cost-calculator[\s\S]*Guides/.test(home));

const dom = new JSDOM(widget, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://cabinetcalculator.com/embed/kitchen-cabinet-cost/',
  beforeParse(w) {
    w.ResizeObserver = class { observe() {} };
  },
});
const d = dom.window.document;
check('default L-shape preset', d.querySelector('.preset[data-preset="lshape"][aria-pressed="true"]'));
check('default DIY range', d.querySelector('#t-diy') && d.querySelector('#t-diy').textContent === '$1,400 to $2,300', d.querySelector('#t-diy') && d.querySelector('#t-diy').textContent);
check('default stock installed range', d.querySelector('#t-stock') && d.querySelector('#t-stock').textContent === '$4,000 to $12,000', d.querySelector('#t-stock') && d.querySelector('#t-stock').textContent);
check('default semi range', d.querySelector('#t-semi') && d.querySelector('#t-semi').textContent === '$6,500 to $19,000', d.querySelector('#t-semi') && d.querySelector('#t-semi').textContent);
check('default custom range', d.querySelector('#t-custom') && d.querySelector('#t-custom').textContent === '$13,500 to $34,000', d.querySelector('#t-custom') && d.querySelector('#t-custom').textContent);

d.querySelector('.preset[data-preset="galley"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
check('galley preset sets 14 ft', d.querySelector('#ft').value === '14' || Number(d.querySelector('#ft').value) === 14, d.querySelector('#ft').value);
check('galley changes DIY total', d.querySelector('#t-diy').textContent !== '$1,400 to $2,300', d.querySelector('#t-diy').textContent);

d.querySelector('.preset[data-preset="island"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
check('island preset sets 34 ft', Number(d.querySelector('#ft').value) === 34, d.querySelector('#ft').value);

const region = d.querySelector('#region');
region.value = 'metro';
region.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
check('metro raises custom total', d.querySelector('#t-custom').textContent !== '$13,500 to $34,000', d.querySelector('#t-custom').textContent);

console.log(`embed: ${n} checks, errors: ${errs}`);
process.exitCode = errs ? 1 : 0;
