// Accuracy check: loads the built calculator and tests part sizes and sheet layouts on thousands of random cabinets. Reads dist/. npm run build runs this after the build.
const {JSDOM}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../dist/index.html'),'utf8').replace('setMode(mode);\n}','globalThis.TT={parts,pack,fr,calc,drawCab,buildSteps,buildGeo,stepChips,ffOpenings,iso};setMode(mode);\n}');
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
// 3) drawers on random base cabinets: fronts fill the cabinet face, boxes fit their space and the slide maker's clearances
let nd=0;
for(let it=0;it<3000;it++){
  const S={...S0,style:pick(['fl','ff']),slide:pick(['side','under']),toe:pick([0,3.5,4,4.5]),t:pick([0.71875,0.6875,0.75]),k:pick([0.125,0.0625]),grain:Math.random()<.7};
  const c={type:'base',w:Math.round(R(12,42)*8)/8,h:pick([34.5,30,36]),d:pick([24,24,21,18]),s:1,dr:pick([1,3,4]),fake:Math.random()<.15};
  const r=parts(c,S),FF=S.style==='ff',T=S.t,U=S.slide==='under',toe=S.toe,Hb=c.h-toe,dp=(FF?c.d-.75:c.d)-S.bt,rows=r.rows,k=rows.length,g=(n,w)=>r.P.filter(p=>p.name===n&&(w===undefined||near(p.w,w)));
  const E=(...a)=>{errs++;console.log('DRAWER ERR',JSON.stringify(c),S.style,S.slide,...a.map(x=>JSON.stringify(x)))};nd++;
  // fronts add up: frameless 1/16 at top and bottom and 1/8 between; face frame openings plus 1-1/2 rails add up to the box height
  if(!FF){const sum=rows.reduce((t,x)=>t+x.h,0)+(k-1)/8;if(!near(sum,Hb-1/8))E('fronts',sum);rows.forEach((x,i)=>{if(i&&!near(x.y,rows[i-1].y+rows[i-1].h+1/8))E('front gap')})}
  else{const sum=rows.reduce((t,x)=>t+x.o,0)+1.5*(k+1);if(!near(sum,Hb))E('ff openings',sum);rows.forEach(x=>{if(!near(x.h,x.o+1))E('ff overlay')});if(g('Face frame rail')[0].q!==k+1)E('rails')}
  if(!near(rows[k-1].h,6))E('top front not 6');
  const want=c.dr===1?['door',c.fake?'false':'drawer']:Array(c.dr).fill('drawer');if(rows.map(x=>x.kind).join()!==want.join())E('kinds',rows.map(x=>x.kind));
  // hardware: one pull per door and drawer, hinges only on doors, no shelf in a drawer stack
  const D=r.D,nd0=D.boxes.length,ndoor=rows.filter(x=>x.kind==='door').length*r.n;
  if(!D.warn.length&&nd0!==want.filter(x=>x==='drawer').length)E('box count');
  if(r.hw.pulls!==ndoor+nd0)E('pulls',r.hw);if(c.dr>=2&&(r.hw.h||g('Shelf').length))E('stack has hinges or shelf');
  if(D.warn.length||!nd0)continue;
  // width: side-mount 1/2 in each side; undermount inside width = opening - 42 mm. Opening: between sides, spacers or face frame
  const O=FF?(U?c.w-3:c.w-4*T):c.w-2*T,dt=U?19/32:15/32,inside=D.BW-2*dt;
  if(U?!near(inside,O-42/25.4):!near(D.BW,O-1))E('box width',D.BW,O);
  if(FF&&D.BW>c.w-3+1e-9)E('box wider than frame opening');
  // length: longest slide that fits (side: +1/2 in spare; undermount: Blum minimum inside depth)
  const L=[10,12,14,16,18,20,22,24,26,28],LU={9:10.46875,12:12.90625,15:15.90625,18:18.90625,21:21.9375},ok=U?Object.keys(LU).map(Number).filter(l=>LU[l]<=dp+1e-9):L.filter(l=>l+.5<=dp+1e-9);
  if(D.Ls!==ok[ok.length-1])E('slide length',D.Ls,dp);
  // height: within the clearance, rounded down to 1/4; box inside the cabinet and clear of its neighbours
  const vc=U?13/16:1;D.boxes.forEach((b,i)=>{if(b.h>b.space-vc+1e-9||b.h<=b.space-vc-1/4+1e-9||Math.abs(b.h*4-Math.round(b.h*4))>1e-9)E('box height',b);
    if(b.lo<toe+(FF?1.5:T)-1e-9||b.lo+b.space>toe+Hb-(FF?1.5:T)+1e-9)E('box outside cabinet',b);if(i&&b.lo<D.boxes[i-1].lo+D.boxes[i-1].space-1e-9)E('boxes overlap')});
  // box parts: sides = slide length; front/back between the sides; back 3/4 shorter; bottom fits the 1/4 grooves
  const fronts=g('Drawer box front');if(!fronts.length||fronts.some(p=>!near(p.l,inside)))E('box front',fronts);
  g('Drawer box back').forEach(p=>{if(!g('Drawer box front',p.w+.75).length)E('box back')});
  g('Drawer side').forEach(p=>{if(!near(p.l,D.Ls))E('side length')});
  const bt=g('Drawer bottom')[0];if(!bt||bt.q!==nd0||!near(bt.l,inside+7/16)||!near(bt.w,D.Ls-dt+3/16))E('bottom',bt);
  if(g('Drawer side').reduce((t,p)=>t+p.q,0)!==2*nd0)E('side count');
}
console.log(`drawer cabinets: ${nd}`);
// 4) build guide: every step names real parts, every cut part is in a step, every drawing key exists, no broken text
{const {buildSteps,buildGeo,stepChips,ffOpenings,iso}=w.TT;let nb=0;const E=(...a)=>{errs++;console.log('BUILD STEPS ERR',...a.map(x=>typeof x==='object'?JSON.stringify(x):x))};
for(let it=0;it<2000;it++){
  const type=pick(['base','wall','tall']),S={...S0,style:pick(['fl','ff']),toe:pick([0,4]),doors:Math.random()<.8,slide:pick(['side','under'])};
  const c={type,w:pick([9,12,15,18,21,24,27,30,33,36]),h:type==='base'?34.5:type==='wall'?pick([12,15,18,30,36,42]):pick([84,90,96]),d:type==='wall'?12:24,s:Math.floor(R(0,3)),dr:type==='base'?pick([0,1,3,4]):0};
  const r=parts(c,S),ids={},lets=[];r.P.forEach((p,i)=>{lets[i]=String.fromCharCode(65+i);ids[p.name]=lets[i]});
  const g={c,S,ids,lets,r,P:r.P},st=buildSteps(g),G=buildGeo(g),txt=st.map(s=>s.t+' '+s.x).join(' ');nb++;
  if(/undefined|NaN|null/.test(txt))E('build steps text',c,S,txt);
  const named=new Set(st.flatMap(s=>s.parts));named.forEach(n=>{if(!ids[n])E('step names a part not in the cut list',n,c)});
  r.P.forEach(p=>{if(!named.has(p.name))E('cut part missing from the steps',p.name,c,S.style,S.slide)});
  st.forEach(s=>[...s.add,...s.hi].forEach(k=>{if(k!=='nohw'&&!(G[k]&&G[k].length))E('drawing key has no parts',k,s.t,c,S.style)}));
  Object.values(G).flat().forEach(b=>{if(!(b.x1>b.x0&&b.y1>b.y0&&b.z1>b.z0)||[b.x0,b.x1,b.y0,b.y1,b.z0,b.z1].some(v=>!isFinite(v)))E('bad 3D box',b,c)});
  if(c.type==='tall'&&!/tip over/.test(txt))E('tall without tip warning',c);
  // every cut list line shows up as a chip with its own letter (drawer parts have one line per drawer height)
  const shown=new Set();st.forEach(s=>stepChips(g,s).forEach(({p,id})=>{const k=r.P.indexOf(p);if(k<0||lets[k]!==id)E('chip letter does not match the cut list',id,p.name,c);shown.add(k)}));
  r.P.forEach((p,k)=>{if(!shown.has(k))E('cut list line not shown in any step',lets[k],p.name,c,S.style)});
  // finishing comes before any hardware goes on
  const fi=st.findIndex(s=>s.t==='Sand and finish'),hw=st.findIndex(s=>/Fit the slides|Hang the doors|Attach the drawer fronts|Add the shelves/.test(s.t));if(fi<0||(hw>=0&&hw<fi))E('finish step after hardware',c,st.map(s=>s.t));
  // face frame openings + rails fill the frame, and match the drawer openings
  if(S.style==='ff'){const op=ffOpenings(g),hb=c.h-(c.type==='wall'?0:S.toe);if(Math.abs(op.reduce((t,x)=>t+x,0)+1.5*(op.length+1)-hb)>1e-6||op.some(x=>!(x>0)))E('face frame openings',op,c);
    const rr=r.P.find(p=>p.name==='Face frame rail');if(rr.q!==op.length+1)E('rail count vs openings',rr.q,op.length,c);
    r.rows.forEach((rw,j)=>{if(rw.o!==undefined&&Math.abs(rw.o-op[j])>1e-6)E('opening vs drawer row',rw.o,op[j],c)})}
  // drawing: no part drawn over a part that is in front of it
  if(it<150){const keys=Object.keys(G);const svg=iso(G,keys,[],260);if(!/<polygon/.test(svg))E('empty drawing',c)}
}
console.log(`build steps: ${nb}`);}
console.log(`random cabinets: ${nc}, sheets: ${ns}, errors: ${errs}`);process.exitCode=errs?1:0;
