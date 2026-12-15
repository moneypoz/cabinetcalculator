// 3D preview check: on random cabinets, doors and kitchen walls, at random angles, every part that covers another part on screen
// is drawn after it (so nothing shows through), and each page draws its 3D view. Reads dist/. Run: npm run build && npm test
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const load=(file,from,to)=>{const html=fs.readFileSync(path.join(__dirname,'../dist',file),'utf8');if(!html.includes(from))throw new Error('test hook not found in '+file);
  return new JSDOM(html.replace(from,to),{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.ResizeObserver=class{observe(){}};Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return 800}});Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return 300}})}}).window};
let errs=0,views=0,pairs=0;const bad=(...a)=>{errs++;if(errs<20)console.log('ERR',...a.map(x=>typeof x==='object'?JSON.stringify(x):x))};
const R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const lo=['x0','y0','z0'],hi=['x1','y1','z1'];
// independent check of the draw order: if a ray from the viewer can pass through both boxes, every axis that separates them
// agrees on which is nearer. Boxes that cover each other on screen (sampled points of one fall inside the other's outline)
// must be drawn far one first.
function checkOrder(w,boxes,yaw,pitch){
  const cam=w.v3cam(yaw,pitch),ord=w.v3order(boxes,cam),pos=new Map(ord.map((b,i)=>[b,i]));views++;
  if(ord.length!==boxes.length||new Set(ord).size!==boxes.length)bad('order lost boxes');
  const dot=(p,v)=>p[0]*v[0]+p[1]*v[1]+p[2]*v[2];
  // screen outline of a box: convex hull of its 8 corners
  const hull=b=>{const p=[];for(const x of [b.x0,b.x1])for(const y of [b.y0,b.y1])for(const z of [b.z0,b.z1])p.push([dot([x,y,z],cam.r),dot([x,y,z],cam.u)]);
    p.sort((a,c)=>a[0]-c[0]||a[1]-c[1]);const cr=(o,a,c)=>(a[0]-o[0])*(c[1]-o[1])-(a[1]-o[1])*(c[0]-o[0]),L=[],U=[];
    for(const q of p){while(L.length>1&&cr(L[L.length-2],L[L.length-1],q)<=0)L.pop();L.push(q)}for(const q of p.slice().reverse()){while(U.length>1&&cr(U[U.length-2],U[U.length-1],q)<=0)U.pop();U.push(q)}return L.slice(0,-1).concat(U.slice(0,-1))};
  const H=boxes.map(hull);
  // two convex outlines overlap with real area if no edge of either separates them (with a small margin)
  const sep=(A,B)=>{for(const P of [A,B])for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],n=[c[1]-a[1],a[0]-c[0]],m=Math.hypot(...n);if(m<1e-12)continue;
      const pa=A.map(q=>(q[0]*n[0]+q[1]*n[1])/m),pb=B.map(q=>(q[0]*n[0]+q[1]*n[1])/m);if(Math.max(...pa)<=Math.min(...pb)+0.01||Math.max(...pb)<=Math.min(...pa)+0.01)return true}return false};
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];
    const v=[];for(let k=0;k<3;k++){if(a[hi[k]]<=b[lo[k]]+1e-6)v.push(cam.f[k]<0?'a':'b');if(b[hi[k]]<=a[lo[k]]+1e-6)v.push(cam.f[k]>0?'a':'b')}
    if(!v.length||sep(H[i],H[j]))continue;
    if(!v.every(x=>x===v[0])){bad('separating axes disagree on boxes that overlap on screen',a,b,yaw,pitch);continue}
    pairs++;const back=v[0]==='a'?a:b,front=v[0]==='a'?b:a;if(pos.get(back)>pos.get(front))bad('drawn in the wrong order',back,front,yaw,pitch)}
}
const capture=w=>{const orig=w.v3svg;w.__boxes=null;w.v3svg=(b,...r)=>{w.__boxes=b;return orig(b,...r)}};
const angles=()=>[[30,22],[-30,22],[0,0],[R(-75,75),R(0,50)],[R(-75,75),R(0,50)]];

// 1) the cabinet calculator: random cabinets, both styles, drawers
{const w=load('index.html','setMode(mode);\n}','globalThis.TT={one:(c,st)=>{style=st;cabs=[c];act=0;calc()}};setMode(mode);\n}'),d=w.document;capture(w);
  d.querySelector('#m-a').click();
  if(!d.querySelector('#v3 svg polygon'))bad('home: no 3D drawing');
  for(let it=0;it<60;it++){const type=pick(['base','base','wall','tall']),dr=type==='base'?pick([0,1,3,4]):0;
    const c={type,w:Math.round(R(12,36)*8)/8,h:type==='base'?34.5:type==='wall'?pick([30,36,42]):pick([84,90,96]),d:type==='wall'?12:24,s:dr>=2?0:Math.floor(R(0,4)),q:1,dr};
    w.TT.one(c,pick(['fl','ff']));const B=w.__boxes;if(!B||!B.length){bad('home: nothing drawn',c);continue}
    if(!B.some(b=>b.f))bad('home: no doors or fronts',c);
    angles().forEach(([y,p])=>checkOrder(w,B,y,p))}}
// 2) the door calculator: each door type, 1 or 2 doors
{const w=load('cabinet-door-calculator/index.html','/*hook*/','globalThis.TT={setTy};'),d=w.document;capture(w);
  for(let it=0;it<60;it++){d.querySelector('#w').value=String(Math.round(R(10,40)*4)/4);d.querySelector('#h').value=String(Math.round(R(10,40)*4)/4);d.querySelector('#n').value=pick(['auto','1','2']);
    w.TT.setTy(pick(['fo','po','in']));const B=w.__boxes;if(!B||!B.length){bad('doors: nothing drawn');continue}
    angles().forEach(([y,p])=>checkOrder(w,B,y,p))}}
// 3) the kitchen planner: random walls
{const w=load('kitchen-cabinet-calculator/index.html','/*hook*/','globalThis.TT={};'),d=w.document;capture(w);
  for(let it=0;it<20;it++){const set=(s,v)=>{const e=d.querySelector(s);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new w.Event('input',{bubbles:true}))};
    set('#ft',String(Math.floor(R(8,20))));set('#in',String(Math.floor(R(0,12))));set('#fridge',pick(['0','30','36']));set('#range',pick(['0','30','36']));
    set('#sink',pick(['0','30','36']));set('#dw',pick(['0','24']));set('#uh',pick(['0','30','36','42']));set('#win',Math.random()<.4);set('#lw',Math.random()<.7);set('#rw',Math.random()<.7);
    const B=w.__boxes;if(!B||!B.length){bad('kitchen: nothing drawn');continue}
    [[22,14],[-22,14],[R(-60,60),R(0,45)]].forEach(([y,p])=>checkOrder(w,B,y,p))}}
console.log(`3D views: ${views}, part pairs checked: ${pairs}, errors: ${errs}`);
if(errs)process.exit(1);
