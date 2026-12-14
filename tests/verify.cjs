// Accuracy check: loads the built calculator and tests part sizes and sheet layouts on thousands of random cabinets. Run: npm run build && npm test
const {JSDOM}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../dist/index.html'),'utf8').replace('setMode(mode);\n}','globalThis.TT={parts,pack,fr,calc,drawCab};setMode(mode);\n}');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.ResizeObserver=class{observe(){}};Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return 800}});Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return 300}})}});
const w=dom.window,d=w.document,{parts,pack,fr}=w.TT;
// 1) default page output
console.log([...d.querySelectorAll('#cl tbody tr')].map(r=>r.textContent.replace(/\s+/g,' ').trim()).join('\n'));
console.log('BUY:',[...d.querySelectorAll('#buy li')].map(l=>l.textContent).join(' | '));
const svg=d.querySelector('#fig svg');console.log('fig ok:',!!svg,'paths:',svg&&svg.querySelectorAll('path').length, 'tags:',[...svg.querySelectorAll('g text')].map(t=>t.textContent).join(''));
// 2) independent checks on random cabinets
const S0={t:0.71875,bt:0.21875,mdf:false,SL:96,SW:48,k:0.125,toe:4,extra:10,doors:true,grain:true,style:'fl'};
let errs=0,nc=0,ns=0;const R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const near=(a,b)=>Math.abs(a-b)<1e-9;
for(let it=0;it<3000;it++){
  const type=pick(['base','wall','tall']),S={...S0,style:pick(['fl','ff']),toe:pick([0,3.5,4,4.5]),t:pick([0.71875,0.6875,0.75,0.46875]),k:pick([0.125,0.0625]),grain:Math.random()<.7};
  const c={type,w:Math.round(R(9,42)*8)/8,h:type==='base'?pick([34.5,30,36]):type==='wall'?pick([30,36,42]):pick([84,90,96]),d:type==='wall'?12:24,s:Math.floor(R(0,4))};
  const {P}=parts(c,S),g=n=>P.find(p=>p.name===n),T=S.t,toe=type==='wall'?0:S.toe,iw=c.w-2*T,dp=(S.style==='ff'?c.d-.75:c.d)-S.bt;
  const ex=(n,l,w,q)=>{const p=g(n);if(!p||!near(p.l,l)||!near(p.w,w)||(q&&p.q!==q)){errs++;console.log('ERR',n,c,S.style,S.toe,p)}};
  ex('Side',c.h,dp,2);ex('Bottom',iw,dp,1);ex('Back',c.h-toe,c.w,1);
  if(toe){ex('Toe kick',iw,toe,1);const N=S.style==='ff'?2.25:3;if(!g('Side').note.includes(fr(N))){errs++;console.log('notch note',g('Side').note)}}else if(g('Toe kick')||/notch/.test(g('Side').note||'')){errs++;console.log('toe0 has kick')}
  // inside height check: box opening = h - toe - 2T must equal back - 2T
  if(S.style==='fl'&&g('Door')){const up=g('Upper door'),rows=type==='tall'?2:1,sum=up?g('Door').l+up.l+1/8:g('Door').l*rows+(rows-1)/8;if(!near(sum,c.h-toe-1/8)){errs++;console.log('door h',c,g('Door'))}
    // tall: lower doors match a 34-1/2 in base cabinet's doors
    if(type==='tall'&&up&&!near(g('Door').l,34.5-toe-1/8)){errs++;console.log('tall lower door',c,g('Door'))}}
  // face frame tall: lower door matches a face frame base door, upper door spans from 34-1/2 to the top rail
  if(S.style==='ff'&&type==='tall'&&g('Upper door')&&(!near(g('Door').l,34.5-toe-2)||!near(g('Upper door').l,c.h-35))){errs++;console.log('ff tall doors',c,g('Door'),g('Upper door'))}
  // wall and tall cabinets get hanging rails, base cabinets none
  {const hr=g('Hanging rail'),want=type==='base'?0:type==='wall'&&c.h>=20?2:1;if((hr?hr.q:0)!==want||(hr&&(!near(hr.l,iw)||hr.w!==4))){errs++;console.log('hanging rail',c,hr)}}
  // pack and verify geometry
  const pcs=[];P.forEach(p=>{for(let j=0;j<p.q;j++)if(p.m==='case')pcs.push({...p,id:p.name})});
  const r=pack(pcs,S.SL,S.SW,S.k,S.grain);nc++;ns+=r.sheets.length;
  const placed=r.sheets.reduce((t,s)=>t+s.items.length,0)+r.over.length;if(placed!==pcs.length){errs++;console.log('count',placed,pcs.length)}
  for(const s of r.sheets){for(const a of s.items){
    if(a.x<-1e-9||a.y<-1e-9||a.x+a.l>S.SL+1e-9||a.y+a.w>S.SW+1e-9){errs++;console.log('oob')}
    const okDim=(near(a.l,a.p.l)&&near(a.w,a.p.w))||((!S.grain||a.p.rot)&&near(a.l,a.p.w)&&near(a.w,a.p.l));if(!okDim){errs++;console.log('dim/grain',a.p.name)}
    for(const b of s.items)if(a!==b&&a.x<b.x+b.l+S.k-1e-9&&b.x<a.x+a.l+S.k-1e-9&&a.y<b.y+b.w+S.k-1e-9&&b.y<a.y+a.w+S.k-1e-9){
      // overlapping including kerf in both axes = conflict only if they overlap in both with kerf gap
      if(a.x<b.x+b.l-1e-9&&b.x<a.x+a.l-1e-9&&a.y<b.y+b.w-1e-9&&b.y<a.y+a.w-1e-9){errs++;console.log('overlap')}
      else if(!(a.x>=b.x+b.l+S.k-1e-9||b.x>=a.x+a.l+S.k-1e-9||a.y>=b.y+b.w+S.k-1e-9||b.y>=a.y+a.w+S.k-1e-9)){errs++;console.log('kerf gap missing',JSON.stringify([c,S.style,S.k,S.grain,{x:a.x,y:a.y,l:a.l,w:a.w},{x:b.x,y:b.y,l:b.l,w:b.w}]))}}
  }}
  // area lower bound
  const area=pcs.reduce((t,p)=>t+p.l*p.w,0);if(r.sheets.length<Math.ceil(area/(S.SL*S.SW)-1e-9)){errs++;console.log('sheets below area bound')}
}
console.log(`random cabinets: ${nc}, sheets: ${ns}, errors: ${errs}`);process.exitCode=errs?1:0;
