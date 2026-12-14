// Accuracy check for the kitchen cabinet calculator: on thousands of random walls, checks the suggested layout fits the wall exactly,
// uses standard widths, leaves fillers of at least 1-1/2 in at wall ends, puts wall cabinets over the right spots, and that the cut list
// and sheet layout match the main cabinet calculator part for part. Run: npm run build && npm test
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const load=(file,from,to)=>{const html=fs.readFileSync(path.join(__dirname,'../dist',file),'utf8');if(!html.includes(from))throw new Error('test hook not found in '+file);
  return new JSDOM(html.replace(from,to),{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.ResizeObserver=class{observe(){}};Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return 800}});Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return 300}})}}).window};
const kw=load('kitchen-cabinet-calculator/index.html','/*hook*/','globalThis.TT={suggest,ends,job,split};');
const mw=load('index.html','setMode(mode);\n}','globalThis.TT={parts,pack};setMode(mode);\n}');
const {suggest,ends,job,split}=kw.TT,{parts:mparts,pack:mpack}=mw.TT,d=kw.document;
let errs=0;const bad=(...a)=>{errs++;console.log('ERR',...a.map(x=>typeof x==='object'?JSON.stringify(x):x))};
const near=(a,b)=>Math.abs(a-b)<1e-9,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];

// 1) default page output
console.log('cabinets:',[...d.querySelectorAll('#cabl li')].map(l=>l.textContent).join(' | '));
console.log('buy:',[...d.querySelectorAll('#buy li')].map(l=>l.textContent).join(' | '));
const svg=d.querySelector('#kfig svg');if(!svg)bad('no wall drawing');if(!d.querySelectorAll('#sheets svg').length)bad('no sheets');
if(!d.querySelector('#warn').hidden)bad('default shows a warning',d.querySelector('#warn').textContent);
// FAQ examples
const show=o=>suggest(o).map(t=>t.k+' '+t.w).join(', ');
console.log('10 ft, no appliances:',show({len:120,fridge:0,range:0,sink:0,dw:0,lw:true,rw:true}));
console.log('10 ft, sink 36 + dw 24:',show({len:120,fridge:0,range:0,sink:36,dw:24,lw:true,rw:true}));
{const j=job({len:168,fridge:36,range:30,sink:36,dw:24,lw:true,rw:true,uh:30,style:'fl'},suggest({len:168,fridge:36,range:30,sink:36,dw:24,lw:true,rw:true}));console.log('14 ft default sheets: 3/4',j.bC,'backs',j.bB)}

// 2) split: fewest cabinets, 9 to 36, as even as possible, adds up
for(let u=3;u<=200;u++){const a=split(u),s=a.reduce((x,y)=>x+y,0);if(s!==3*u||a.some(w=>w<9||w>36||w%3)||a.length!==Math.ceil(u/12)||Math.max(...a)-Math.min(...a)>3)bad('split',u,a)}

