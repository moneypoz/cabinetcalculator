// Hand-worked examples: every expected number below was worked out by hand from the construction rules
// (3/4 plywood = 23/32 actual, 1/4 back = 7/32, 4 in toe kick, 1/16 edge gaps, Blum hinge guidance), not by running the code.
// If one of these fails, the calculator changed a real size. Run: npm run build && npm test
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const load=(file,from,to)=>{const html=fs.readFileSync(path.join(__dirname,'../dist',file),'utf8');if(!html.includes(from))throw new Error('test hook not found in '+file);
  return new JSDOM(html.replace(from,to),{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.ResizeObserver=class{observe(){}};Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return 800}});Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return 300}})}}).window};
const mw=load('index.html','setMode(mode);\n}','globalThis.TT={parts,hinges,setC:v=>{cabs=v},calc,setMode};setMode(mode);\n}');
const dw=load('cabinet-door-calculator/index.html','/*hook*/','globalThis.TT={doors};');
const kw=load('kitchen-cabinet-calculator/index.html','/*hook*/','globalThis.TT={reset:o=>{st={...st,...o};items=suggest(st);calc()},items:()=>items,job:o=>job({...st,...o},items)};');
let errs=0,n=0;const bad=(...a)=>{errs++;console.log('ERR',...a.map(x=>typeof x==='object'?JSON.stringify(x):x))};
const near=(a,b)=>Math.abs(a-b)<1e-9;
const S={t:0.71875,bt:0.21875,mdf:false,SL:96,SW:48,k:0.125,toe:4,extra:10,doors:true,grain:true,style:'fl'};
// [name, cabinet, style, expected parts {name:[qty,length,width]}, total hinges]
const cases=[
  ['30 base frameless',{type:'base',w:30,h:34.5,d:24,s:1},'fl',{Side:[2,34.5,23.78125],Bottom:[1,28.5625,23.78125],'Top strip':[2,28.5625,4],Shelf:[1,28.5,22.78125],'Toe kick':[1,28.5625,4],Back:[1,30.5,30],Door:[2,30.375,14.875]},4],
  ['24 base frameless (one wide door gets a 3rd hinge)',{type:'base',w:24,h:34.5,d:24,s:1},'fl',{Side:[2,34.5,23.78125],Bottom:[1,22.5625,23.78125],Back:[1,30.5,24],Door:[1,30.375,23.875]},3],
  ['15 base frameless',{type:'base',w:15,h:34.5,d:24,s:1},'fl',{Bottom:[1,13.5625,23.78125],Door:[1,30.375,14.875]},2],
  ['30x30 wall frameless',{type:'wall',w:30,h:30,d:12,s:2},'fl',{Side:[2,30,11.78125],Bottom:[1,28.5625,11.78125],Top:[1,28.5625,11.78125],Shelf:[2,28.5,10.78125],Back:[1,30,30],Door:[2,29.875,14.875]},4],
  ['36x36 wall (doors over 900 mm get 3 hinges)',{type:'wall',w:36,h:36,d:12,s:2},'fl',{Door:[2,35.875,17.875]},6],
  // tall: lower door = base door (34-1/2 - 4 - 1/8 = 30-3/8); upper = 80 - 30-1/2 - 1/8 = 49-3/8. Hinges: lower 2 +1 wide = 3, upper 3 (over 900 mm) +1 wide = 4
  ['24x84 tall frameless',{type:'tall',w:24,h:84,d:24,s:4},'fl',{Side:[2,84,23.78125],Bottom:[1,22.5625,23.78125],Top:[1,22.5625,23.78125],'Hanging rail':[1,22.5625,4],'Fixed shelf':[1,22.5625,23.78125],Shelf:[4,22.5,22.78125],'Toe kick':[1,22.5625,4],Back:[1,80,24],Door:[1,30.375,23.875],'Upper door':[1,49.375,23.875]},7],
  // face frame tall: lower opening 34-1/2 - 4 - 3 = 27-1/2, door 28-1/2 (same as the base); upper opening 84 - 1-1/2 - 34-1/2 = 48, door 49. Width: 24 - 3 + 1 = 22 (under 600 mm, no extra hinge): 2 + 3 hinges
  ['24x84 tall face frame',{type:'tall',w:24,h:84,d:24,s:4},'ff',{'Face frame rail':[3,21,1.5],Door:[1,28.5,22],'Upper door':[1,49,22]},5],
  // wall cabinets: two hanging rails, 28-9/16 × 4; the 12 in over-fridge cabinet only has room for one
  ['30x30 wall rails',{type:'wall',w:30,h:30,d:12,s:2},'fl',{'Hanging rail':[2,28.5625,4]},4],
  ['36x12 over-fridge wall',{type:'wall',w:36,h:12,d:12,s:0},'fl',{'Hanging rail':[1,34.5625,4],Door:[2,11.875,17.875]},4],
  ['36 base face frame',{type:'base',w:36,h:34.5,d:24,s:1},'ff',{Side:[2,34.5,23.03125],Bottom:[1,34.5625,23.03125],Shelf:[1,34.5,22.03125],'Toe kick':[1,34.5625,4],Back:[1,30.5,36],'Face frame stile':[2,30.5,1.5],'Face frame rail':[2,33,1.5],Door:[2,28.5,16.9375]},4],
  ['18 base face frame',{type:'base',w:18,h:34.5,d:24,s:1},'ff',{'Face frame rail':[2,15,1.5],Door:[1,28.5,16]},2],
  ['30x30 wall face frame',{type:'wall',w:30,h:30,d:12,s:2},'ff',{Side:[2,30,11.03125],'Face frame stile':[2,30,1.5],'Face frame rail':[2,27,1.5],Door:[2,28,13.9375]},4],
];
// DRAWERS, worked by hand. 30 in base, 34-1/2 high, 4 in toe kick: box height Hb = 30-1/2, inside width 30 - 2 × 23/32 = 28-9/16,
// inside depth 24 - 7/32 = 23-25/32 (frameless) or 24 - 3/4 - 7/32 = 23-1/32 (face frame).
// Frameless fronts: 30-1/2 - 1/8 = 30-3/8 of front; top front 6; a 3-stack splits (30-3/8 - 6 - 2 × 1/8) / 2 = 12-1/16.
// Side-mount: box 28-9/16 - 1 = 27-9/16 wide, front and back 27-9/16 - 2 × 15/32 = 26-5/8, bottom 26-5/8 + 2 × 1/4 - 1/16 = 27-1/16 wide,
// slide 22 (22 + 1/2 fits 23-25/32; 24 does not), bottom 22 - 15/32 + 1/4 - 1/16 = 21-23/32 long.
// Heights: bottom drawer space from the floor (4 + 23/32) to the 2nd front (4-1/16 + 12-1/16 + 1/8 = 16-1/4) = 11-17/32, less 1 = 10-1/2;
// middle 16-1/4 to 28-7/16 = 12-3/16, less 1 = 11-3/16 -> 11; top 28-7/16 to under the top (34-1/2 - 23/32 = 33-25/32) = 5-11/32 -> 4-1/4.
const dcases=[
  ['30 base, 3 drawers, frameless, side-mount',{type:'base',w:30,h:34.5,d:24,s:1,dr:3},{style:'fl',slide:'side'},
    [['Drawer front',2,29.875,12.0625],['Top drawer front',1,29.875,6],['Drawer side',2,22,10.5],['Drawer side',2,22,11],['Drawer side',2,22,4.25],
     ['Drawer box front',1,26.625,11],['Drawer box back',1,26.625,10.25],['Drawer bottom',3,27.0625,21.71875]],{h:0,pulls:3,pins:0,slides:3,Ls:22},['Shelf','Door']],
  // drawer over doors: door 30-3/8 - 6 - 1/8 = 24-1/4 tall (2 hinges each, under 900 mm), 14-7/8 wide; one 4-1/4 box; shelf stays
  ['30 base, drawer over doors, frameless',{type:'base',w:30,h:34.5,d:24,s:1,dr:1},{style:'fl',slide:'side'},
    [['Door',2,24.25,14.875],['Drawer front',1,29.875,6],['Drawer side',2,22,4.25],['Shelf',1,28.5,22.78125]],{h:4,pulls:3,pins:4,slides:1,Ls:22},['Top drawer front']],
  // face frame 4-stack: inside the frame 30-1/2 - 3 - 3 × 1-1/2 = 23; top opening 5, the rest (23 - 5) / 3 = 6; fronts +1 = 7 and 6, 30 - 2 = 28 wide.
  // 5 rails. Spacer strips (23/32) each side: opening 30 - 4 × 23/32 = 27-1/8, box 26-1/8, front 26-1/8 - 15/16 = 25-3/16. Boxes 6 - 1 = 5, top 4. Slide 22.
  ['30 base, 4 drawers, face frame, side-mount',{type:'base',w:30,h:34.5,d:24,s:1,dr:4},{style:'ff',slide:'side'},
    [['Face frame rail',5,27,1.5],['Drawer front',3,28,7],['Top drawer front',1,28,6],['Drawer side',6,22,5],['Drawer side',2,22,4],['Drawer box front',3,25.1875,5],['Slide spacer',8,23.03125,3]],{h:0,pulls:4,pins:0,slides:4,Ls:22},[]],
  // face frame undermount: opening 27, inside box width 27 - 42 mm = 25.346457; box height 5 - 13/16 -> 4; slide 21 (needs 21-15/16, have 23-1/32);
  // bottom 25.346457 + 7/16 wide, 21 - 19/32 + 3/16 = 20-19/32 long. Door: opening 30-1/2 - 3 - 5 - 1-1/2 = 21, door 22 × (28 - 1/8)/2 = 13-15/16.
  ['30 base, drawer over doors, face frame, undermount',{type:'base',w:30,h:34.5,d:24,s:1,dr:1},{style:'ff',slide:'under'},
    [['Door',2,22,13.9375],['Drawer front',1,28,6],['Drawer side',2,21,4],['Drawer box front',1,27-42/25.4,4],['Drawer box back',1,27-42/25.4,3.25],['Drawer bottom',1,27-42/25.4+0.4375,20.59375]],{h:4,pulls:3,pins:4,slides:1,Ls:21,brackets:1},['Slide spacer']],
  // frameless undermount: inside 28-9/16 - 42 mm; heights 11-17/32 - 13/16 -> 10-1/2, 12-3/16 - 13/16 -> 11-1/4, 5-11/32 - 13/16 -> 4-1/2
  ['30 base, 3 drawers, frameless, undermount',{type:'base',w:30,h:34.5,d:24,s:1,dr:3},{style:'fl',slide:'under'},
    [['Drawer side',2,21,10.5],['Drawer side',2,21,11.25],['Drawer side',2,21,4.5],['Drawer box front',1,28.5625-42/25.4,4.5]],{h:0,pulls:3,pins:0,slides:3,Ls:21},[]],
  // 12 in deep: inside 11-25/32, so a 10 in side-mount slide (10-1/2 fits) and a 9 in undermount (needs 10-15/32)
  ['12 deep base with drawer, side-mount',{type:'base',w:18,h:34.5,d:12,s:1,dr:1},{style:'fl',slide:'side'},[['Drawer side',2,10,4.25]],{slides:1,Ls:10},[]],
  ['12 deep base with drawer, undermount',{type:'base',w:18,h:34.5,d:12,s:1,dr:1},{style:'fl',slide:'under'},[['Drawer side',2,9,4.5]],{slides:1,Ls:9},[]],
];
for(const [nm,c,o,want,hw,none] of dcases){const r=mw.TT.parts(c,{...S,...o});n++;
  for(const [k,q,l,w] of want){const p=r.P.find(p=>p.name===k&&near(p.l,l)&&near(p.w,w));if(!p||p.q!==q)bad(nm,k,'want',[q,l,w],'got',r.P.filter(p=>p.name===k).map(p=>[p.q,p.l,p.w]))}
  for(const k of none)if(r.P.some(p=>p.name===k))bad(nm,'should have no',k);
  for(const k of ['h','pulls','pins'])if(hw[k]!==undefined&&r.hw[k]!==hw[k])bad(nm,k,'want',hw[k],'got',r.hw[k]);
  const sl=Object.entries(r.hw.slides);if(sl.length!==1||sl[0][1]!==hw.slides||!sl[0][0].startsWith(hw.Ls+' in'))bad(nm,'slides',sl);
  if((r.hw.brackets||0)!==(hw.brackets||0))bad(nm,'brackets',r.hw.brackets)}
