// Shared cabinet math used by every calculator page: part sizes, hinge count and sheet layout. Inlined into each page at build time.
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function frIn(x){if(!isFinite(x))return'–';const n=Math.round(x*16);let w=Math.floor(n/16),r=n-w*16;if(!r)return String(w);let d=16;while(r%2===0){r/=2;d/=2}return (w?w+' ':'')+r+'/'+d}
function fr(x){if(!isFinite(x))return'–';if(typeof CC_UNIT!=='undefined'&&CC_UNIT==='mm'){const mm=x*25.4,r=Math.round(mm*10)/10;return Math.abs(r-Math.round(r))<1e-9?String(Math.round(r)):r.toFixed(1)}return frIn(x)}
function fru(x){return fr(x)+(typeof CC_UNIT!=='undefined'&&CC_UNIT==='mm'?' mm':' in')}
const tName=t=>({0.71875:'3/4 plywood',0.6875:'3/4 plywood',0.75:'3/4 MDF',0.708661:'18 mm Baltic birch',0.59375:'5/8 plywood',0.46875:'1/2 plywood'}[t]||t.toFixed(3)+' in plywood');
// hinge count (Blum guidance): the larger of the height chart (2 up to 900 mm, 3 up to 1600, 4 up to 2000, else 5) and the
// door-weight rule (2 up to 6 kg, 3 up to 12 kg, 4 up to 17 kg), +1 if wider than 600 mm. Weight = area x thickness x density:
// plywood about 560 kg/m3, Baltic birch about 680, MDF about 800 (kg per sq ft per inch of thickness: 1.33, 1.6, 1.9).
// toe kick sits 3 in back from the front of the box (or face frame)
const notch=S=>S.style==='ff'?2.25:3;
const MM=25.4,dens=S=>S.mdf?1.9:Math.abs(S.t-0.708661)<1e-6?1.6:1.33;
const hinges=(h,w,S)=>{const byH=h<=900/MM+1e-9?2:h<=1600/MM+1e-9?3:h<=2000/MM+1e-9?4:5,kg=h*w/144*S.t*dens(S),byW=kg<=6?2:kg<=12?3:kg<=17?4:5;return Math.max(byH,byW)+(w>600/MM+1e-9?1:0)};

// DRAWERS. Two slide types, sized from the maker's specs:
// side-mount ball bearing slides (Accuride 3832, KV 8800 type): 1/2 in each side, so the box is 1 in narrower than the opening (Kreg,
//   Accuride). Lengths 10 to 28 in, 2 in steps; the longest that fits the inside depth with 1/2 in to spare. Box height = space - 1 in
//   (Kreg asks at least 1/2 in; the extra leaves room to lift the box onto the slides). Box sides 1/2 plywood (15/32 actual).
// undermount slides (Blum Tandem 563H / Movento): inside box width = opening - 42 mm, box sides 13 to 16 mm thick (5/8 plywood,
//   19/32 actual, 15 mm), bottom recessed 1/2 in, box height up to opening - 13/16 in, lengths 9 to 21 in with Blum's minimum inside depths.
//   Face frame cabinets use Blum's rear mounting brackets, and the opening is the face frame opening.
// Box: sides run full length, front and back fit between them (butt joints, glued and nailed). The 1/4 bottom sits in a 1/4 in deep
// groove 1/2 in up from the bottom edge of the sides and front, and slides in under the back, which is 3/4 in shorter than the sides.
// Box length = slide length. Box heights round down to the nearest 1/4 in.
const SLIDE={side:{lens:[10,12,14,16,18,20,22,24,26,28],min:L=>L+0.5,vc:1,dt:0.46875},
  under:{lens:[9,12,15,18,21],min:L=>({9:10.46875,12:12.90625,15:15.90625,18:18.90625,21:21.9375}[L]),vc:13/16,dt:0.59375}};
