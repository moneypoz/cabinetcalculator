// Kitchen wall layout used by the kitchen planner and the cost calculator: suggested cabinets for a wall, fillers, and the whole job
// (cut list, sheets, hardware). Needs cabinet-core.js first. Inlined into each page at build time.
const DEFS={t:0.71875,bt:0.21875,mdf:false,SL:96,SW:48,k:0.125,toe:4,extra:10,doors:true,grain:true,style:'fl'};
const BW=[9,12,15,18,21,24,27,30,33,36],MINF=1.5,BASEH=34.5,UPY=54;
// default front for a suggested base cabinet: a drawer over the doors, except 9 in cabinets (too narrow for a useful drawer)
const defDr=(o,w)=>o.fronts&&w>=12?1:0;
// over-fridge cabinet height: leaves 72 in under it, so fridges up to about 71 in tall fit with air space above
const OVERF={30:12,36:18,42:24},WSH={30:2,36:2,42:3};

// split u steps of 3 in into the fewest cabinets of 9 to 36 in, as even as possible
function split(u){const n=Math.ceil(u/12),a=[];for(let i=0;i<n;i++)a.push(3*(Math.floor(u/n)+(i<u%n?1:0)));return a}
// suggested layout: fridge, gap, range, gap, sink + dishwasher, gap; gaps filled with base cabinets
function suggest(o){
  const T=[];if(o.fridge)T.push({k:'fridge',w:o.fridge});T.push({slot:1});if(o.range)T.push({k:'range',w:o.range});T.push({slot:1});
  if(o.sink)T.push({k:'sink',w:o.sink});if(o.dw)T.push({k:'dw',w:o.dw});T.push({slot:1});
  const tok=T.filter((t,i)=>!(t.slot&&i>0&&T[i-1].slot));
  const fixed=tok.reduce((s,t)=>s+(t.w||0),0),minf=(o.lw?MINF:0)+(o.rw?MINF:0);
  const units=Math.max(0,Math.floor((o.len-fixed-minf)/3+1e-9)),last=tok.length-1;
  // gaps between two appliances first (the one nearer the sink wins a tie), then the right end, then the left end
  const slots=tok.map((t,i)=>t.slot?{i,p:i===last?1:i===0?2:0}:null).filter(Boolean).sort((a,b)=>a.p-b.p||b.i-a.i);
  let k=slots.length;while(k>0&&units/k<3)k--;
  const use=slots.slice(0,k);use.forEach((s,j)=>{s.u=Math.floor(units/k)+(j<units%k?1:0)});
  const out=[];tok.forEach((t,i)=>{if(!t.slot)out.push({k:t.k,w:t.w});else{const s=use.find(s=>s.i===i);if(s)split(s.u).forEach(w=>out.push({k:'base',w,dr:defDr(o,w)}))}});
  return out;
}
// leftover space at the ends: split between wall ends, else open at the right
function ends(o,items){
  const used=items.reduce((s,t)=>s+t.w,0),left=o.len-used;let L=0,R=0;
  if(o.lw&&o.rw){L=Math.round(left/2*16)/16;R=left-L}else if(o.lw)L=left;else R=left;
  return{used,left,L,R};
}
// cabinets for the wall, left to right, with their x position
function cabinets(o,items,e){
  const out=[];let x=e.L;
  items.forEach(t=>{
    // sink base: a false front over the doors when the other base cabinets have drawers (no drawer: the sink is there)
    if(t.k==='sink')out.push({x,type:'base',w:t.w,h:BASEH,d:24,s:0,dr:o.fronts?1:0,fake:!!o.fronts,role:'Sink base'});
    if(t.k==='base'){const dr=t.dr||0;out.push({x,type:'base',w:t.w,h:BASEH,d:24,s:dr>=2?0:1,dr,role:dr>=2?'Drawer base':'Base'})}
    if(o.uh&&t.k!=='range'&&!(o.win&&t.k==='sink'))out.push(t.k==='fridge'?{x,type:'wall',w:t.w,h:OVERF[o.uh],d:12,s:0,role:'Over fridge'}:{x,type:'wall',w:t.w,h:o.uh,d:12,s:WSH[o.uh],role:'Wall'});
    x+=t.w});
  return out;
}
// filler strips at wall ends next to cabinets (none beside an appliance's base)
function fillerParts(o,items,e,S){
  const P=[];if(!items.length)return P;
  [[o.lw,e.L,items[0]],[o.rw,e.R,items[items.length-1]]].forEach(([wall,w,t])=>{
    if(!wall||w<1/16-1e-9)return;
    if(t.k==='base'||t.k==='sink')P.push({name:'Base filler',l:BASEH-S.toe,w,m:'case',q:1,band:0,rot:false});
    if(o.uh&&t.k!=='range'&&!(o.win&&t.k==='sink'))P.push({name:'Wall filler',l:t.k==='fridge'?OVERF[o.uh]:o.uh,w,m:'case',q:1,band:0,rot:false});
  });
  return P;
}
// group identical cabinets so each size gets one number
function groups(cabs){const g=[];cabs.forEach(c=>{let m=g.find(x=>x.role===c.role&&x.w===c.w&&x.h===c.h&&(x.dr||0)===(c.dr||0));if(!m){m={...c,n:0,no:0};g.push(m)}m.n++;c.g=m});
  const ord={Base:0,'Drawer base':1,'Sink base':2,Wall:3,'Over fridge':4};g.sort((a,b)=>ord[a.role]-ord[b.role]||b.w-a.w);g.forEach((m,i)=>m.no=i+1);return g}

