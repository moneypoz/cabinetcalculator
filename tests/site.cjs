// Checks the built site: affiliate disclosure and links, clean copy text, fonts, sitemap lastmod, and schema.
// Reads dist/. npm run build runs this after the build.
const {JSDOM} = require('jsdom');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let errs = 0;
const bad = (...a) => { errs++; console.log('ERR', ...a.map(x => typeof x === 'object' ? JSON.stringify(x) : x)); };

const aff = read('src/lib/affiliate.js');
const tag = (aff.match(/export const AMAZON_TAG = '([^']+)'/) || [])[1];
const disclosure = (aff.match(/export const DISCLOSURE = '([^']+)'/) || [])[1];
if (!tag) bad('missing tag constant');
if (disclosure !== 'As an Amazon Associate I earn from qualifying purchases.') bad('disclosure sentence', disclosure);

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git' || name === '.astro') continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (!/\.(woff2|png|jpg|jpeg|webp|ico)$/i.test(name)) out.push(p);
  }
  return out;
}
if (tag) {
  const rels = walk(root).filter(p => fs.readFileSync(p).includes(tag)).map(p => path.relative(root, p));
  if (rels.length !== 1 || rels[0] !== path.join('src', 'lib', 'affiliate.js')) bad('tag must live in one source file', rels);
}

const DISC = 'As an Amazon Associate I earn from qualifying purchases.';
const load = (file, url) => new JSDOM(read(file), {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: url || 'https://cabinetcalculator.com/',
  beforeParse(w) {
    w.ResizeObserver = class { observe() {} };
    Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return 800 } });
    Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return 300 } });
  },
});

function linkOk(a, where) {
  if (a.getAttribute('rel') !== 'sponsored nofollow noopener') bad('rel', where, a.getAttribute('rel'));
  if (a.getAttribute('target') !== '_blank') bad('target', where);
  const href = a.getAttribute('href') || '';
  if (!href.includes('https://www.amazon.com/s?') || !href.includes('tag=' + tag)) bad('href', where, href);
  if (!a.getAttribute('data-item')) bad('item', where);
  if (a.textContent.replace(/\s+/g, ' ').trim() !== 'Check price') bad('label', where, JSON.stringify(a.textContent));
}

const home = load('dist/index.html');
const hd = home.window.document;
const hw = home.window;
if (![...hd.querySelectorAll('script[type="application/ld+json"]')].some(s => s.textContent.includes('"name":"Cabinet Calculator"'))) bad('organization schema');
const apps = [...hd.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).flat();
const web = apps.find(x => x['@type'] === 'WebApplication');
if (!web || web.dateModified !== '2026-12-14' || !web.author || web.author.name !== 'Cabinet Calculator') bad('home webapp', web && web.dateModified);
if (hd.body.textContent.includes('fonts.googleapis.com') || read('dist/index.html').includes('fonts.googleapis.com') || read('dist/index.html').includes('fonts.gstatic.com')) bad('external fonts');
if (!read('dist/index.html').includes('font-display:swap') || !read('dist/index.html').includes('/fonts/barlow-400.woff2')) bad('self-hosted fonts');
const buyDisc = hd.querySelector('#buy') && hd.querySelector('#buy').previousElementSibling;
if (!buyDisc || buyDisc.textContent !== DISC) bad('disclosure above buy list');
const toolDisc = hd.querySelector('.tools') && hd.querySelector('.tools').previousElementSibling;
if (!toolDisc || toolDisc.textContent !== DISC) bad('disclosure above tools');
if (!hd.querySelector('footer').textContent.includes(DISC)) bad('footer disclosure');
const toolLinks = [...hd.querySelectorAll('.tools a.paid')];
if (toolLinks.length < 8) bad('tool links', toolLinks.length);
toolLinks.forEach(a => linkOk(a, 'tool'));
const saw = toolLinks.find(a => a.getAttribute('data-item') === 'saw');
if (!saw) bad('saw item');
const buyLis = [...hd.querySelectorAll('#buy li')];
if (buyLis.length < 4) bad('buy list short', buyLis.length);
buyLis.forEach(li => {
  const span = li.querySelector('span');
  const first = span && span.firstChild;
  if (!first || first.nodeType !== 3 || /amazon|paid link/i.test(first.textContent)) bad('buy label', span && span.innerHTML);
  const a = span.querySelector('a.paid');
  if (!a) bad('buy link missing', first && first.textContent);
  else {
    linkOk(a, first.textContent);
    if (!a.parentElement.classList.contains('buy-foot')) bad('pill not under the name', first.textContent);
    const note = a.previousElementSibling;
    if (note && note.tagName !== 'SMALL') bad('note should sit left of the pill', first.textContent);
  }
});
const asText = read('dist/index.html');
const copyFn = asText.slice(asText.indexOf('const asText='), asText.indexOf('const say='));
if (copyFn.includes('amazon.com') || copyFn.includes(tag)) bad('copy text includes affiliate url');
const printCss = read('dist/index.html');
const printAt = printCss.indexOf('@media print');
if (printAt < 0 || !printCss.slice(printAt, printCss.indexOf('</style>', printAt)).includes('.paid')) bad('print hides paid links');

const click = new hw.MouseEvent('click', { bubbles: true, cancelable: true });
saw.dispatchEvent(click);
if (click.defaultPrevented) bad('click blocked navigation');
const hit = (hw.dataLayer || []).filter(x => x && x.event === 'affiliate_click');
if (hit.length !== 1) bad('affiliate_click count', hit.length);
else {
  const ev = hit[0];
  if (ev.item_name !== 'saw' || ev.page_path !== '/' || !ev.link_url.includes('tag=' + tag) || !ev.link_url.includes('amazon.com')) bad('event fields', ev);
  if (ev.event !== 'affiliate_click' || !('link_url' in ev) || !('item_name' in ev) || !('page_path' in ev)) bad('event keys', ev);
}
hw.dataLayer = { push() { throw new Error('analytics down'); } };
let threw = false;
try { saw.dispatchEvent(new hw.MouseEvent('click', { bubbles: true, cancelable: true })); }
catch (e) { threw = true; }
if (threw) bad('click threw when analytics failed');
const again = new hw.MouseEvent('click', { bubbles: true, cancelable: true });
saw.dispatchEvent(again);
if (again.defaultPrevented) bad('failed analytics blocked navigation');

const door = load('dist/cabinet-door-calculator/index.html', 'https://cabinetcalculator.com/cabinet-door-calculator/');
const dd = door.window.document;
const dlinks = [...dd.querySelectorAll('#buy a.paid')];
if (dlinks.length < 2) bad('door links', dlinks.length);
dlinks.forEach(a => { linkOk(a, 'door'); if (!a.parentElement.classList.contains('buy-foot')) bad('door pill placement'); });
if (![...dd.querySelectorAll('#buy li')].some(li => !li.querySelector('a') && /door/.test(li.textContent))) bad('door row should stay unlinked');
if (!dd.querySelector('#buy').previousElementSibling || dd.querySelector('#buy').previousElementSibling.textContent !== DISC) bad('door disclosure');
const doorHtml = read('dist/cabinet-door-calculator/index.html');
const doorCopy = doorHtml.slice(doorHtml.indexOf('last=['), doorHtml.indexOf('function draw'));
if (doorCopy.includes('amazon.com')) bad('door copy includes affiliate url');
if (!doorHtml.includes('BreadcrumbList') || !doorHtml.includes('"dateModified":"2026-12-14"')) bad('door schema');
if (!doorHtml.includes('/how-to/overlay-vs-inset-cabinet-doors/')) bad('door calculator missing overlay guide');
if (!dd.querySelector('#how .wrap.guide') || !dd.querySelector('#faq .wrap.guide')) bad('door calculator guide column');