const TOPF=6; // top drawer front height (frameless); face frame top drawer opening is 5 in, front 6 in
// base cabinet fronts, bottom to top. dr 1 = drawer over doors, 3 or 4 = drawer stack. fake = false front instead of the top drawer (sink base)
function baseFronts(dr,fake,S,toe,Hb,n,dw,FF,W){
  const kinds=dr===1?['door',fake?'false':'drawer']:Array(dr).fill('drawer'),k=kinds.length,rows=[];
  const mk=(kind,h,y,i,o)=>({kind,h,y,n:kind==='door'?n:1,w:kind==='door'?dw:FF?W-2:W-1/8,top:i===k-1,...o});
  if(FF){const inner=Hb-3-1.5*(k-1),oo=(inner-(TOPF-1))/(k-1);let ob=toe+1.5;
    kinds.forEach((kind,i)=>{const o=i===k-1?TOPF-1:oo;rows.push(mk(kind,o+1,ob-0.5,i,{ob,o}));ob+=o+1.5})}
  else{const F=Hb-1/8,oh=(F-TOPF-(k-1)/8)/(k-1);let y=toe+1/16;
    kinds.forEach((kind,i)=>{const h=i===k-1?TOPF:oh;rows.push(mk(kind,h,y,i));y+=h+1/8})}
  return rows;
}
function drawers(c,S,rows,{T,FF,toe,Hb,W,dp}){
  const out={parts:[],boxes:[],slides:{},brackets:0,warn:[]},dr=rows.filter(r=>r.kind==='drawer');if(!dr.length)return out;
  const U=S.slide==='under',sp=SLIDE[U?'under':'side'],dt=sp.dt,MM=25.4;
  // opening between the slides: frameless = between the sides; face frame side-mount = between spacer strips (3/4 plywood) that bring
  // the slides out to the frame opening; face frame undermount = the face frame opening (rear brackets carry the back of the slide)
  const O=FF?(U?W-3:W-4*T):W-2*T,BW=U?O-42/MM+2*dt:O-1;
  const Ls=sp.lens.filter(L=>sp.min(L)<=dp+1e-9).pop();
  if(!Ls){out.warn.push(`The cabinet is too shallow for drawer slides (${fru(dp)} inside). Make it deeper or use doors.`);return out}
  if(FF&&!U&&BW>W-3+1e-9)out.warn.push('The drawer boxes are wider than the face frame opening. Use 3/4 plywood for the box, or thicker spacer strips.');
  if(BW-2*dt<3)out.warn.push('The cabinet is too narrow for a drawer.');
  // each drawer's space: frameless from its front's bottom edge (or the cabinet floor) to the next front's bottom edge (or under the top);
  // face frame = its opening in the frame
  dr.forEach(r=>{const i=rows.indexOf(r),lo=FF?r.ob:Math.max(r.y,toe+T),hi=FF?r.ob+r.o:i<rows.length-1?rows[i+1].y:toe+Hb-T,space=hi-lo,h=Math.floor((space-sp.vc)*4+1e-9)/4;
    out.boxes.push({h,l:Ls,w:BW,lo,space,y:lo+(space-h)/2});
    if(h<2.5)out.warn.push(`A drawer space is only ${fru(space)} high, too short for a drawer box. Use fewer drawers.`)});
  // drawer 1 is the top one
  const top=out.boxes.slice().reverse(),grp=[];top.forEach((b,i)=>{const g=grp.find(g=>Math.abs(g.h-b.h)<1e-9);if(g)g.no.push(i+1);else grp.push({h:b.h,no:[i+1]})});
  const who=g=>grp.length===1?'':g.no.length===1?(g.no[0]===1?'top drawer':`drawer ${g.no[0]} from the top`):`drawers ${g.no.slice(0,-1).join(', ')} and ${g.no[g.no.length-1]}`;
  const jn=(...a)=>a.filter(Boolean).join('; ');
  grp.forEach(g=>{const q=g.no.length,w=who(g);
    out.parts.push(['Drawer side',Ls,g.h,'dbox',2*q,0,0,jn(w,'1/4 × 1/4 groove 1/2 in up from the bottom edge, full length')]);
    out.parts.push(['Drawer box front',BW-2*dt,g.h,'dbox',q,0,0,jn(w,'same groove')]);
    out.parts.push(['Drawer box back',BW-2*dt,g.h-0.75,'dbox',q,0,0,jn(w,'sits on top of the bottom'+(U?'; drill the slide hook holes per the slide instructions':''))])});
  out.parts.push(['Drawer bottom',BW-2*dt+7/16,Ls-dt+3/16,'dbot',dr.length,0,1,'slides in from the back, nail it to the back']);
  if(FF&&!U)out.parts.push(['Slide spacer',dp,3,'case',2*dr.length,0,1,'glue and screw inside each side, behind the frame, one under each slide']);
  const lab=U?`${Ls} in undermount soft-close slides (Blum Tandem or Movento), with locking devices`:`${Ls} in side-mount full-extension ball bearing slides`;
  out.slides[lab]=dr.length;if(FF&&U)out.brackets=dr.length;
  out.O=O;out.BW=BW;out.Ls=Ls;out.dt=dt;
  return out;
}

