// Accuracy check for the cabinet door calculator: checks door sizes on thousands of random openings against the gap and overlay
// geometry, checks fraction input, and checks frameless and face frame doors match the main cabinet calculator. Run: npm run build && npm test
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const load=(file,from,to)=>{const html=fs.readFileSync(path.join(__dirname,'../dist',file),'utf8');if(!html.includes(from))throw new Error('test hook not found in '+file);
  return new JSDOM(html.replace(from,to),{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.ResizeObserver=class{observe(){}};Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return 800}});Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return 300}})}}).window};
const dw=load('cabinet-door-calculator/index.html','/*hook*/','globalThis.TT={doors,parseIn,fr32};');
const mw=load('index.html','setMode(mode);\n}','globalThis.TT={parts};setMode(mode);\n}');
const {doors,parseIn,fr32}=dw.TT,{parts}=mw.TT,d=dw.document;
let errs=0;const bad=(...a)=>{errs++;console.log('ERR',...a)};
const near=(a,b)=>Math.abs(a-b)<1e-9,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
// 1) default page output (30 in frameless base, 30-1/2 box height without toe kick)
const big=d.querySelector('#big').textContent.replace(/\s+/g,' ').trim();console.log('default:',big,'|',d.querySelector('#buy').textContent);
if(big!=='14-7/8 × 30-3/8 in')bad('default door',big);if(!d.querySelector('#fig svg'))bad('no drawing');
// 2) fraction input
for(const [s,v] of [['30',30],['30.5',30.5],['30 1/2',30.5],['30-1/2',30.5],['1/2',0.5],['14 3/8"',14.375],['14 3/8 in',14.375],['.75',0.75],['30 15/16',30.9375]])if(!near(parseIn(s),v))bad('parse',s,parseIn(s));
for(const s of ['','abc','3/0','30 1/','1/2/3','-5'])if(!isNaN(parseIn(s)))bad('parse should fail',s,parseIn(s));
// 3) random openings: door widths plus gaps must add up to the opening
let n=0;
for(let it=0;it<5000;it++){
  const ty=pick(['fo','po','in']),o={ty,w:Math.round(R(6,48)*16)/16,h:Math.round(R(6,96)*16)/16,n:pick(['auto','auto',1,2]),r:pick([1/32,1/16,3/32,1/8]),ov:pick([1/4,3/8,1/2,5/8,3/4,1,1.25]),g:pick([1/16,3/32,1/8])};
  const r=doors(o),k=r.n;n++;
  if(o.n!=='auto'&&k!==o.n)bad('count',o,r);
  if(o.n==='auto'){const one=ty==='fo'?o.w-2*o.r:ty==='po'?o.w+2*o.ov:o.w-2*o.g,want=(ty==='fo'?o.w>24:one>24)?2:1;if(k!==want)bad('auto count',o,r)}
  if(ty==='fo'){if(!near(o.r+k*r.dw+(k-1)*2*o.r+o.r,o.w)||!near(r.dh+2*o.r,o.h))bad('full overlay',o,r)}
  if(ty==='po'){if(!near(k*r.dw+(k-1)/8,o.w+2*o.ov)||!near(r.dh,o.h+2*o.ov))bad('partial overlay',o,r)}
  if(ty==='in'){if(!near(o.g+k*r.dw+(k-1)*o.g+o.g,o.w)||!near(r.dh+2*o.g,o.h))bad('inset',o,r)}
  // shown fraction is within 1/64 of the real size
  const f=fr32(r.dw),v=parseIn(f.replace(' ','-'));if(!(Math.abs(v-r.dw)<=1/64+1e-9))bad('fraction',r.dw,f);
}
// 4) same doors as the main cabinet calculator
const S={t:0.71875,bt:0.21875,mdf:false,SL:96,SW:48,k:0.125,toe:4,extra:10,doors:true,grain:true};
for(let it=0;it<2000;it++){
  const type=pick(['base','wall']),style=pick(['fl','ff']),toe=pick([0,3.5,4]),c={type,w:Math.round(R(9,42)*8)/8,h:type==='base'?pick([30,34.5,36]):pick([30,36,42]),d:type==='wall'?12:24,s:1};
  const {P,hw}=parts(c,{...S,style,toe}),m=P.find(p=>p.name==='Door'),q=m.q,Hb=c.h-(type==='wall'?0:toe);
  const r=style==='fl'?doors({ty:'fo',w:c.w,h:Hb,n:'auto',r:1/16}):doors({ty:'po',w:c.w-3,h:Hb-3,n:q,ov:1/2});
  if(r.n!==q||!near(r.dw,m.w)||!near(r.dh,m.l)||r.n*r.hinges!==hw.h)bad('differs from main calculator',c,style,toe,m,r,hw);n++;
}
console.log(`door checks: ${n}, errors: ${errs}`);process.exitCode=errs?1:0;