const kitchen = load('dist/kitchen-cabinet-calculator/index.html', 'https://cabinetcalculator.com/kitchen-cabinet-calculator/');
const kd = kitchen.window.document;
const slides = [...kd.querySelectorAll('#buy a.paid')].find(a => a.getAttribute('data-item') === 'drawer slides');
if (!slides) bad('kitchen drawer slides link');
else { linkOk(slides, 'slides'); if (!slides.parentElement.classList.contains('buy-foot')) bad('kitchen pill placement'); }
const kdisc = kd.querySelector('#buy') && kd.querySelector('#buy').previousElementSibling;
if (!kdisc || kdisc.textContent !== DISC) bad('kitchen disclosure');
[...kd.querySelectorAll('#buy li')].forEach(li => {
  const first = li.querySelector('span') && li.querySelector('span').firstChild;
  if (!first || first.nodeType !== 3) bad('kitchen label', li.textContent.slice(0, 80));
});
if (!/side-mount/.test(kd.querySelector('#buy').textContent)) bad('kitchen slides text');
const khtml = read('dist/kitchen-cabinet-calculator/index.html');
const kcopy = khtml.slice(khtml.indexOf('const asText='), khtml.indexOf("$('#print')"));
if (kcopy.includes('amazon.com') || kcopy.includes(tag)) bad('kitchen copy includes affiliate url');
if (!khtml.includes('BreadcrumbList')) bad('kitchen breadcrumb');
if (!kd.querySelector('#spreadsheet .wrap.guide')) bad('kitchen spreadsheet guide column');
const sheetLink = kd.querySelector('#spreadsheet a[href="/3-inch-cabinet-planning-spreadsheet.xlsx"]');
if (!sheetLink) bad('kitchen spreadsheet download link');
else {
  const sheetText = (kd.querySelector('#spreadsheet') && kd.querySelector('#spreadsheet').textContent) || '';
  if (!/free/i.test(sheetText) || !/no email|do not need to enter an email|you do not need an email/i.test(sheetText)) bad('kitchen spreadsheet free no-email copy', sheetText);
  if (!/3 in/.test(sheetText)) bad('kitchen spreadsheet 3 in copy', sheetText);
}
if (!khtml.includes('Is there a free cabinet planning spreadsheet?')) bad('kitchen spreadsheet faq');
if (!hd.querySelector('a[href="/kitchen-cabinet-calculator/#spreadsheet"]')) bad('home spreadsheet link');
{
  const xlsx = path.join(root, 'dist/3-inch-cabinet-planning-spreadsheet.xlsx');
  if (!fs.existsSync(xlsx)) bad('spreadsheet missing from dist');
  else {
    const buf = fs.readFileSync(xlsx);
    if (buf[0] !== 0x50 || buf[1] !== 0x4b) bad('spreadsheet is not an xlsx zip');
    const { execFileSync } = require('child_process');
    const core = execFileSync('unzip', ['-p', xlsx, 'docProps/core.xml'], { encoding: 'utf8' });
    const app = execFileSync('unzip', ['-p', xlsx, 'docProps/app.xml'], { encoding: 'utf8' });
    const sheets = execFileSync('unzip', ['-p', xlsx, 'xl/workbook.xml'], { encoding: 'utf8' });
    const meta = core + '\n' + app;
    if (!/<dc:creator[^>]*>Cabinet Calculator<\/dc:creator>/.test(core)) bad('spreadsheet creator', core);
    if (!/<cp:lastModifiedBy>Cabinet Calculator<\/cp:lastModifiedBy>/.test(core)) bad('spreadsheet lastModifiedBy', core);
    if (/Sarah|Merrion|smerrion|ubuntu/i.test(meta)) bad('spreadsheet metadata personal name', meta);
    if (/cabinetcal(?!culator)/i.test(meta + sheets)) bad('spreadsheet CabinetCal brand');
    if (!sheets.includes('Plan your wall') || !sheets.includes('Cabinet widths')) bad('spreadsheet sheets', sheets);
  }
}

const cost = read('dist/kitchen-cabinet-cost-calculator/index.html');
const costLd = [...cost.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).flat();
if (!costLd.some(x => x['@type'] === 'WebApplication' && x.dateModified === '2026-12-14' && x.author && x.author.name === 'Cabinet Calculator')) bad('cost webapp');
if (!costLd.some(x => x['@type'] === 'FAQPage')) bad('cost faq schema');
if (!costLd.some(x => x['@type'] === 'BreadcrumbList')) bad('cost breadcrumb');
if (!cost.includes('Related tools')) bad('cost related');
if (!cost.includes('data-preset="galley"') || !cost.includes('data-preset="lshape"') || !cost.includes('data-preset="ushape"') || !cost.includes('data-preset="island"')) bad('cost presets');
if (!cost.includes('How to measure linear feet in 2 minutes')) bad('cost measure guide');
if (!cost.includes('/how-to/build-a-plywood-drawer-box/') || !cost.includes('/how-to/overlay-vs-inset-cabinet-doors/') || !cost.includes('/cabinet-door-calculator/') || !cost.includes('/plywood-sheet-calculator/')) bad('cost guide links');
{
  const costDom = load('dist/kitchen-cabinet-cost-calculator/index.html', 'https://cabinetcalculator.com/kitchen-cabinet-cost-calculator/');
  const costDoc = costDom.window.document;
  const costBuy = costDoc.querySelector('#buyband .buy');
  if (!costBuy || !costBuy.previousElementSibling || costBuy.previousElementSibling.textContent !== DISC) bad('cost disclosure');
  const costLinks = [...costDoc.querySelectorAll('#buyband a.paid')];
  if (costLinks.length < 4) bad('cost links', costLinks.length);
  costLinks.forEach(a => { linkOk(a, 'cost'); if (!a.parentElement.classList.contains('buy-foot')) bad('cost pill'); });
}
if (!cost.includes('/cabinet-refacing-cost-calculator/')) bad('cost missing refacing cross-link');
if (!cost.includes('/how-to/paint-reface-or-replace-kitchen-cabinets/')) bad('cost missing paint reface replace guide');
if (!cost.includes('/kitchen-cabinet-quote-checklist/')) bad('cost missing quote checklist');