// a 9 in deep base has no room for any slide: warn, no drawer box
{const r=mw.TT.parts({type:'base',w:18,h:34.5,d:9,s:1,dr:1},S);n++;if(!r.D.warn.length||r.P.some(p=>p.name==='Drawer side'))bad('9 deep drawer warning')}
for(const [nm,c,style,want,hw] of cases){const r=mw.TT.parts(c,{...S,style});n++;
  for(const [k,[q,l,w]] of Object.entries(want)){const p=r.P.find(p=>p.name===k);if(!p||p.q!==q||!near(p.l,l)||!near(p.w,w))bad(nm,k,'want',[q,l,w],'got',p&&[p.q,p.l,p.w])}
  if(r.hw.h!==hw)bad(nm,'hinges want',hw,'got',r.hw.h)}
// notch: 4 x 3 frameless, 4 x 2-1/4 face frame (kick 3 in behind the frame)
if(!mw.TT.parts(cases[0][1],S).P[0].note.includes('4 × 3 notch'))bad('frameless notch');
if(!mw.TT.parts(cases[0][1],{...S,style:'ff'}).P[0].note.includes('4 × 2 1/4 notch'))bad('face frame notch');
// hinge chart edges (Blum: 900 / 1600 / 2000 mm tall, +1 over 600 mm wide). Narrow doors so weight does not decide.
const H=(h,w)=>mw.TT.hinges(h,w,S);
for(const [h,w,want] of [[35.43,10,2],[35.44,10,3],[62.99,8,3],[63,8,4],[78.74,6,4],[78.75,6,5],[20,23.62,2],[20,23.63,3]])if(H(h,w)!==want)bad('hinge chart',h,w,H(h,w),'want',want);
// weight: 30 x 23 door of 3/4 plywood is 4.4 kg (2 hinges); the same door in 18 mm Baltic birch (680 kg/m3) is 5.4 kg; 34 x 23.5 Baltic birch is 6.3 kg (3)
if(H(30,23)!==2||mw.TT.hinges(30,23,{...S,t:0.708661})!==2||mw.TT.hinges(34,23.5,{...S,t:0.708661})!==3||mw.TT.hinges(34,23.5,S)!==2)bad('door weight rule');
// whole-page checks: warnings for doors wider than 650 mm and face frame parts longer than 8 ft
const page=(cabs,mode='a')=>{mw.TT.setMode(mode);mw.TT.setC(cabs);mw.TT.calc();return mw.document.querySelector('#warn').textContent};
if(page([{type:'base',w:30,h:34.5,d:24,s:1,q:1}],'s'))bad('30 base should have no warning');
if(!/25-1\/2/.test(page([{type:'base',w:60,h:34.5,d:24,s:1,q:1}])))bad('60 in base needs a wide door warning');
// face frame floor sits 1-1/2 - 23/32 = 25/32 (shown 13/16) above the notch, flush with the rail top
if(!/flush with the top of the frame's bottom rail, 13\/16 in up/.test(mw.TT.parts(cases[0][1],{...S,style:'ff'}).P.find(p=>p.name==='Bottom').note))bad('face frame floor note');
// a 42 in base has 40-1/2 in shelves: too long. A 36 in base (34-1/2) gets the hardwood strip note, no warning
if(!/sag/.test(page([{type:'base',w:42,h:34.5,d:24,s:1,q:1}],'s')))bad('42 in base needs a shelf sag warning');
if(page([{type:'base',w:36,h:34.5,d:24,s:1,q:1}],'s'))bad('36 base should have no warning');
if(!/hardwood strip/.test(mw.TT.parts({type:'base',w:36,h:34.5,d:24,s:1},S).P.find(p=>p.name==='Shelf').note))bad('36 base shelf note');
// a 96 in tall side uses the whole 8 ft sheet: warn. 90 in is fine
if(!/full length of the sheet/.test(page([{type:'tall',w:24,h:96,d:24,s:4,q:1}],'s')))bad('96 tall needs a sheet length warning');
if(page([{type:'tall',w:24,h:90,d:24,s:4,q:1}],'s'))bad('90 tall should have no warning');
mw.TT.setMode('s');
// door page, worked by hand
const D=dw.TT.doors;
for(const [o,want] of [
  [{ty:'fo',w:30,h:30.5,n:'auto',r:1/16},[2,14.875,30.375]],[{ty:'fo',w:18,h:30.5,n:'auto',r:1/16},[1,17.875,30.375]],
  [{ty:'po',w:15,h:27.5,n:'auto',ov:0.5},[1,16,28.5]],[{ty:'po',w:33,h:27.5,n:'auto',ov:0.5},[2,16.9375,28.5]],
  [{ty:'in',w:15,h:27.5,n:'auto',g:1/16},[1,14.875,27.375]],[{ty:'in',w:33,h:27.5,n:'auto',g:1/16},[2,16.40625,27.375]],
]){const r=D(o);n++;if(r.n!==want[0]||!near(r.dw,want[1])||!near(r.dh,want[2]))bad('door page',o,r,'want',want)}
// kitchen: 10 ft wall, no appliances = 30, 30, 30, 27 + 1-1/2 fillers; with 36 sink + 24 dishwasher = 27 and 30
const K=kw.TT,lay=()=>K.items().map(t=>t.k+t.w).join(' ');
K.reset({len:120,fridge:0,range:0,sink:0,dw:0,lw:true,rw:true,uh:30});if(lay()!=='base30 base30 base30 base27')bad('10 ft wall',lay());
K.reset({len:120,sink:36,dw:24});if(lay()!=='base27 sink36 dw24 base30')bad('10 ft wall with sink',lay());
// over-fridge cabinet bottom sits at 72 in (54 in + 30 in uppers = 84 in top, minus 12 in)
for(const [uh,h] of [[30,12],[36,18],[42,24]]){K.reset({len:168,fridge:36,range:30,sink:36,dw:24,uh});const c=K.job({}).cabs.find(c=>c.role==='Over fridge');n++;if(!c||c.h!==h||54+uh-c.h!==72)bad('over fridge',uh,c)}
// range squeezed between fridge and sink with no counter: must warn
K.reset({len:129,fridge:36,range:30,sink:36,dw:24,uh:30});const kwarn=kw.document.querySelector('#warn').textContent;
if(!/NKBA/.test(kwarn))bad('range landing warning missing',lay(),kwarn);if(!/end panel/.test(kwarn))bad('dishwasher end warning missing');
K.reset({len:168});if(kw.document.querySelector('#warn').textContent)bad('default kitchen warns');
// default kitchen: bases get a drawer over the doors, the 36 in sink base a 6 in false front (35-7/8 wide) and no drawer box
{const j=K.job({}),sink=j.cabs.find(c=>c.role==='Sink base'),r=mw.TT.parts(sink,j.S);n++;
  if(!r.P.some(p=>p.name==='False front'&&near(p.l,35.875)&&near(p.w,6))||r.P.some(p=>p.name==='Drawer side'))bad('sink false front',r.P.map(p=>p.name));
  if(!j.cabs.filter(c=>c.role==='Base').every(c=>c.dr===(c.w>=12?1:0)))bad('kitchen bases should have a drawer');
  if(!/side-mount/.test(kw.document.querySelector('#buy').textContent))bad('kitchen buy list has no slides')}
K.reset({len:168,fronts:0});{const j=K.job({fronts:0});if(j.cabs.some(c=>c.dr))bad('doors only kitchen has drawers')}
K.reset({len:168,fronts:1});
// simple layout: shopping list shows first, cut list and diagrams wait behind "Show details"; Simple mode offers no drawer types
{const d=mw.document;mw.TT.setMode('s');n++;
  if(d.querySelector('#det').open||!d.querySelector('#diagrams').hidden)bad('details should start closed');
  if(!d.querySelector('#cl tbody tr'))bad('cut list must still be built while closed');
  if([...d.querySelectorAll('#ty0 option')].map(o=>o.value).join()!=='base,wall,tall')bad('simple mode types');
  mw.TT.setMode('a');if(![...d.querySelectorAll('#ty0 option')].some(o=>o.value==='base3'))bad('advanced mode needs drawer types');
  mw.TT.setMode('s');d.querySelector('#det').open=true;d.querySelector('#det').dispatchEvent(new mw.Event('toggle'));if(d.querySelector('#diagrams').hidden)bad('opening details shows the cutting diagram');
  const k=kw.document;if(k.querySelector('#det').open||k.querySelector('#opts').open||!k.querySelector('#diagrams').hidden)bad('kitchen details and options should start closed')}
console.log(`hand-worked checks: ${n}, errors: ${errs}`);process.exitCode=errs?1:0;
