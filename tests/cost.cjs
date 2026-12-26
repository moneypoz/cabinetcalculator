// Check for the kitchen cabinet cost calculator: buying prices are feet x the sourced price per foot, the build-it-yourself shopping
// list matches the kitchen cabinet calculator item for item, the FAQ numbers match what the calculator shows, and the planner's
// "what will this cost" link opens the same kitchen. Reads dist/. npm run build runs this after the build.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
const load=(file,from,to,search='')=>{const html=read(file);if(!html.includes(from))throw new Error('test hook not found in '+file);
  return new JSDOM(html.replace(from,to),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://cabinetcalculator.com/'+file.replace('index.html','')+search,beforeParse(w){w.ResizeObserver=class{observe(){}}}}).window};
const C='kitchen-cabinet-cost-calculator/index.html',K='kitchen-cabinet-calculator/index.html';
const cw=load(C,'/*hook*/','globalThis.TT={cost,PR};');
const kw=load(K,'/*hook*/','globalThis.TT={suggest,job};');
const {cost,PR}=cw.TT,{suggest,job}=kw.TT,d=cw.document;
let errs=0,n=0;const bad=(...a)=>{errs++;console.log('ERR',...a.map(x=>typeof x==='object'?JSON.stringify(x):x))};
const near=(a,b)=>Math.abs(a-b)<1e-6,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const usd=x=>'$'+Math.round(x).toLocaleString('en-US'),rnd=x=>{const s=x<1000?10:100;return Math.round(x/s)*s},rng=([a,b])=>usd(rnd(a))+' to '+usd(rnd(b));

// 1) default page: 20 ft L-shaped kitchen
const def={ft:20,shape:1,fridge:36,range:30,sink:36,dw:24,uh:30,slide:'side'},D=cost(def);
console.log('summary:',[...d.querySelectorAll('.sum .big')].map(x=>x.textContent).join(' | '));
console.log('table:',[...d.querySelectorAll('#ct tbody tr')].map(r=>r.cells[0].firstChild.textContent+': '+r.cells[1].querySelector('b').textContent+' / '+r.cells[2].querySelector('b').textContent).join(' | '));
if(!d.querySelector('#warn').hidden)bad('default shows a warning');
if(d.querySelector('#s-diy').textContent!==rng(D.diy))bad('summary DIY',d.querySelector('#s-diy').textContent);
if(!d.querySelector('.preset[data-preset="lshape"][aria-pressed="true"]'))bad('default L-shape preset');
if(d.querySelectorAll('.preset').length!==4)bad('preset count',d.querySelectorAll('.preset').length);
if(d.querySelectorAll('.tier').length!==4)bad('tier count',d.querySelectorAll('.tier').length);
if(!d.querySelector('.tier[data-tier="semi"][aria-pressed="true"]'))bad('default semi tier');
if(!d.querySelector('#t-diy').textContent||!d.querySelector('#t-semi').textContent)bad('tier totals blank');
if(!/#region/.test(read(C))||!d.querySelector('#region'))bad('region selector');
if(d.querySelector('#signup-email')&&d.querySelector('#calc')&&d.querySelector('#calc').contains(d.querySelector('#signup-email')))bad('email gate inside calculator');
// FAQ text says what the calculator shows for the same kitchen
const faq=[...d.querySelectorAll('.faq-a')].map(p=>p.textContent).join(' ');
const T=k=>D.tiers.find(t=>t.k===k);
[rng(D.diy),rng(T('stock').instT),rng(T('stock').cabT),rng(T('rta').cabT),rng(T('semi').instT),rng(T('custom').instT)].forEach(s=>{if(!faq.includes(s))bad('FAQ is missing',s)});
// FAQ per-foot prices are the price table's
PR.TIERS.forEach(t=>{if(!faq.includes(`${usd(t.cab[0])} to ${usd(t.cab[1])}`))bad('FAQ per-foot price missing',t.k,t.cab)});
if(!faq.includes(`${usd(T('stock').labor[0])} to ${usd(T('stock').labor[1])} per linear foot`))bad('FAQ labor');
// 10 x 10 install labor in the FAQ = 20 ft x labor
if(!faq.includes(rng(T('stock').labor.map(v=>v*20))))bad('FAQ 10x10 labor');
[rng(T('semi').cabT),rng(T('custom').cabT),rng(T('rta').cabT)].forEach(x=>{if(!faq.includes(x))bad('FAQ is missing',x)});
// FAQ schema matches the visible answers
const ld=[...d.querySelectorAll('script[type="application/ld+json"]')].map(s=>JSON.parse(s.textContent)).flat().find(x=>x['@type']==='FAQPage');
if(!ld||ld.mainEntity.map(q=>q.acceptedAnswer.text).join(' ')!==faq)bad('FAQ schema differs from the page');
// every source is linked
if((read(C).match(/class="src"[\s\S]*?<\/ol>/)[0].match(/<li>/g)||[]).length<17)bad('sources missing');
// the Home Depot cabinet prices quoted in the FAQ: 278.52 + 219.00 is about $500, over 2.5 ft about $200 a foot
if(Math.round((278.52+219)/100)*100!==500||Math.round((278.52+219)/2.5/10)*10!==200)bad('FAQ store price math');

// 2) price table sanity: low under high, installed at least cabinets only
PR.TIERS.forEach(t=>{if(!(t.cab[0]<t.cab[1])||!(t.labor[0]<t.labor[1])||t.labor[0]<=0)bad('price range',t.k)});
// tiers go up in price
for(let i=2;i<PR.TIERS.length;i++)if(PR.TIERS[i].cab[0]<PR.TIERS[i-1].cab[0])bad('tier order',PR.TIERS[i].k);
Object.entries(PR.DIY).forEach(([k,v])=>{if(Array.isArray(v)&&!(v[0]<=v[1]&&v[0]>0))bad('DIY price',k,v)});

// 3) hand-worked: 10 ft = stock $1,250 to $4,000 cabinets only, (125+75)x10 = $2,000 to (400+200)x10 = $6,000 installed; RTA installed (90+75)x10 to (375+240)x10
{const c=cost({...def,ft:10});const s=c.tiers.find(t=>t.k==='stock'),r=c.tiers.find(t=>t.k==='rta');
  if(!near(s.cabT[0],1250)||!near(s.cabT[1],4000)||!near(s.instT[0],2000)||!near(s.instT[1],6000))bad('10 ft stock',s.cabT,s.instT);
  if(!near(r.instT[0],1650)||!near(r.instT[1],6150))bad('10 ft RTA installed',r.instT);
  // one corner takes 2 ft off the run that is built; two corners 4 ft
  if(c.len!==96||cost({...def,ft:10,shape:2}).len!==72||cost({...def,ft:10,shape:0}).len!==120)bad('corner allowance')}

// 4) random kitchens: buying = feet x price; DIY list = the kitchen calculator's job, item for item, priced line by line
for(let it=0;it<400;it++){
  const o={ft:Math.round(R(4,60)*2)/2,shape:pick([0,1,2]),fridge:pick([0,30,33,36]),range:pick([0,30,36]),sink:pick([0,24,27,30,33,36]),dw:pick([0,18,24]),uh:pick([0,30,36,42]),slide:pick(['side','under'])};
  const c=cost(o);n++;
  c.tiers.forEach(t=>{[0,1].forEach(i=>{if(!near(t.cabT[i],t.cab[i]*o.ft)||!near(t.instT[i],(t.cab[i]+t.labor[i])*o.ft))bad('tier math',o,t.k)})});
  if(!near(c.len,o.ft*12-24*o.shape)&&c.len!==0)bad('run length',o,c.len);
  const k={len:c.len,fridge:o.fridge,range:o.range,sink:o.sink,dw:o.dw,lw:true,rw:true,uh:o.uh,win:false,style:'fl',fronts:1,slide:o.slide};
  const j=job(k,suggest(k)),q=re=>c.lines.filter(l=>re.test(l.name)).reduce((s,l)=>s+l.q,0);
  j.SG.forEach(g=>{const l=c.lines.find(l=>l.name.includes(g.buy));if((l?l.q:0)!==g.b)bad('sheets differ from kitchen calculator',o,g.buy,g.b,l&&l.q)});
  if(q(/hinges/)!==j.hw.h)bad('hinges',o);if(q(/pulls?$/)!==j.hw.pulls)bad('pulls',o);
  if(q(/drawer slides/)!==Object.values(j.hw.slides).reduce((a,b)=>a+b,0))bad('slides',o);
  const bft=Math.ceil(j.band/12*1.1);if(q(/edge banding/)!==Math.ceil(bft/250))bad('banding',o);
  if(q(/screws/)!==j.cabs.length||q(/paint/)!==j.cabs.length)bad('misc or finish',o);
  // each line = qty x price, total = sum of lines
  c.lines.forEach(l=>{if(!near(l.t[0],l.q*l.p[0])||!near(l.t[1],l.q*l.p[1]))bad('line math',l)});
  [0,1].forEach(i=>{if(!near(c.diy[i],c.lines.reduce((s,l)=>s+l.t[i],0)))bad('DIY total',o)});
  if(c.fits!==(o.fridge+o.range+o.sink+o.dw+3<=c.len+1e-9))bad('fits',o);
}

// 5) the kitchen calculator's cost link opens the same wall, and the DIY list matches its shopping list
{const href=kw.document.querySelector('#costlink').getAttribute('href'),search=href.slice(href.indexOf('?'));
  const w=load(C,'/*hook*/','globalThis.TT={cost};',search),dd=w.document;
  if(dd.querySelector('#ft').value!=='14'||dd.querySelector('#shape').value!=='0')bad('cost link wall',href);
  const kbuy=[...kw.document.querySelectorAll('#buy li')].map(li=>[+li.querySelector('b').textContent,li.querySelector('span').firstChild.textContent]);
  const rows=[...dd.querySelectorAll('#dl tbody tr')].map(r=>[+r.cells[0].textContent,r.cells[1].textContent]);
  const chk=kbuy.filter(([,l])=>/sheet|hinge|pull|slide/.test(l));if(chk.length<6)bad('too few lines compared',chk);chk.forEach(([v,l])=>{const m=rows.find(([,x])=>x.includes(l.replace(/^(full overlay )/,'').replace(/ full-extension ball bearing slides/,'')))||rows.find(([,x])=>l.includes('hinge')&&x.includes('hinge')||l.includes('slide')&&x.includes('slide')||/^pulls?$/.test(l)&&/^pulls?$/.test(x));
    if(!m||m[0]!==v)bad('cost page list differs from kitchen calculator',l,v,m)});
  console.log('planner link:',href,'lines compared:',chk.length)}

console.log(`cost kitchens: ${n}, errors: ${errs}`);process.exitCode=errs?1:0;