const reface = read('dist/cabinet-refacing-cost-calculator/index.html');
const refaceLd = [...reface.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).flat();
if (!refaceLd.some(x => x['@type'] === 'WebApplication' && x.dateModified === '2026-12-26' && x.author && x.author.name === 'Cabinet Calculator')) bad('reface webapp');
if (!refaceLd.some(x => x['@type'] === 'FAQPage')) bad('reface faq schema');
if (!refaceLd.some(x => x['@type'] === 'BreadcrumbList')) bad('reface breadcrumb');
if (!reface.includes('Related tools')) bad('reface related');
if (!reface.includes('Cabinet Refacing Cost Calculator: Pricing &amp; Quotes (2026)') && !reface.includes('Cabinet Refacing Cost Calculator: Pricing & Quotes (2026)')) bad('reface title');
if (!reface.includes('data-preset="galley"') || !reface.includes('data-preset="lshape"') || !reface.includes('data-preset="ushape"') || !reface.includes('data-preset="island"')) bad('reface presets');
if (!reface.includes('When refacing makes sense (and when to replace instead)')) bad('reface sense guide');
if (!reface.includes('How to count your doors and linear feet in 2 minutes')) bad('reface count guide');
if (!reface.includes('/kitchen-cabinet-cost-calculator/') || !reface.includes('/cabinet-door-calculator/') || !reface.includes('/drawer-box-calculator/') || !reface.includes('/how-to/overlay-vs-inset-cabinet-doors/') || !reface.includes('/how-to/build-a-plywood-drawer-box/') || !reface.includes('/how-to/paint-reface-or-replace-kitchen-cabinets/') || !reface.includes('/kitchen-cabinet-quote-checklist/')) bad('reface guide links');
if (!reface.includes('$6,500 to $19,000') || !reface.includes('$5,600 to $10,600') || !reface.includes('$2,500 to $6,000')) bad('reface FAQ numbers');
{
  const refaceDom = load('dist/cabinet-refacing-cost-calculator/index.html', 'https://cabinetcalculator.com/cabinet-refacing-cost-calculator/');
  const refaceDoc = refaceDom.window.document;
  const refaceBuy = refaceDoc.querySelector('#buyband .buy');
  if (!refaceBuy || !refaceBuy.previousElementSibling || refaceBuy.previousElementSibling.textContent !== DISC) bad('reface disclosure');
  const refaceLinks = [...refaceDoc.querySelectorAll('#buyband a.paid')];
  if (refaceLinks.length < 4) bad('reface links', refaceLinks.length);
  refaceLinks.forEach(a => { linkOk(a, 'reface'); if (!a.parentElement.classList.contains('buy-foot')) bad('reface pill'); });
  const faq = [...refaceDoc.querySelectorAll('.faq-a')].map(p => p.textContent).join(' ');
  const ld = [...refaceDoc.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).flat().find(x => x['@type'] === 'FAQPage');
  if (!ld || ld.mainEntity.map(q => q.acceptedAnswer.text).join(' ') !== faq) bad('reface FAQ schema differs from the page');
  if (refaceDoc.querySelector('#signup-email') && refaceDoc.querySelector('#calc') && refaceDoc.querySelector('#calc').contains(refaceDoc.querySelector('#signup-email'))) bad('reface email gate inside calculator');
  if (!refaceDoc.querySelector('.preset[data-preset="lshape"][aria-pressed="true"]')) bad('reface default L-shape preset');
  if (!refaceDoc.querySelector('.tier[data-tier="pro"][aria-pressed="true"]')) bad('reface default pro tier');
  if (!refaceDoc.querySelector('#t-replace') || refaceDoc.querySelector('#t-replace').textContent !== '$6,500 to $19,000') bad('reface default replacement', refaceDoc.querySelector('#t-replace') && refaceDoc.querySelector('#t-replace').textContent);
  if (!refaceDoc.querySelector('#t-pro') || refaceDoc.querySelector('#t-pro').textContent !== '$5,600 to $10,600') bad('reface default pro', refaceDoc.querySelector('#t-pro') && refaceDoc.querySelector('#t-pro').textContent);
  const breakRows = [...refaceDoc.querySelectorAll('#breakdown div')].map(d => d.textContent.replace(/\s+/g, ' ').trim());
  if (!breakRows.some(t => t.includes('Doors, veneer') && t.includes('$3,300 to $6,300'))) bad('reface materials row', breakRows);
  if (!breakRows.some(t => t.includes('Installation labor') && t.includes('$2,300 to $4,300'))) bad('reface labor row', breakRows);
  if (!breakRows.some(t => t.includes('Estimated total range') && t.includes('$5,600 to $10,600'))) bad('reface total row', breakRows);
  if (!breakRows.some(t => t.includes('Estimated savings') && t.includes('$900 to $8,400'))) bad('reface savings row', breakRows);
}

['dist/index.html', 'dist/kitchen-cabinet-calculator/index.html', 'dist/cabinet-door-calculator/index.html', 'dist/kitchen-cabinet-cost-calculator/index.html', 'dist/cabinet-refacing-cost-calculator/index.html'].forEach(f => {
  if (!read(f).includes('By the Cabinet Calculator team')) bad('byline', f);
  if (!read(f).includes('id="related"')) bad('related', f);
});
const about = read('dist/about/index.html');
if (!about.includes('By the Cabinet Calculator team') || !about.includes(DISC) || !about.includes('BreadcrumbList')) bad('about');
const privacy = read('dist/privacy/index.html');
if (!privacy.includes(DISC) || !privacy.includes('Amazon') || privacy.includes('Google Fonts')) bad('privacy');
if (!privacy.includes('affiliate_click') && !privacy.toLowerCase().includes('record that click')) bad('privacy click note');
const smFiles = fs.readdirSync(path.join(root, 'dist')).filter(f => /^sitemap-\d+\.xml$/.test(f));
const sm = smFiles.map(f => read('dist/' + f)).join('\n');
if (!sm.includes('<lastmod>') || !sm.includes('2027-01-02')) bad('sitemap lastmod');
if (read('dist/sitemap-index.xml').includes('/404') || sm.includes('/404')) bad('404 in sitemap');
function pageUrl(file) {
  let rel = path.relative(path.join(root, 'dist'), file).split(path.sep).join('/');
  rel = rel.replace(/index\.html$/, '');
  if (rel === '') return 'https://cabinetcalculator.com/';
  if (!rel.endsWith('/')) rel += '/';
  return 'https://cabinetcalculator.com/' + rel;
}
const htmlFiles = [];
(function walkDist(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walkDist(p);
    else if (name.endsWith('.html')) htmlFiles.push(p);
  }
})(path.join(root, 'dist'));
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
htmlFiles.forEach(file => {
  const rel = path.relative(root, file);
  const html = read(rel);
  const stripped = html.split(tag).join('').replace(/cabinetcalculator/ig, '');
  if (/cabinetcal/i.test(stripped)) bad('CabinetCal brand', rel);
  if (rel.endsWith(path.join('dist', '404.html')) || rel.endsWith('dist/404.html')) return;
  const url = pageUrl(file);
  if (url === 'https://cabinetcalculator.com/embed/kitchen-cabinet-cost/') {
    if (locs.includes(url)) bad('embed widget in sitemap', url);
    if (!html.includes('noindex, follow')) bad('embed widget missing noindex', rel);
    return;
  }
  if (!locs.includes(url)) bad('sitemap missing', url);
});
['https://cabinetcalculator.com/about/', 'https://cabinetcalculator.com/privacy/', 'https://cabinetcalculator.com/embed/', 'https://cabinetcalculator.com/plywood-sheet-calculator/', 'https://cabinetcalculator.com/shelf-spacing-calculator/', 'https://cabinetcalculator.com/how-to/', 'https://cabinetcalculator.com/how-to/build-a-plywood-drawer-box/', 'https://cabinetcalculator.com/how-to/overlay-vs-inset-cabinet-doors/', 'https://cabinetcalculator.com/how-to/paint-reface-or-replace-kitchen-cabinets/', 'https://cabinetcalculator.com/how-to/scribe-and-install-cabinet-filler-strip/', 'https://cabinetcalculator.com/how-to/plywood-sheets-for-base-cabinets/', 'https://cabinetcalculator.com/drawer-box-calculator/', 'https://cabinetcalculator.com/cabinet-filler-strip-calculator/', 'https://cabinetcalculator.com/cabinet-refacing-cost-calculator/', 'https://cabinetcalculator.com/kitchen-cabinet-cost-calculator/', 'https://cabinetcalculator.com/kitchen-cabinet-quote-checklist/'].forEach(url => {
  if (!locs.includes(url)) bad('sitemap required', url);
});
if (locs.includes('https://cabinetcalculator.com/embed/kitchen-cabinet-cost/')) bad('embed widget in sitemap');