// standard base cabinet height: tall cabinet doors split here so their lines match the base cabinet doors beside them
const BASE_H=34.5;
function parts(c,S){
  const T=S.t,B=S.bt,FF=S.style==='ff',W=c.w;
  const toe=c.type==='wall'?0:S.toe,Hb=c.h-toe;
  const Dc=FF?c.d-0.75:c.d,dp=Dc-B,iw=W-2*T,P=[],N=notch(S);
  const add=(name,l,w,m,q,band,rot,note)=>{if(q>0)P.push({name,l,w,m,q,band:band||0,rot:!!rot,note})};
  const j=(...a)=>a.filter(Boolean).join('; ');
  const bf=FF?'':'band front edge';
  // face frame: raise the cabinet floor so it is flush with the top of the frame's bottom rail (no lip to lift things over)
  const lift=FF?1.5-T:0;
  // drawers (base cabinets only): 0 = doors only, 1 = drawer over doors, 3 or 4 = drawer stack. Drawer stacks have no shelf.
  const dr=c.type==='base'?(c.dr||0):0,ns=dr>=2?0:c.s;
  const tall=c.type==='tall',split=tall&&Hb-(BASE_H-toe)>=12;
  // built-in toe kick: sides run full height with a notch at the front bottom, bottom sits on top of the notch
  add('Side',c.h,dp,'case',2,FF?0:Hb,0,j(toe?`cut ${fr(toe)} × ${fr(N)} notch at front bottom`:'',FF?'':toe?'band front edge above the notch':'band front edge'));
  add('Bottom',iw,dp,'case',1,FF?0:iw,0,j(bf,FF?`top face flush with the top of the frame's bottom rail, ${fru(lift)} up from ${toe?'the notch':'the bottom of the sides'}`:''));
  // base: front strip lies flat; the back strip stands on edge against the back so you can screw through it into the wall studs
  if(c.type==='base')add('Top strip',iw,4,'case',2,0,1,'front one flat; back one on edge against the back, screw it to the wall studs');
  else add('Top',iw,dp,'case',1,FF?0:iw,0,bf);
  // wall and tall cabinets hang from 3/4 rails inside the back: a 1/4 back alone is too thin to hold screws into the wall
  if(c.type!=='base')add('Hanging rail',iw,4,'case',c.type==='wall'&&c.h>=20?2:1,0,1,c.type==='wall'&&c.h>=20?'inside the back, one under the top and one on the bottom; screw through them into the wall studs':'inside the back, under the top; screw through it into the wall studs');
  if(tall)add('Fixed shelf',iw,dp,'case',1,FF?0:iw,0,j(bf,split?`top face ${fru(BASE_H)} above the floor, level with the base cabinets`:''));
  const sl=iw-1/16;
  // shelves over 32 in sag over time: a hardwood strip on the front edge stiffens them (it replaces the banding)
  add('Shelf',sl,dp-1,'case',ns,sl>32?0:sl,0,sl>32?'over 32 in long: glue a 3/4 × 1-1/2 hardwood strip on the front edge instead of banding, so it does not sag':'band front edge');
  if(toe)add('Toe kick',iw,toe,'case',1,0);
  add('Back',Hb,W,'back',1,0,1);
  const n=W>24?2:1;
  // fronts, bottom to top: height, how far the bottom edge is above the floor, kind, how many side by side and how wide
  // door width: frameless 1/16 at each edge and 1/8 between a pair; face frame 1/2 overlay on the opening (W - 3), 1/8 between a pair
  const dw=FF?(n===1?W-2:(W-2-1/8)/2):(n===1?W-1/8:(W-1/4)/2);let rows;
  if(dr)rows=baseFronts(dr,!!c.fake,S,toe,Hb,n,dw,FF,W);
  else if(FF){
    if(!tall)rows=[{h:Hb-3+1,y:toe+1}];
    else if(split)rows=[{h:BASE_H-toe-3+1,y:toe+1},{h:c.h-1.5-BASE_H+1,y:BASE_H-0.5}];
    else{const oh=(Hb-4.5)/2;rows=[{h:oh+1,y:toe+1},{h:oh+1,y:toe+oh+3-0.5}]}}
  else{
    if(!tall)rows=[{h:Hb-1/8,y:toe+1/16}];
    else if(split)rows=[{h:BASE_H-toe-1/8,y:toe+1/16},{h:Hb-(BASE_H-toe)-1/8,y:BASE_H+1/16}];
    else{const h=(Hb-1/4)/2;rows=[{h,y:toe+1/16},{h,y:toe+1/16+h+1/8}]}}
  if(!dr)rows.forEach(r=>{r.kind='door';r.n=n;r.w=dw});
  if(FF){add('Face frame stile',Hb,1.5,'ff',2);add('Face frame rail',W-3,1.5,'ff',tall?3:1+rows.length)}
  // fixed shelf top face (tall cabinets), for the drawing
  const mid=!tall?null:split?BASE_H:FF?toe+(Hb-4.5)/2+3:toe+Hb/2+T/2;
  const dRows=rows.filter(r=>r.kind==='door');
  if(S.doors&&dRows.length){if(dRows.length===2&&dRows[0].h!==dRows[1].h){add('Door',dRows[0].h,dw,'case',n,2*(dw+dRows[0].h),0,'band all 4 edges');add('Upper door',dRows[1].h,dw,'case',n,2*(dw+dRows[1].h),0,'band all 4 edges')}
    else add('Door',dRows[0].h,dw,'case',n*dRows.length,2*(dw+dRows[0].h),0,'band all 4 edges')}
  // drawers: fronts (grain runs across), boxes, slides
  const D=drawers(c,S,rows,{T,FF,toe,Hb,W,dp,lift});
  if(dr){
    const fr0=rows.filter(r=>r.kind!=='door');
    // same-size fronts share one cut list line
    const grp=[];fr0.forEach(r=>{const g=grp.find(g=>g.kind===r.kind&&Math.abs(g.h-r.h)<1e-9);if(g)g.q++;else grp.push({kind:r.kind,h:r.h,w:r.w,q:1,top:r.top})});
    if(S.doors)grp.forEach(g=>add(g.kind==='false'?'False front':grp.filter(x=>x.kind==='drawer').length>1&&g.top?'Top drawer front':'Drawer front',g.w,g.h,'case',g.q,2*(g.w+g.h),0,g.kind==='false'?'band all 4 edges; fixed in place, no drawer behind it':'band all 4 edges; grain runs across'));
    D.parts.forEach(p=>add(...p));
  }
  const nDoor=dRows.length*n,nDr=D.boxes.length;
  return{P,rows,dw,n,mid,lift,D,hw:{h:dRows.reduce((t,r)=>t+n*hinges(r.h,dw,S),0),pins:4*ns,pulls:nDoor+nDr,slides:D.slides,brackets:D.brackets}};
}