function job(o,items){
  const S={...DEFS,style:o.style,slide:o.slide||'side'},e=ends(o,items),cabs=cabinets(o,items,e),G=groups(cabs),fp=fillerParts(o,items,e,S);
  const lab=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
  const rows=[],pcs=[],ff=[],warn=[];let id=0,band=0;const hw={h:0,pins:0,pulls:0,slides:{},brackets:0};
  const dt=S.slide==='under'?'5/8':'1/2';
  const addP=(p,q)=>{const L=lab(id++),tq=p.q*q;rows.push({id:L,name:p.name+((x=>x?' ('+x+')':'')([(p.m==='back'?fru(S.bt):p.m==='ff'?'1×2':p.m==='dbox'?fru(dt):p.m==='dbot'?fru(0.25):''),typeof ccInchCopy==='function'?ccInchCopy(p.note):p.note].filter(Boolean).join('; '))),q:tq,l:p.l,w:p.w});
    band+=p.band*tq;for(let j=0;j<tq;j++){if(p.m==='ff')ff.push(p.l);else pcs.push({...p,id:L})}};
  G.forEach(c=>{const r=parts(c,S);
    // sink bases: plumbing comes through the back
    if(c.role==='Sink base')r.P.forEach(p=>{if(p.name==='Back')p.note='cut holes for the pipes after you mark them'});
    r.D.warn.forEach(t=>warn.push(`Cabinet ${c.no}: ${t}`));
    rows.push({grp:`${c.no}. ${c.role}${c.dr===1&&!c.fake?', drawer over door':c.dr>=2?`, ${c.dr} drawers`:''}, ${fr(c.w)} wide × ${fr(c.h)} high × ${fr(c.d)} deep${c.n>1?' (make '+c.n+')':''}`});
    r.P.forEach(p=>addP(p,c.n));addHw(hw,r.hw,c.n)});
  if(fp.length){rows.push({grp:'Fillers'});const m=new Map();fp.forEach(p=>{const k=p.name+p.l+'|'+p.w;if(m.has(k))m.get(k).q++;else m.set(k,{...p})});[...m.values()].forEach(p=>addP(p,1))}
  const SG=sheetGroups(pcs,S),cs=SG[0].r,bs=SG[1].r,nC=SG[0].n,nB=SG[1].n,bC=SG[0].b,bB=SG[1].b,nF=pack1d(ff.slice(),96,S.k);
  const sv=(n,used,unit)=>n?Math.max(n,Math.ceil(used*(1+S.extra/100)/unit-1e-9)):0;
  const bF=sv(nF,ff.reduce((t,x)=>t+x+S.k,0),96);
  return{S,e,cabs,G,fp,rows,pcs,SG,cs,bs,nC,nB,nF,bC,bB,bF,hw,band,warn};
}