const ply = load('dist/plywood-sheet-calculator/index.html', 'https://cabinetcalculator.com/plywood-sheet-calculator/');
const pd = ply.window.document;
if (!pd.querySelector('#buy') || !pd.querySelector('#buy').previousElementSibling || pd.querySelector('#buy').previousElementSibling.textContent !== DISC) bad('plywood disclosure');
const plyLinks = [...pd.querySelectorAll('#buy a.paid')];
if (plyLinks.length < 1) bad('plywood links', plyLinks.length);
plyLinks.forEach(a => { linkOk(a, 'plywood'); if (!a.parentElement.classList.contains('buy-foot')) bad('plywood pill'); });
if (!pd.querySelector('#buy').textContent.includes('2')) bad('example should be 2 sheets');
const plyHtml = read('dist/plywood-sheet-calculator/index.html');
if (!plyHtml.includes('"@type":"FAQPage"') || !plyHtml.includes('"@type":"HowTo"') || !plyHtml.includes('"dateModified":"2026-12-15"')) bad('plywood schema');
if (!plyHtml.includes('/how-to/plywood-sheets-for-base-cabinets/')) bad('plywood calculator missing sheets guide');
if (!pd.querySelector('#how .wrap.guide') || !pd.querySelector('#faq .wrap.guide')) bad('plywood calculator guide column');
const plyCopyAt = plyHtml.indexOf("last=['PLYWOOD");
if (plyCopyAt < 0 || plyHtml.slice(plyCopyAt, plyHtml.indexOf('.join(', plyCopyAt)).includes('amazon.com')) bad('plywood copy includes affiliate url');

const shelf = load('dist/shelf-spacing-calculator/index.html', 'https://cabinetcalculator.com/shelf-spacing-calculator/');
const sd = shelf.window.document;
if (!sd.querySelector('#buy') || sd.querySelector('#buy').previousElementSibling.textContent !== DISC) bad('shelf disclosure');
const shelfLinks = [...sd.querySelectorAll('#buy a.paid')];
if (shelfLinks.length < 2) bad('shelf links', shelfLinks.length);
shelfLinks.forEach(a => { linkOk(a, 'shelf'); if (!a.parentElement.classList.contains('buy-foot')) bad('shelf pill'); });
if (!sd.querySelector('#warn').textContent.includes('0.02 in per foot')) bad('sag warning');
const shelfHtml = read('dist/shelf-spacing-calculator/index.html');
if (!shelfHtml.includes('"@type":"FAQPage"') || !shelfHtml.includes('"@type":"HowTo"') || !shelfHtml.includes('32 mm')) bad('shelf schema');
if (!shelfHtml.includes('id="signup"') || !plyHtml.includes('id="signup"')) bad('signup form');
if (!read('dist/privacy/index.html').includes('Cloudflare D1') || !read('dist/privacy/index.html').includes('Unsubscribe')) bad('privacy email');

if (fs.existsSync(path.join(root, 'dist/videos'))) bad('videos path should not exist');
const howto = read('dist/how-to/index.html');
if (!howto.includes('How-To Videos &amp; Guides — Cabinet Calculator') && !howto.includes('How-To Videos & Guides — Cabinet Calculator')) bad('how-to title');
if (!howto.includes('https://www.youtube-nocookie.com/embed/YxK3lx-Bidw') || !howto.includes('loading="lazy"')) bad('walkthrough embed');
if (!howto.includes('https://www.youtube-nocookie.com/embed/ywdhl1T9VoY') || !howto.includes('/plywood-sheet-calculator/')) bad('plywood demo short');
if (!howto.includes('https://www.youtube-nocookie.com/embed/k9McqplI5TQ') || !howto.includes('/kitchen-cabinet-calculator/')) bad('kitchen demo short');
if (!howto.includes('How Many Cabinets Fit on a 12-Foot Kitchen Wall?')) bad('kitchen demo title');
if (!howto.includes('https://www.youtube.com/@cabinetcalculator')) bad('channel link');
if (!howto.includes('BreadcrumbList') || !howto.includes('Quick Calculator Demos')) bad('how-to seo');
if (howto.includes('coming soon') || howto.includes('Coming soon')) bad('empty guides placeholder');
if (!howto.includes('Step-by-Step Guides')) bad('guides section missing');
if (!howto.includes('/how-to/build-a-plywood-drawer-box/')) bad('how-to index missing drawer box guide');
if (!howto.includes('How to Build a Simple Plywood Drawer Box Step by Step')) bad('how-to guide title');
if (!howto.includes('/how-to/overlay-vs-inset-cabinet-doors/')) bad('how-to index missing overlay vs inset guide');
if (!howto.includes('Overlay vs. Inset Cabinet Doors: How to Measure and Size Them')) bad('how-to overlay guide title');
if (!howto.includes('/how-to/paint-reface-or-replace-kitchen-cabinets/')) bad('how-to index missing paint reface replace guide');
if (!howto.includes('Paint, Reface, or Replace Kitchen Cabinets: How to Choose')) bad('how-to paint reface replace guide title');
if (!howto.includes('/how-to/scribe-and-install-cabinet-filler-strip/')) bad('how-to index missing filler strip guide');
if (!howto.includes('How to Scribe and Install a Cabinet Filler Strip Against an Uneven Wall')) bad('how-to filler strip guide title');
if (!howto.includes('/how-to/plywood-sheets-for-base-cabinets/')) bad('how-to index missing plywood sheets guide');
if (!howto.includes('How Many Sheets of Plywood Do You Need for Base Cabinets?')) bad('how-to plywood sheets guide title');
if (/cabinetcal/i.test(howto.split(tag).join('').replace(/cabinetcalculator/ig, ''))) bad('how-to brand');
if (locs.includes('https://cabinetcalculator.com/videos/')) bad('videos in sitemap');