function pack(pcs,SL,SW,k,grain){
  const sorts=[(a,b)=>b.w-a.w||b.l-a.l,(a,b)=>b.l-a.l||b.w-a.w,(a,b)=>b.l*b.w-a.l*a.w],used=s=>s.reduce((t,x)=>t+x.usedW,0);let best=null;
  for(const so of sorts)for(const flip of[0,1])for(const f of[packS,(a,b,c,d,e,g)=>packG(a,b,c,d,e,g,0),(a,b,c,d,e,g)=>packG(a,b,c,d,e,g,1)]){const r=f(pcs.slice().sort(so),SL,SW,k,grain,flip);if(!best||r.sheets.length<best.sheets.length||(r.sheets.length===best.sheets.length&&used(r.sheets)<used(best.sheets)))best=r}
  return best;
}
const orient=(p,SL,SW,grain,flip)=>{const os=[[p.l,p.w]];if((!grain||p.rot)&&p.l!==p.w){if(flip)os.unshift([p.w,p.l]);else os.push([p.w,p.l])}return os.filter(([l,w])=>l<=SL+1e-9&&w<=SW+1e-9)};
// every part reserves one blade width on its right and far side; the sheet gets the same allowance so edge parts still fit
function packG(pcs,SL,SW,k,grain,flip,rule){
  const sheets=[],over=[];
  const put=(s,p,ok)=>{let bi=-1,bo=null,bs=1e18;s.free.forEach((f,i)=>{for(const o of ok){if(o[0]+k<=f.w+1e-9&&o[1]+k<=f.h+1e-9){const sc=f.w*f.h-o[0]*o[1];if(sc<bs){bs=sc;bi=i;bo=o}}}});
    if(bi<0)return false;const f=s.free.splice(bi,1)[0],[l,w]=bo,L=l+k,W=w+k;
    s.items.push({p,x:f.x,y:f.y,l,w});s.usedW=Math.max(s.usedW,f.y+w);
    const a=rule?[{x:f.x+L,y:f.y,w:f.w-L,h:f.h},{x:f.x,y:f.y+W,w:L,h:f.h-W}]:[{x:f.x,y:f.y+W,w:f.w,h:f.h-W},{x:f.x+L,y:f.y,w:f.w-L,h:W}];
    a.forEach(r=>{if(r.w>0.5&&r.h>0.5)s.free.push(r)});return true};
  for(const p of pcs){const ok=orient(p,SL,SW,grain,flip);if(!ok.length){over.push(p);continue}
    if(sheets.some(s=>put(s,p,ok)))continue;
    const s={usedW:0,items:[],free:[{x:0,y:0,w:SL+k,h:SW+k}]};sheets.push(s);put(s,p,ok)}
  return{sheets,over};
}
function packS(pcs,SL,SW,k,grain,flip){
  const sheets=[],over=[];
  for(const p of pcs){const ok=orient(p,SL,SW,grain,flip);if(!ok.length){over.push(p);continue}
    let done=false;
    for(const s of sheets){for(const st of s.strips){for(const[l,w]of ok){const x=st.used+k;if(w<=st.w+1e-9&&x+l<=SL+1e-9){s.items.push({p,x,y:st.y,l,w});st.used=x+l;done=true;break}}if(done)break}if(done)break}
    if(done)continue;
    for(const s of sheets){const y=s.usedW+k;for(const[l,w]of ok){if(y+w<=SW+1e-9){s.strips.push({y,w,used:l});s.items.push({p,x:0,y,l,w});s.usedW=y+w;done=true;break}}if(done)break}
    if(done)continue;
    const[l,w]=ok[0];sheets.push({usedW:w,strips:[{y:0,w,used:l}],items:[{p,x:0,y:0,l,w}]});
  }
  return{sheets,over};
}
function pack1d(lens,L,k){const b=[];lens.sort((a,b)=>b-a);for(const x of lens){const i=b.findIndex(r=>r+k+x<=L);if(i>=0)b[i]+=k+x;else b.push(x)}return b.length}

