// Shared cabinet math used by every calculator page: part sizes, hinge count and sheet layout. Inlined into each page at build time.
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fr(x){if(!isFinite(x))return'–';const n=Math.round(x*16);let w=Math.floor(n/16),r=n-w*16;if(!r)return String(w);let d=16;while(r%2===0){r/=2;d/=2}return (w?w+' ':'')+r+'/'+d}
const tName=t=>({0.71875:'3/4 plywood',0.6875:'3/4 plywood',0.75:'3/4 MDF',0.708661:'18 mm Baltic birch',0.59375:'5/8 plywood',0.46875:'1/2 plywood'}[t]||t.toFixed(3)+' in plywood');
// hinge count (Blum guidance): the larger of the height chart (2 up to 900 mm, 3 up to 1600, 4 up to 2000, else 5) and the
// door-weight rule (2 up to 6 kg, 3 up to 12 kg, 4 up to 17 kg), +1 if wider than 600 mm. Weight = area x thickness x density:
// plywood about 560 kg/m3, Baltic birch about 680, MDF about 800 (kg per sq ft per inch of thickness: 1.33, 1.6, 1.9).
// toe kick sits 3 in back from the front of the box (or face frame)
const notch=S=>S.style==='ff'?2.25:3;
const MM=25.4,dens=S=>S.mdf?1.9:Math.abs(S.t-0.708661)<1e-6?1.6:1.33;
const hinges=(h,w,S)=>{const byH=h<=900/MM+1e-9?2:h<=1600/MM+1e-9?3:h<=2000/MM+1e-9?4:5,kg=h*w/144*S.t*dens(S),byW=kg<=6?2:kg<=12?3:kg<=17?4:5;return Math.max(byH,byW)+(w>600/MM+1e-9?1:0)};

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
  const tall=c.type==='tall',split=tall&&Hb-(BASE_H-toe)>=12;
  // built-in toe kick: sides run full height with a notch at the front bottom, bottom sits on top of the notch
  add('Side',c.h,dp,'case',2,FF?0:Hb,0,j(toe?`cut ${fr(toe)} × ${fr(N)} notch at front bottom`:'',FF?'':toe?'band front edge above the notch':'band front edge'));
  add('Bottom',iw,dp,'case',1,FF?0:iw,0,j(bf,FF?`top face flush with the top of the frame's bottom rail, ${fr(lift)} in up from ${toe?'the notch':'the bottom of the sides'}`:''));
  // base: front strip lies flat; the back strip stands on edge against the back so you can screw through it into the wall studs
  if(c.type==='base')add('Top strip',iw,4,'case',2,0,1,'front one flat; back one on edge against the back, screw it to the wall studs');
  else add('Top',iw,dp,'case',1,FF?0:iw,0,bf);
  // wall and tall cabinets hang from 3/4 rails inside the back: a 1/4 back alone is too thin to hold screws into the wall
  if(c.type!=='base')add('Hanging rail',iw,4,'case',c.type==='wall'&&c.h>=20?2:1,0,1,c.type==='wall'&&c.h>=20?'inside the back, one under the top and one on the bottom; screw through them into the wall studs':'inside the back, under the top; screw through it into the wall studs');
  if(tall)add('Fixed shelf',iw,dp,'case',1,FF?0:iw,0,j(bf,split?`top face ${fr(BASE_H)} in above the floor, level with the base cabinets`:''));
  const sl=iw-1/16;
  // shelves over 32 in sag over time: a hardwood strip on the front edge stiffens them (it replaces the banding)
  add('Shelf',sl,dp-1,'case',c.s,sl>32?0:sl,0,sl>32?'over 32 in long: glue a 3/4 × 1-1/2 hardwood strip on the front edge instead of banding, so it does not sag':'band front edge');
  if(toe)add('Toe kick',iw,toe,'case',1,0);
  add('Back',Hb,W,'back',1,0,1);
  if(FF){add('Face frame stile',Hb,1.5,'ff',2);add('Face frame rail',W-3,1.5,'ff',tall?3:2)}
  const n=W>24?2:1;
  // door rows, bottom to top: height and how far the door's bottom edge is above the floor
  let dw,rows;
  if(FF){const ow=W-3;dw=n===1?ow+1:(ow+1-1/8)/2;
    if(!tall)rows=[{h:Hb-3+1,y:toe+1}];
    else if(split)rows=[{h:BASE_H-toe-3+1,y:toe+1},{h:c.h-1.5-BASE_H+1,y:BASE_H-0.5}];
    else{const oh=(Hb-4.5)/2;rows=[{h:oh+1,y:toe+1},{h:oh+1,y:toe+oh+3-0.5}]}}
  else{dw=n===1?W-1/8:(W-1/4)/2;
    if(!tall)rows=[{h:Hb-1/8,y:toe+1/16}];
    else if(split)rows=[{h:BASE_H-toe-1/8,y:toe+1/16},{h:Hb-(BASE_H-toe)-1/8,y:BASE_H+1/16}];
    else{const h=(Hb-1/4)/2;rows=[{h,y:toe+1/16},{h,y:toe+1/16+h+1/8}]}}
  // fixed shelf top face (tall cabinets), for the drawing
  const mid=!tall?null:split?BASE_H:FF?toe+(Hb-4.5)/2+3:toe+Hb/2+T/2;
  if(S.doors){if(rows.length===2&&rows[0].h!==rows[1].h){add('Door',rows[0].h,dw,'case',n,2*(dw+rows[0].h),0,'band all 4 edges');add('Upper door',rows[1].h,dw,'case',n,2*(dw+rows[1].h),0,'band all 4 edges')}
    else add('Door',rows[0].h,dw,'case',n*rows.length,2*(dw+rows[0].h),0,'band all 4 edges')}
  return{P,rows,dw,n,mid,lift,hw:{h:rows.reduce((t,r)=>t+n*hinges(r.h,dw,S),0),pins:4*c.s,pulls:n*rows.length}};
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