if (!fs.existsSync(path.join(root, 'dist/how-to/build-a-plywood-drawer-box/index.html'))) bad('drawer box how-to missing');
else {
  const guideHtml = read('dist/how-to/build-a-plywood-drawer-box/index.html');
  const guide = load('dist/how-to/build-a-plywood-drawer-box/index.html', 'https://cabinetcalculator.com/how-to/build-a-plywood-drawer-box/');
  const gd = guide.window.document;
  if (!guideHtml.includes('How to Build a Simple Plywood Drawer Box Step by Step — Cabinet Calculator')) bad('drawer how-to title');
  if (!guideHtml.includes('By the Cabinet Calculator team')) bad('drawer how-to byline');
  if (!guideHtml.includes('"@type":"HowTo"') && !guideHtml.includes('"@type": "HowTo"')) bad('drawer how-to HowTo schema');
  if (!guideHtml.includes('"@type":"Article"') && !guideHtml.includes('"@type": "Article"')) bad('drawer how-to Article schema');
  if (!guideHtml.includes('BreadcrumbList')) bad('drawer how-to breadcrumb');
  if (!guideHtml.includes('"datePublished":"2026-12-22"') || !guideHtml.includes('"dateModified":"2026-12-23"')) bad('drawer how-to dates');
  if (!guideHtml.includes('/drawer-box-calculator/') || !guideHtml.includes('/cabinet-door-calculator/') || !guideHtml.includes('/plywood-sheet-calculator/') || !guideHtml.includes('/how-to/')) bad('drawer how-to links');
  if (!guideHtml.includes('19-1/16') || !guideHtml.includes('19-23/32') || !guideHtml.includes('15/32')) bad('drawer how-to worked sizes');
  const guideBuy = gd.querySelector('.buy');
  if (!guideBuy || !guideBuy.previousElementSibling || guideBuy.previousElementSibling.textContent !== DISC) bad('drawer how-to disclosure');
  const guideLinks = [...gd.querySelectorAll('.buy a.paid')];
  if (guideLinks.length < 3) bad('drawer how-to links count', guideLinks.length);
  guideLinks.forEach(a => { linkOk(a, 'drawer-howto'); if (!a.parentElement.classList.contains('buy-foot')) bad('drawer how-to pill'); });
  if (/cabinetcal/i.test(guideHtml.split(tag).join('').replace(/cabinetcalculator/ig, ''))) bad('drawer how-to brand');
}

if (!fs.existsSync(path.join(root, 'dist/how-to/overlay-vs-inset-cabinet-doors/index.html'))) bad('overlay vs inset how-to missing');
else {
  const overlayHtml = read('dist/how-to/overlay-vs-inset-cabinet-doors/index.html');
  const overlay = load('dist/how-to/overlay-vs-inset-cabinet-doors/index.html', 'https://cabinetcalculator.com/how-to/overlay-vs-inset-cabinet-doors/');
  const od = overlay.window.document;
  if (!overlayHtml.includes('Overlay vs. Inset Cabinet Doors: How to Measure and Size Them — Cabinet Calculator')) bad('overlay how-to title');
  if (!overlayHtml.includes('By the Cabinet Calculator team')) bad('overlay how-to byline');
  if (!overlayHtml.includes('"@type":"HowTo"') && !overlayHtml.includes('"@type": "HowTo"')) bad('overlay how-to HowTo schema');
  if (!overlayHtml.includes('"@type":"Article"') && !overlayHtml.includes('"@type": "Article"')) bad('overlay how-to Article schema');
  if (!overlayHtml.includes('BreadcrumbList')) bad('overlay how-to breadcrumb');
  if (!overlayHtml.includes('"datePublished":"2026-12-25"') || !overlayHtml.includes('"dateModified":"2026-12-25"')) bad('overlay how-to dates');
  if (!overlayHtml.includes('/cabinet-door-calculator/') || !overlayHtml.includes('/kitchen-cabinet-calculator/') || !overlayHtml.includes('/cabinet-filler-strip-calculator/') || !overlayHtml.includes('/drawer-box-calculator/') || !overlayHtml.includes('/how-to/build-a-plywood-drawer-box/') || !overlayHtml.includes('/how-to/')) bad('overlay how-to links');
  if (!overlayHtml.includes('14-7/8') || !overlayHtml.includes('13-15/16') || !overlayHtml.includes('14-11/16') || !overlayHtml.includes('13-13/32')) bad('overlay how-to worked sizes');
  const overlayBuy = od.querySelector('.buy');
  if (!overlayBuy || !overlayBuy.previousElementSibling || overlayBuy.previousElementSibling.textContent !== DISC) bad('overlay how-to disclosure');
  const overlayLinks = [...od.querySelectorAll('.buy a.paid')];
  if (overlayLinks.length < 4) bad('overlay how-to links count', overlayLinks.length);
  overlayLinks.forEach(a => { linkOk(a, 'overlay-howto'); if (!a.parentElement.classList.contains('buy-foot')) bad('overlay how-to pill'); });
  if (/cabinetcal/i.test(overlayHtml.split(tag).join('').replace(/cabinetcalculator/ig, ''))) bad('overlay how-to brand');
}