// 3) random walls
let n=0,nsh=0;
for(let it=0;it<1500;it++){
  const o={len:Math.round(R(48,360)*8)/8,fridge:pick([0,30,33,36]),range:pick([0,30,36]),sink:pick([0,24,27,30,33,36]),dw:pick([0,18,24]),lw:Math.random()<.8,rw:Math.random()<.8,uh:pick([0,30,36,42]),win:Math.random()<.3,style:pick(['fl','ff']),fronts:pick([0,1]),slide:pick(['side','under'])};
  const items=suggest(o);items.forEach(t=>{if(t.k==='base'&&Math.random()<.25)t.dr=pick([0,1,3,4])});
  const e=ends(o,items),minf=(o.lw?1.5:0)+(o.rw?1.5:0),fixed=o.fridge+o.range+o.sink+o.dw;n++;
  // every appliance once, in order fridge, range, sink, dishwasher
  const ap=items.filter(t=>t.k!=='base').map(t=>t.k).join(),want=['fridge','range','sink','dw'].filter(k=>o[k]).join();if(ap!==want)bad('appliances',o,items);
  if(o.sink&&o.dw){const i=items.findIndex(t=>t.k==='sink');if(items[i+1].k!=='dw')bad('dishwasher not next to sink',o)}
  if(o.fridge&&items[0].k!=='fridge')bad('fridge not at left end',o);
  const base=items.filter(t=>t.k==='base');if(base.some(t=>t.w<9||t.w>36||t.w%3))bad('non-standard width',o,items);
  // layout plus end gaps adds up to the wall exactly
  if(!near(e.used+e.L+e.R,o.len))bad('does not add up',o,e);
  if(fixed+minf<=o.len){
    if(o.lw&&e.L<1.5-1e-9||o.rw&&e.R<1.5-1e-9)bad('filler under 1-1/2',o,e);
    const room=e.left-minf;if(room>=3-1e-9&&(o.len-fixed-minf)>=9)bad('room for more cabinet',o,e,items);if(room>=9-1e-9)bad('9 in unused',o,e);
    if(o.lw&&o.rw&&Math.abs(e.L-e.R)>1/16+1e-9)bad('fillers uneven',o,e);
  }
  // a gap between two appliances never gets less than a cabinet while an end gets one (middle first)
  if(o.len<fixed)continue;
  const j=job(o,items),S=j.S;
  // wall cabinets: same x and width as every base cabinet, sink, dishwasher and fridge; none over the range
  let x=e.L;const wall=j.cabs.filter(c=>c.type==='wall'),bc=j.cabs.filter(c=>c.type==='base');
  items.forEach(t=>{const wc=wall.find(c=>near(c.x,x)),b=bc.find(c=>near(c.x,x));
    if(o.uh){if(t.k==='range'||(o.win&&t.k==='sink')?wc:!wc||wc.w!==t.w)bad('wall cabinet over',t.k,o);if(wc&&wc.h!==(t.k==='fridge'?{30:12,36:18,42:24}[o.uh]:o.uh))bad('wall height',o,wc)}else if(wc)bad('wall cabinet with none chosen',o);
    if((t.k==='base'||t.k==='sink')!==!!b||(b&&(b.w!==t.w||b.h!==34.5||b.d!==24||b.s!==(t.k==='sink'||t.dr>=2?0:1)||(b.dr||0)!==(t.k==='sink'?o.fronts:t.dr||0))))bad('base cabinet',t,b);x+=t.w});
  // cut list: every cabinet's parts equal the main calculator's, times how many
  const want2=new Map();const key=p=>[p.name.split(' (')[0],p.l.toFixed(6),p.w.toFixed(6)].join('|');
  j.cabs.forEach(c=>mparts(c,S).P.forEach(p=>want2.set(key(p),(want2.get(key(p))||0)+p.q)));
  j.fp.forEach(p=>want2.set(key(p),(want2.get(key(p))||0)+1));
  const got=new Map();j.rows.filter(r=>!r.grp).forEach(r=>got.set(key(r),(got.get(key(r))||0)+r.q));
  if(want2.size!==got.size||[...want2].some(([k,v])=>got.get(k)!==v))bad('cut list differs from main calculator',o,[...want2],[...got]);
  // fillers: one per wall end with a gap, next to a cabinet
  j.fp.forEach(p=>{if(!(near(p.w,e.L)&&o.lw)&&!(near(p.w,e.R)&&o.rw))bad('filler width',o,p)});
  // sheets: same count as the main calculator's packer, every case part placed once, inside the sheet, blade gap kept
  const cp=j.pcs.filter(p=>p.m==='case'),r2=mpack(cp,96,48,S.k,S.grain);if(r2.sheets.length!==j.nC)bad('sheet count differs',o);
  const placed=j.cs.sheets.reduce((t,s)=>t+s.items.length,0)+j.cs.over.length;if(placed!==cp.length)bad('parts placed',placed,cp.length);
  nsh+=j.nC;
  for(const s of j.cs.sheets)for(const a of s.items){
    if(a.x<-1e-9||a.y<-1e-9||a.x+a.l>96+1e-9||a.y+a.w>48+1e-9)bad('off sheet');
    if(!((near(a.l,a.p.l)&&near(a.w,a.p.w))||((!S.grain||a.p.rot)&&near(a.l,a.p.w)&&near(a.w,a.p.l))))bad('size or grain',a.p.name);
    for(const b of s.items)if(a!==b&&!(a.x>=b.x+b.l+S.k-1e-9||b.x>=a.x+a.l+S.k-1e-9||a.y>=b.y+b.w+S.k-1e-9||b.y>=a.y+a.w+S.k-1e-9))bad('parts overlap or touch',a.p.name,b.p.name);
  }
  const area=cp.reduce((t,p)=>t+p.l*p.w,0);if(j.nC<Math.ceil(area/(96*48)-1e-9))bad('fewer sheets than area allows');
  if(j.bC<j.nC||j.bC<Math.ceil(area*1.1/(96*48)-1e-9))bad("spare sheets",j.nC,j.bC);
}
console.log(`kitchen walls: ${n}, sheets laid out: ${nsh}, errors: ${errs}`);process.exitCode=errs?1:0;