// sheet goods for a job: 3/4 case parts; 1/4 backs (drawer bottoms share them when the back is 1/4); drawer box plywood
function sheetGroups(pcs,S){
  const B=0.21875,share=Math.abs(S.bt-B)<1e-6,has=m=>pcs.some(p=>p.m===m),dt=SLIDE[S.slide==='under'?'under':'side'].dt;
  const G=[{key:'case',buy:tName(S.t),mat:tName(S.t),cls:'--ply',f:p=>p.m==='case',grain:S.grain},
    {key:'back',buy:`${fru(S.bt)} plywood for backs${share&&has('dbot')?' and drawer bottoms':''}`,mat:`${fru(S.bt)} back`,cls:'--bk',f:p=>p.m==='back'||(share&&p.m==='dbot'),grain:true},
    {key:'dbox',buy:dt>0.5?'5/8 in plywood (19/32 actual) for drawer boxes':'1/2 in plywood (15/32 actual) for drawer boxes',mat:`${dt>0.5?'5/8':'1/2'} in drawer box`,cls:'--sheet',f:p=>p.m==='dbox',grain:S.grain},
    {key:'dbot',buy:'1/4 in plywood for drawer bottoms',mat:'1/4 in drawer bottom',cls:'--bk',f:p=>!share&&p.m==='dbot',grain:true}];
  const A=S.SL*S.SW;
  return G.map(g=>{const ps=pcs.filter(g.f),r=pack(ps,S.SL,S.SW,S.k,g.grain),n=r.sheets.length,used=ps.reduce((t,x)=>t+x.l*x.w,0);
    return{...g,ps,r,n,b:n?Math.max(n,Math.ceil(used*(1+S.extra/100)/A-1e-9)):0}}).filter(g=>g.key==='case'||g.key==='back'||g.ps.length);
}
// hardware lines for the buy list: slides by length, face frame rear brackets
const slideBuy=hw=>[...Object.entries(hw.slides||{}).map(([l,v])=>[v,(v===1?'pair of ':'pairs of ')+l,'One pair per drawer']),hw.brackets?[hw.brackets,(hw.brackets===1?'pair':'pairs')+' of rear mounting brackets for face frames (Blum)','Hold the back of each slide']:null].filter(Boolean);
const addHw=(a,b,q)=>{a.h+=b.h*q;a.pins+=b.pins*q;a.pulls+=b.pulls*q;a.slides=a.slides||{};Object.entries(b.slides||{}).forEach(([k,v])=>a.slides[k]=(a.slides[k]||0)+v*q);a.brackets=(a.brackets||0)+(b.brackets||0)*q};
