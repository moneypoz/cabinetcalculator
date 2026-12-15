// 3D preview shared by the calculator pages: draws boxes (inches; x across, y up, z back from the front) as an SVG the user can
// turn by dragging, with the arrow keys or the Turn buttons. No libraries. Inlined into each page at build time.
// A box: {x0,x1,y0,y1,z0,z1,c} where c is a color key from V3C. Boxes with f:1 are fronts (doors and drawer fronts) and hide
// when "Show inside" is on.
const V3C={ply:'var(--ply)',edge:'var(--plye)',back:'var(--bk)',app:'light-dark(#d9dde0,#4a4f54)',top:'light-dark(#8a8378,#6d665c)',wall:'var(--pan)',glass:'light-dark(#d4e6ef,#34505e)',box:'color-mix(in srgb,var(--ply) 65%,#fff)',acc:'var(--acc)',door:'color-mix(in srgb,var(--ply) 88%,var(--plye))',pull:'light-dark(#4a4540,#d8d0c2)'};
// camera: yaw turns around the vertical axis (positive = seen from the right), pitch tilts down from above
function v3cam(yaw,pitch){const a=yaw*Math.PI/180,b=pitch*Math.PI/180,sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b);
  return{r:[ca,0,sa],u:[-sb*sa,cb,sb*ca],f:[-sa*cb,-sb,ca*cb]}}
var v3dot=(p,v)=>p[0]*v[0]+p[1]*v[1]+p[2]*v[2];
// draw order: a box goes before any box it is behind. Axis-aligned boxes that don't overlap always have a separating axis,
// and the box on the far side of it is behind (f[k] is how much depth grows going +k). Only boxes that overlap on screen get an
// order, so boxes far apart can't make a loop.
function v3order(list,cam){const{f}=cam,e=1e-6,n=list.length,inn=Array(n).fill(0),out=list.map(()=>[]);
  const sb=list.map(b=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const x of [b.x0,b.x1])for(const y of [b.y0,b.y1])for(const z of [b.z0,b.z1]){const sx=v3dot([x,y,z],cam.r),sy=v3dot([x,y,z],cam.u);x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy)}return[x0,x1,y0,y1]});
  const near=(i,j)=>sb[i][0]<sb[j][1]-e&&sb[j][0]<sb[i][1]-e&&sb[i][2]<sb[j][3]-e&&sb[j][2]<sb[i][3]-e;
  const lo=['x0','y0','z0'],hi=['x1','y1','z1'];
  // two separating axes that disagree mean the boxes don't really cover each other on screen: no order needed
  const back=(a,b)=>{let v=0;for(let k=0;k<3;k++){if(Math.abs(f[k])<1e-9)continue;const t=a[hi[k]]<=b[lo[k]]+e?(f[k]<0?1:-1):b[hi[k]]<=a[lo[k]]+e?(f[k]>0?1:-1):0;if(!t)continue;if(v&&t!==v)return 0;v=t}return v};
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(!near(i,j))continue;const o=back(list[i],list[j]);if(o>0){out[i].push(j);inn[j]++}else if(o<0){out[j].push(i);inn[i]++}}
  // ties and cycles fall back to box-center depth, farthest first
  const dep=b=>v3dot([(b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2],f),idx=list.map((b,i)=>i).sort((a,b)=>dep(list[b])-dep(list[a]));
  const done=[],used=Array(n).fill(false);
  while(done.length<n){let i=idx.find(k=>!used[k]&&inn[k]===0);if(i===undefined)i=idx.find(k=>!used[k]);used[i]=true;done.push(list[i]);out[i].forEach(j=>inn[j]--)}
  return done}
// the 6 faces of a box: outward normal and corners
function v3faces(b){const{x0,x1,y0,y1,z0,z1}=b;return[
  [[-1,0,0],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]],[[1,0,0],[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]],
  [[0,-1,0],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]],[[0,1,0],[[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]]],
  [[0,0,-1],[[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1,y0,z0]]],[[0,0,1],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]]]}
// light from the front, upper left: lit faces get lighter, faces turned away get darker
const V3L=(()=>{const v=[-0.45,0.8,-0.55],m=Math.hypot(...v);return v.map(x=>x/m)})();
function v3shade(col,n){const d=v3dot(n,V3L);return d>=0.6?`color-mix(in srgb,${col} 82%,#fff)`:d>=0?col:`color-mix(in srgb,${col} 74%,#000)`}
// the SVG for one view. vb = [x, y, w, h] in screen inches (from v3box)
function v3svg(boxes,yaw,pitch,vb,label){
  const cam=v3cam(yaw,pitch),{r,u,f}=cam,P=p=>`${v3dot(p,r).toFixed(2)},${(-v3dot(p,u)).toFixed(2)}`;let o='';
  v3order(boxes,cam).forEach(b=>{const col=V3C[b.c]||b.c,st=b.c==='acc'?'color-mix(in srgb,var(--acc) 80%,#000)':b.c==='wall'?'var(--line)':'var(--plye)';
    v3faces(b).forEach(([n,q])=>{if(v3dot(n,f)>=-1e-9)return;o+=`<polygon points="${q.map(P).join(' ')}" fill="${v3shade(col,n)}" stroke="${st}" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`})});
  return `<svg viewBox="${vb.map(v=>v.toFixed(1)).join(' ')}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">${o}</svg>`}