if (!fs.existsSync(path.join(root, 'dist/how-to/paint-reface-or-replace-kitchen-cabinets/index.html'))) bad('paint reface replace how-to missing');
else {
  const chooseHtml = read('dist/how-to/paint-reface-or-replace-kitchen-cabinets/index.html');
  const choose = load('dist/how-to/paint-reface-or-replace-kitchen-cabinets/index.html', 'https://cabinetcalculator.com/how-to/paint-reface-or-replace-kitchen-cabinets/');
  const cd = choose.window.document;
  if (!chooseHtml.includes('Paint, Reface, or Replace Kitchen Cabinets: How to Choose — Cabinet Calculator')) bad('paint reface replace how-to title');
  if (!chooseHtml.includes('By the Cabinet Calculator team')) bad('paint reface replace how-to byline');
  if (!chooseHtml.includes('"@type":"Article"') && !chooseHtml.includes('"@type": "Article"')) bad('paint reface replace Article schema');
  if (!chooseHtml.includes('"@type":"FAQPage"') && !chooseHtml.includes('"@type": "FAQPage"')) bad('paint reface replace FAQ schema');
  if (!chooseHtml.includes('BreadcrumbList')) bad('paint reface replace breadcrumb');
  if (!chooseHtml.includes('"datePublished":"2026-12-26"') || !chooseHtml.includes('"dateModified":"2026-12-26"')) bad('paint reface replace dates');
  if (!chooseHtml.includes('/cabinet-refacing-cost-calculator/') || !chooseHtml.includes('/kitchen-cabinet-cost-calculator/') || !chooseHtml.includes('/cabinet-door-calculator/') || !chooseHtml.includes('/how-to/overlay-vs-inset-cabinet-doors/') || !chooseHtml.includes('/how-to/') || !chooseHtml.includes('/kitchen-cabinet-quote-checklist/')) bad('paint reface replace links');
  if (!chooseHtml.includes('$2,500 to $6,000') || !chooseHtml.includes('$2,000 to $4,300') || !chooseHtml.includes('$5,600 to $10,600') || !chooseHtml.includes('$6,500 to $19,000') || !chooseHtml.includes('$900 to $8,400')) bad('paint reface replace cost numbers');
  if (!chooseHtml.includes('$1,200 to $2,400') || !chooseHtml.includes('$5,000 to $8,500') || !chooseHtml.includes('$2,700 to $5,600') || !chooseHtml.includes('$6,700 to $11,400')) bad('paint reface replace material numbers');
  if (!chooseHtml.includes('5-Minute Cabinet Box Check') || !chooseHtml.includes('Paint vs. reface vs. replace')) bad('paint reface replace sections');
  if (!cd.querySelector('.wrap.guide')) bad('paint reface replace guide column');
  if (!cd.querySelector('svg[role="img"]')) bad('paint reface replace svg');
  const chooseBuy = cd.querySelector('.buy');
  if (!chooseBuy || !chooseBuy.previousElementSibling || chooseBuy.previousElementSibling.textContent !== DISC) bad('paint reface replace disclosure');
  const chooseLinks = [...cd.querySelectorAll('.buy a.paid')];
  if (chooseLinks.length < 4) bad('paint reface replace links count', chooseLinks.length);
  chooseLinks.forEach(a => { linkOk(a, 'choose-howto'); if (!a.parentElement.classList.contains('buy-foot')) bad('paint reface replace pill'); });
  const faq = [...cd.querySelectorAll('.faq-a')].map(p => p.textContent).join(' ');
  const ld = [...cd.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).flat().find(x => x['@type'] === 'FAQPage');
  if (!ld || ld.mainEntity.map(q => q.acceptedAnswer.text).join(' ') !== faq) bad('paint reface replace FAQ schema differs from the page');
  if (/cabinetcal/i.test(chooseHtml.split(tag).join('').replace(/cabinetcalculator/ig, ''))) bad('paint reface replace brand');
}

if (!fs.existsSync(path.join(root, 'dist/how-to/scribe-and-install-cabinet-filler-strip/index.html'))) bad('filler strip how-to missing');
else {
  const fillerGuideHtml = read('dist/how-to/scribe-and-install-cabinet-filler-strip/index.html');
  const fillerGuide = load('dist/how-to/scribe-and-install-cabinet-filler-strip/index.html', 'https://cabinetcalculator.com/how-to/scribe-and-install-cabinet-filler-strip/');
  const fgd = fillerGuide.window.document;
  if (!fillerGuideHtml.includes('How to Scribe and Install a Cabinet Filler Strip Against an Uneven Wall — Cabinet Calculator')) bad('filler how-to title');
  if (!fillerGuideHtml.includes('By the Cabinet Calculator team')) bad('filler how-to byline');
  if (!fillerGuideHtml.includes('"@type":"HowTo"') && !fillerGuideHtml.includes('"@type": "HowTo"')) bad('filler how-to HowTo schema');
  if (!fillerGuideHtml.includes('"@type":"Article"') && !fillerGuideHtml.includes('"@type": "Article"')) bad('filler how-to Article schema');
  if (!fillerGuideHtml.includes('"@type":"FAQPage"') && !fillerGuideHtml.includes('"@type": "FAQPage"')) bad('filler how-to FAQ schema');
  if (!fillerGuideHtml.includes('BreadcrumbList')) bad('filler how-to breadcrumb');
  if (!fillerGuideHtml.includes('"datePublished":"2026-12-29"') || !fillerGuideHtml.includes('"dateModified":"2026-12-29"')) bad('filler how-to dates');
  if (!fillerGuideHtml.includes('https://cabinetcalculator.com/how-to/scribe-and-install-cabinet-filler-strip/')) bad('filler how-to canonical');
  if (!fillerGuideHtml.includes('/cabinet-filler-strip-calculator/') || !fillerGuideHtml.includes('/kitchen-cabinet-calculator/') || !fillerGuideHtml.includes('/cabinet-door-calculator/') || !fillerGuideHtml.includes('/how-to/overlay-vs-inset-cabinet-doors/') || !fillerGuideHtml.includes('/how-to/build-a-plywood-drawer-box/') || !fillerGuideHtml.includes('/how-to/')) bad('filler how-to links');
  if (!fillerGuideHtml.includes('2-1/2') || !fillerGuideHtml.includes('2-5/8') || !fillerGuideHtml.includes('2-3/8') || !fillerGuideHtml.includes('95-1/2') || !fillerGuideHtml.includes('3 in × 36 in') || !fillerGuideHtml.includes('3/8') || !fillerGuideHtml.includes('2-3/4')) bad('filler how-to worked sizes');
  if (fillerGuideHtml.includes('set a compass to the 2-5/8') || fillerGuideHtml.includes('Set a compass to the 2-5/8') || fillerGuideHtml.includes('widest gap sets the scribe')) bad('filler how-to old compass setting');
  if (fillerGuideHtml.includes('Top view of the tapered gap') || fillerGuideHtml.includes('36 in wall cabinets')) bad('filler how-to diagram or cabinet wording');
  if (!fillerGuideHtml.includes('Close-up of the gap') || !fillerGuideHtml.includes('36 in tall cabinets')) bad('filler how-to close-up or tall cabinets');
  if (!fgd.querySelector('.wrap.guide')) bad('filler how-to guide column');
  if ([...fgd.querySelectorAll('svg[role="img"]')].length < 2) bad('filler how-to svg count');
  const fillerGuideBuy = fgd.querySelector('.buy');
  if (!fillerGuideBuy || !fillerGuideBuy.previousElementSibling || fillerGuideBuy.previousElementSibling.textContent !== DISC) bad('filler how-to disclosure');
  const fillerGuideLinks = [...fgd.querySelectorAll('.buy a.paid')];
  if (fillerGuideLinks.length < 4) bad('filler how-to links count', fillerGuideLinks.length);
  fillerGuideLinks.forEach(a => { linkOk(a, 'filler-howto'); if (!a.parentElement.classList.contains('buy-foot')) bad('filler how-to pill'); });
  const faq = [...fgd.querySelectorAll('.faq-a')].map(p => p.textContent).join(' ');
  const ld = [...fgd.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).flat().find(x => x['@type'] === 'FAQPage');
  if (!ld || ld.mainEntity.map(q => q.acceptedAnswer.text).join(' ') !== faq) bad('filler how-to FAQ schema differs from the page');
  if (/cabinetcal/i.test(fillerGuideHtml.split(tag).join('').replace(/cabinetcalculator/ig, ''))) bad('filler how-to brand');
}

if (!fs.existsSync(path.join(root, 'dist/how-to/plywood-sheets-for-base-cabinets/index.html'))) bad('plywood sheets how-to missing');
else {
  const plyGuideHtml = read('dist/how-to/plywood-sheets-for-base-cabinets/index.html');
  const plyGuide = load('dist/how-to/plywood-sheets-for-base-cabinets/index.html', 'https://cabinetcalculator.com/how-to/plywood-sheets-for-base-cabinets/');
  const pgd = plyGuide.window.document;
  if (!plyGuideHtml.includes('How Many Sheets of Plywood Do You Need for Base Cabinets? — Cabinet Calculator')) bad('plywood sheets how-to title');
  if (!plyGuideHtml.includes('By the Cabinet Calculator team')) bad('plywood sheets how-to byline');
  if (!plyGuideHtml.includes('"@type":"HowTo"') && !plyGuideHtml.includes('"@type": "HowTo"')) bad('plywood sheets how-to HowTo schema');
  if (!plyGuideHtml.includes('"@type":"Article"') && !plyGuideHtml.includes('"@type": "Article"')) bad('plywood sheets how-to Article schema');
  if (!plyGuideHtml.includes('"@type":"FAQPage"') && !plyGuideHtml.includes('"@type": "FAQPage"')) bad('plywood sheets how-to FAQ schema');
  if (!plyGuideHtml.includes('BreadcrumbList')) bad('plywood sheets how-to breadcrumb');
  if (!plyGuideHtml.includes('"datePublished":"2027-01-01"') || !plyGuideHtml.includes('"dateModified":"2027-01-01"')) bad('plywood sheets how-to dates');
  if (!plyGuideHtml.includes('https://cabinetcalculator.com/how-to/plywood-sheets-for-base-cabinets/')) bad('plywood sheets how-to canonical');
  if (!plyGuideHtml.includes('/plywood-sheet-calculator/') || !plyGuideHtml.includes('/kitchen-cabinet-calculator/') || !plyGuideHtml.includes('/shelf-spacing-calculator/') || !plyGuideHtml.includes('/kitchen-cabinet-cost-calculator/') || !plyGuideHtml.includes('/drawer-box-calculator/') || !plyGuideHtml.includes('/how-to/build-a-plywood-drawer-box/') || !plyGuideHtml.includes('/how-to/')) bad('plywood sheets how-to links');
  if (!plyGuideHtml.includes('7 sheets') || !plyGuideHtml.includes('28-9/16') || !plyGuideHtml.includes('23/32') || !plyGuideHtml.includes('34-1/2') || !plyGuideHtml.includes('14,730') || !plyGuideHtml.includes('23-13/16')) bad('plywood sheets how-to worked sizes');
  if (!pgd.querySelector('.wrap.guide')) bad('plywood sheets how-to guide column');
  if ([...pgd.querySelectorAll('svg[role="img"]')].length < 2) bad('plywood sheets how-to svg count');
  const plyGuideBuy = pgd.querySelector('.buy');
  if (!plyGuideBuy || !plyGuideBuy.previousElementSibling || plyGuideBuy.previousElementSibling.textContent !== DISC) bad('plywood sheets how-to disclosure');
  const plyGuideLinks = [...pgd.querySelectorAll('.buy a.paid')];
  if (plyGuideLinks.length < 3) bad('plywood sheets how-to links count', plyGuideLinks.length);
  plyGuideLinks.forEach(a => { linkOk(a, 'plywood-howto'); if (!a.parentElement.classList.contains('buy-foot')) bad('plywood sheets how-to pill'); });
  const faq = [...pgd.querySelectorAll('.faq-a')].map(p => p.textContent).join(' ');
  const ld = [...pgd.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).flat().find(x => x['@type'] === 'FAQPage');
  if (!ld || ld.mainEntity.map(q => q.acceptedAnswer.text).join(' ') !== faq) bad('plywood sheets how-to FAQ schema differs from the page');
  const hrefs = [...pgd.querySelectorAll('a')].map(a => (a.textContent || '').trim());
  if (hrefs.some(t => /plywood-sheet-calculator|kitchen-cabinet-calculator|shelf-spacing-calculator|drawer-box-calculator|plywood-sheets-for-base-cabinets/.test(t))) bad('plywood sheets how-to hyphenated link text', hrefs);
  if (/cabinetcal/i.test(plyGuideHtml.split(tag).join('').replace(/cabinetcalculator/ig, ''))) bad('plywood sheets how-to brand');
}

const drawer = load('dist/drawer-box-calculator/index.html', 'https://cabinetcalculator.com/drawer-box-calculator/');
const drd = drawer.window.document;
if (!drd.querySelector('#buy') || !drd.querySelector('#buy').previousElementSibling || drd.querySelector('#buy').previousElementSibling.textContent !== DISC) bad('drawer disclosure');
const drawerLinks = [...drd.querySelectorAll('#buy a.paid')];
if (drawerLinks.length < 3) bad('drawer links', drawerLinks.length);
drawerLinks.forEach(a => { linkOk(a, 'drawer'); if (!a.parentElement.classList.contains('buy-foot')) bad('drawer pill'); });
if (!drd.querySelector('#big') || !/20/.test(drd.querySelector('#big').textContent)) bad('drawer default size', drd.querySelector('#big') && drd.querySelector('#big').textContent);
const drawerHtml = read('dist/drawer-box-calculator/index.html');
if (!drawerHtml.includes('BreadcrumbList') || !drawerHtml.includes('"@type":"FAQPage"')) bad('drawer schema');
if (!drawerHtml.includes('id="u-in"') || !drawerHtml.includes('id="u-mm"')) bad('drawer units');
if (!drawerHtml.includes('/how-to/build-a-plywood-drawer-box/')) bad('drawer calculator missing drawer box guide');
if (!drd.querySelector('#how .wrap.guide') || !drd.querySelector('#faq .wrap.guide')) bad('drawer calculator guide column');

const filler = load('dist/cabinet-filler-strip-calculator/index.html', 'https://cabinetcalculator.com/cabinet-filler-strip-calculator/');
const fd = filler.window.document;
if (!fd.querySelector('#buy') || !fd.querySelector('#buy').previousElementSibling || fd.querySelector('#buy').previousElementSibling.textContent !== DISC) bad('filler disclosure');
const fillerLinks = [...fd.querySelectorAll('#buy a.paid')];
if (fillerLinks.length < 3) bad('filler links', fillerLinks.length);
fillerLinks.forEach(a => { linkOk(a, 'filler'); if (!a.parentElement.classList.contains('buy-foot')) bad('filler pill'); });
if (!fd.querySelector('#big') || !/3/.test(fd.querySelector('#big').textContent)) bad('filler default', fd.querySelector('#big') && fd.querySelector('#big').textContent);
const fillerHtml = read('dist/cabinet-filler-strip-calculator/index.html');
if (!fillerHtml.includes('BreadcrumbList') || !fillerHtml.includes('"@type":"FAQPage"')) bad('filler schema');
if (!fillerHtml.includes('/how-to/scribe-and-install-cabinet-filler-strip/')) bad('filler calculator missing scribe guide');
if (!fd.querySelector('#how .wrap.guide') || !fd.querySelector('#faq .wrap.guide')) bad('filler calculator guide column');
if (!fillerHtml.includes('overlaps the cabinet edge at the tightest spot')) bad('filler calculator scribe copy');
if (fillerHtml.includes('set a compass to the widest gap') || fillerHtml.includes('set a compass or scribe to the widest gap')) bad('filler calculator old scribe copy');
{
  const fillerFaq = [...fd.querySelectorAll('#faq p')].map(p => p.textContent).join(' ');
  const fillerLd = [...fd.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).flat().find(x => x['@type'] === 'FAQPage');
  if (!fillerLd || fillerLd.mainEntity.map(q => q.acceptedAnswer.text).join(' ') !== fillerFaq) bad('filler FAQ schema differs from the page');
}