// the viewBox for one view: fits the drawing at this angle, so it fills the panel as it turns
function v3corners(boxes){const xs=[Math.min(...boxes.map(b=>b.x0)),Math.max(...boxes.map(b=>b.x1))],ys=[Math.min(...boxes.map(b=>b.y0)),Math.max(...boxes.map(b=>b.y1))],zs=[Math.min(...boxes.map(b=>b.z0)),Math.max(...boxes.map(b=>b.z1))],c=[];
  for(const x of xs)for(const y of ys)for(const z of zs)c.push([x,y,z]);return c}
function v3box(cs,yaw,pitch){const{r,u}=v3cam(yaw,pitch);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  cs.forEach(p=>{const sx=v3dot(p,r),sy=-v3dot(p,u);x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy)});
  const pad=Math.max(x1-x0,y1-y0)*0.04;return[x0-pad,y0-pad,x1-x0+2*pad,y1-y0+2*pad]}
// pulls for a cabinet's fronts (rows from parts() in cabinet-core.js). Door pulls go on the opening edge: near the top on base
// and lower tall doors, near the bottom on wall and upper tall doors. Drawer pulls are centered. (ox, oy) = cabinet's lower left
// front corner, zf = the front face of the doors.
function v3pulls(c,rows,ox,oy,zf){const out=[],z0=zf-0.9;
  rows.forEach((rw,j)=>{if(rw.kind==='false')return;const tot=rw.n*rw.w+(rw.n-1)/8,x0=ox+(c.w-tot)/2;
    for(let k=0;k<rw.n;k++){const x=x0+k*(rw.w+1/8);
      if(rw.kind==='door'){const px=rw.n>1&&k===1?x+1.5:x+rw.w-1.5,low=c.type==='wall'||(c.type==='tall'&&j>0),y=oy+(low?rw.y+2:rw.y+rw.h-6);out.push({x0:px-0.2,x1:px+0.2,y0:y,y1:y+4,z0,z1:zf,c:'pull',f:1})}
      else{const y=oy+(rw.h<=8?rw.y+rw.h/2:rw.y+rw.h-3),cx=x+rw.w/2;out.push({x0:cx-2.5,x1:cx+2.5,y0:y-0.2,y1:y+0.2,z0,z1:zf,c:'pull',f:1})}}});
  return out}
// a 3D panel in element el. opts: {yaw, pitch, lim:{yaw,p0,p1}, label}. Returns set(boxes, note) to redraw with new boxes.
function view3d(el,opts){
  const o={yaw:30,pitch:22,lim:{yaw:75,p0:0,p1:50},label:'3D drawing of the cabinet',...opts};
  el.classList.add('v3d');
  el.innerHTML=`<div class="v3fig" tabindex="0" aria-label="3D view. Drag, or use the arrow keys, to turn it."></div>
    <div class="v3bar"><button type="button" class="v3b" data-t="-1" aria-label="Turn left">⟲</button><button type="button" class="v3b" data-t="1" aria-label="Turn right">⟳</button>
    <button type="button" class="v3b v3in" aria-pressed="false">Show inside</button><button type="button" class="v3b v3re">Reset</button><button type="button" class="v3b v3big" aria-pressed="false">Bigger</button><span class="v3note"></span></div>`;
  const fig=el.querySelector('.v3fig'),inBtn=el.querySelector('.v3in');let yaw=o.yaw,pitch=o.pitch,inside=false,boxes=[],cs=[],raf=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const draw=()=>{raf=0;if(!boxes.length){fig.innerHTML='';return}fig.innerHTML=v3svg(inside?boxes.filter(b=>!b.f):boxes,yaw,pitch,v3box(cs,yaw,pitch),o.label)};
  const later=()=>{if(!raf)raf=(window.requestAnimationFrame||setTimeout)(draw)};
  const turn=(dy,dp)=>{yaw=clamp(yaw+dy,-o.lim.yaw,o.lim.yaw);pitch=clamp(pitch+dp,o.lim.p0,o.lim.p1);later()};
  let drag=null;
  fig.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};fig.setPointerCapture&&fig.setPointerCapture(e.pointerId);fig.classList.add('on')});
  fig.addEventListener('pointermove',e=>{if(!drag)return;const w=fig.clientWidth||400;turn((e.clientX-drag.x)/w*200,(e.clientY-drag.y)/w*150);drag={x:e.clientX,y:e.clientY}});
  const end=()=>{drag=null;fig.classList.remove('on')};fig.addEventListener('pointerup',end);fig.addEventListener('pointercancel',end);
  fig.addEventListener('keydown',e=>{const k={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[e.key];if(k){e.preventDefault();turn(...k)}});
  el.querySelectorAll('[data-t]').forEach(b=>b.addEventListener('click',()=>turn(+b.dataset.t*20,0)));
  inBtn.addEventListener('click',()=>{inside=!inside;inBtn.setAttribute('aria-pressed',inside);draw()});
  const bigBtn=el.querySelector('.v3big');bigBtn.addEventListener('click',()=>{const on=el.classList.toggle('big');bigBtn.setAttribute('aria-pressed',on);bigBtn.textContent=on?'Smaller':'Bigger'});
  el.querySelector('.v3re').addEventListener('click',()=>{yaw=o.yaw;pitch=o.pitch;inside=false;inBtn.setAttribute('aria-pressed',false);draw()});
  return{set(b,note){boxes=b||[];inBtn.hidden=!boxes.some(x=>x.f);if(inBtn.hidden)inside=false;if(boxes.length)cs=v3corners(boxes);el.querySelector('.v3note').textContent=note||'';draw()}};
}