['dist/index.html', 'dist/plywood-sheet-calculator/index.html', 'dist/shelf-spacing-calculator/index.html', 'dist/cabinet-door-calculator/index.html', 'dist/kitchen-cabinet-calculator/index.html', 'dist/kitchen-cabinet-cost-calculator/index.html', 'dist/cabinet-refacing-cost-calculator/index.html'].forEach(f => {
  const html = read(f);
  if (!html.includes('id="u-in"') || !html.includes('id="u-mm"')) bad('units toggle missing', f);
});
if (!read('dist/index.html').includes('href="/cabinet-refacing-cost-calculator/"')) bad('footer missing refacing calculator');
if (!read('dist/index.html').includes('href="/embed/"')) bad('footer missing embed calculator');
if (!read('dist/cabinet-refacing-cost-calculator/index.html').includes('Cabinet refacing cost calculator')) bad('reface footer label');
if (!read('dist/kitchen-cabinet-cost-calculator/index.html').includes('href="/embed/"')) bad('cost page missing embed link');
if (!read('dist/index.html').includes('href="/kitchen-cabinet-quote-checklist/"')) bad('footer missing quote checklist');
if (!read('dist/index.html').includes('/how-to/plywood-sheets-for-base-cabinets/')) bad('home missing plywood sheets guide');
if (!hd.querySelector('#how .wrap.guide') || !hd.querySelector('#faq .wrap.guide')) bad('home guide column');
if (read('dist/index.html').includes('Example: one 30 in base cabinet. Change the numbers to yours.') === false) bad('home example intro');
if (/related calculators|Need door sizes|Need a sheet count/i.test((hd.querySelector('#ex') && hd.querySelector('#ex').textContent) || '')) bad('home example intro restored related links');

if (!fs.existsSync(path.join(root, 'dist/kitchen-cabinet-quote-checklist/index.html'))) bad('quote checklist missing');
else {
  const quoteHtml = read('dist/kitchen-cabinet-quote-checklist/index.html');
  const quote = load('dist/kitchen-cabinet-quote-checklist/index.html', 'https://cabinetcalculator.com/kitchen-cabinet-quote-checklist/');
  const qd = quote.window.document;
  const qTitle = (qd.querySelector('title') && qd.querySelector('title').textContent) || '';
  const qDesc = (qd.querySelector('meta[name="description"]') && qd.querySelector('meta[name="description"]').getAttribute('content')) || '';
  if (qTitle !== 'Kitchen Cabinet Quote Checklist — Cabinet Calculator') bad('quote checklist title', qTitle);
  if (qTitle.length > 60) bad('quote checklist title length', qTitle.length);
  if (!qDesc || qDesc.length > 155) bad('quote checklist description length', qDesc.length);
  if (!qd.querySelector('.wrap.guide')) bad('quote checklist guide column');
  if (!qd.querySelector('h1') || qd.querySelector('h1').textContent !== 'Kitchen Cabinet Quote Checklist') bad('quote checklist h1');
  if (!quoteHtml.includes('By the Cabinet Calculator team')) bad('quote checklist byline');
  if (!qd.querySelector('#print-btn') || !/Print \/ Save as PDF/.test(qd.querySelector('#print-btn').textContent)) bad('quote checklist print button');
  if (!qd.querySelector('#reset-btn') || !/Reset checks/.test(qd.querySelector('#reset-btn').textContent)) bad('quote checklist reset');
  const boxes = [...qd.querySelectorAll('#quote-form input[type="checkbox"]')];
  if (boxes.length < 25) bad('quote checklist checkbox count', boxes.length);
  if (!qd.querySelector('#box-34') || !qd.querySelector('#door-dovetail') || !qd.querySelector('#lay-lf') || !qd.querySelector('#ins-demo') || !qd.querySelector('#pay-final')) bad('quote checklist section checks');
  if (!quoteHtml.includes('Side-by-Side Quote Comparison Sheet')) bad('quote checklist comparison sheet');
  if (!quoteHtml.includes('Quote A') || !quoteHtml.includes('Quote B') || !quoteHtml.includes('Quote C')) bad('quote checklist quote columns');
  if (!quoteHtml.includes('Box Material') || !quoteHtml.includes('Drawer Slides') || !quoteHtml.includes('Demo/Install Included?') || !quoteHtml.includes('Lead Time') || !quoteHtml.includes('Total Price')) bad('quote checklist comparison rows');
  if (!quoteHtml.includes('$1,400 to $2,300') || !quoteHtml.includes('$4,000 to $12,000') || !quoteHtml.includes('$6,500 to $19,000') || !quoteHtml.includes('$13,500 to $34,000') || !quoteHtml.includes('$2,500 to $6,000') || !quoteHtml.includes('$5,600 to $10,600')) bad('quote checklist cost numbers');
  if (!quoteHtml.includes('/kitchen-cabinet-cost-calculator/') || !quoteHtml.includes('/cabinet-refacing-cost-calculator/') || !quoteHtml.includes('/how-to/paint-reface-or-replace-kitchen-cabinets/')) bad('quote checklist calculator links');
  if (!qd.querySelector('#signup-email')) bad('quote checklist signup');
  if (qd.querySelector('#quote-form') && qd.querySelector('#quote-form').contains(qd.querySelector('#signup-email'))) bad('quote checklist email gate');
  if (!quoteHtml.includes('Get free kitchen planning tips and future checklists')) bad('quote checklist signup title');
  if (!quoteHtml.includes('"@type":"WebPage"') || !quoteHtml.includes('"@type":"HowTo"') || !quoteHtml.includes('"@type":"FAQPage"') || !quoteHtml.includes('BreadcrumbList')) bad('quote checklist schema');
  if (!quoteHtml.includes('@media print') || !quoteHtml.includes('CabinetCalculator.com')) bad('quote checklist print credit');
  if (!quoteHtml.includes('window.print()')) bad('quote checklist print script');
  const faq = [...qd.querySelectorAll('.faq-a')].map(p => p.textContent).join(' ');
  const ld = [...qd.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).flat().find(x => x['@type'] === 'FAQPage');
  if (!ld || ld.mainEntity.map(q => q.acceptedAnswer.text).join(' ') !== faq) bad('quote checklist FAQ schema differs from the page');
  if (/cabinetcal/i.test(quoteHtml.split(tag).join('').replace(/cabinetcalculator/ig, ''))) bad('quote checklist brand');
}

console.log(errs ? `site checks: ${errs} errors` : 'site checks: ok');
process.exitCode = errs ? 1 : 0;
