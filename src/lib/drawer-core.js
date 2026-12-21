// Drawer box math. All sizes in inches. The page converts for metric display.
// Opening width is the clear space between the cabinet sides (or the face-frame opening).
// Opening height is the drawer space. Cabinet depth is the inside depth available for the slide.
//
// Side-mount ball-bearing slides (Accuride 3832 type): 1/2 in each side, 1 in total
// (1-1/16 in gives a touch of breathing room). Box height = opening height − 1 in,
// rounded down to 1/4 in.
// Undermount (Blum Tandem 563H / 563F): inside box width = opening − 42 mm (1-21/32 in).
// Outside box width = inside width + 2 × side thickness. Blum fits 1/2 to 5/8 in
// (12–16 mm) sides. 3/4 in sides need the bottom edges rabbeted and are blocked here.
// Minimum inside width is 170 mm (6-11/16 in). Box height = opening − 13/16 in,
// rounded down to 1/4 in.
//
// Plywood thickness matches cabinet-core.js: 1/2 in is 15/32 actual, 5/8 in is 19/32 actual,
// 3/4 in is 23/32 actual. Nominal 1/2 in is about 13 mm; nominal 5/8 in is about 16 mm.
//
// Slide length: longest standard slide that fits the cabinet depth with spare room
// (side-mount: length + 1/2 in; undermount: Blum minimum inside depth).
//
// Simple joinery: butt joints, glued and screwed (pocket screws). Sides run the full box depth.
// Front and back fit between the sides. The bottom sits in a groove 1/2 in up from the
// bottom edge, with 1/16 in play so it is not tight. The back is shorter by the recess
// plus the bottom thickness so the bottom can slide in from the back.
// Advanced rabbet: 1/4 in rabbets in the sides, so the front and back are 1/2 in longer than the inside width.
const DR_SIDE_LENS = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28];
const DR_UNDER_LENS = [9, 12, 15, 18, 21];
const DR_UNDER_MIN = { 9: 10.46875, 12: 12.90625, 15: 15.90625, 18: 18.90625, 21: 21.9375 };
const DR_MM = 25.4;
const DR_UNDER_DEDUCT = 42 / DR_MM;
const DR_UNDER_MIN_INSIDE = 170 / DR_MM;
const DR_T = { half: 0.46875, five8: 0.59375, three4: 0.71875 };
const DR_T_NOM = { half: 0.5, five8: 0.625, three4: 0.75 };
const DR_BOTTOM = { quarter: 0.25, half: 0.5 };
const DR_GROOVE_D = 0.25;
const DR_GROOVE_UP = 0.5;
const DR_GROOVE_PLAY = 1 / 16;
const DR_SIDE_CLEAR = 1;

function drawerSlideLen(depth, slide) {
  if (slide === 'under') {
    const ok = DR_UNDER_LENS.filter(L => DR_UNDER_MIN[L] <= depth + 1e-9);
    return ok.length ? ok[ok.length - 1] : 0;
  }
  const ok = DR_SIDE_LENS.filter(L => L + 0.5 <= depth + 1e-9);
  return ok.length ? ok[ok.length - 1] : 0;
}

function drawerThickKey(thick) {
  if (thick === 'three4' || thick === 0.75 || thick === 0.71875) return 'three4';
  if (thick === 'five8' || thick === 0.625 || thick === 0.59375) return 'five8';
  return 'half';
}

function drawerBox(o) {
  const errors = [];
  const warnings = [];
  const W = o.openingW, H = o.openingH, D = o.depth;
  const slide = o.slide === 'under' ? 'under' : 'side';
  const thickKey = drawerThickKey(o.thick);
  const T = DR_T[thickKey];
  const bottomKey = o.bottom === 'half' ? 'half' : 'quarter';
  const Bt = DR_BOTTOM[bottomKey];
  const joinery = o.joinery === 'rabbet' ? 'rabbet' : 'butt';
  const grooveW = Bt;
  const grooveD = DR_GROOVE_D;
  const grooveUp = DR_GROOVE_UP;
  if (!(W > 0 && H > 0 && D > 0)) return { errors: ['Enter the opening width, opening height and cabinet depth.'], warnings, parts: [] };
  if (slide === 'under' && thickKey === 'three4') {
    errors.push('Standard undermount slides need 1/2 to 5/8 in (12–16 mm) sides. 3/4 in (19 mm) sides have to be rabbeted along the bottom edges. Pick 1/2 or 5/8 in, or use side-mount slides.');
  }
  const insideW = slide === 'under' ? W - DR_UNDER_DEDUCT : W - DR_SIDE_CLEAR - 2 * T;
  const boxW = slide === 'under' ? insideW + 2 * T : W - DR_SIDE_CLEAR;
  const clearW = W - boxW;
  const clearH = slide === 'under' ? 13 / 16 : 1;
  const boxH = Math.floor((H - clearH) * 4 + 1e-9) / 4;
  const Ls = drawerSlideLen(D, slide);
  if (!Ls) errors.push('The cabinet is too shallow for a standard drawer slide. Make it deeper.');
  if (slide === 'under' && insideW + 1e-9 < DR_UNDER_MIN_INSIDE) {
    errors.push('Blum undermount slides need an inside drawer width of at least 6-11/16 in (170 mm). This opening is too narrow.');
  }
  if (boxW - 2 * T < 3) errors.push('The opening is too narrow for a drawer box.');
  if (boxH < 2.5) errors.push('The opening is too short for a drawer box.');
  const inner = boxW - 2 * T;
  const rabbet = joinery === 'rabbet' ? 0.25 : 0;
  const frontL = inner + 2 * rabbet;
  const backH = boxH - (grooveUp + Bt);
  const bottomW = inner + 2 * grooveD - DR_GROOVE_PLAY;
  const bottomD = Ls - T + grooveD - DR_GROOVE_PLAY;
  const grooveNote = (bottomKey === 'half' ? '1/2 × 1/4 groove' : '1/4 × 1/4 groove') + ' 1/2 in up from the bottom edge';
  const parts = [
    { id: 'A', name: 'Drawer side', q: 2, l: Ls, w: boxH, note: 'full box depth; ' + grooveNote },
    { id: 'B', name: 'Drawer box front', q: 1, l: frontL, w: boxH, note: joinery === 'rabbet' ? 'fits 1/4 in rabbets in the sides; same groove' : 'fits between the sides; same groove' },
    { id: 'C', name: 'Drawer box back', q: 1, l: frontL, w: backH, note: 'sits on top of the bottom so the bottom can slide in' + (slide === 'under' ? '; notch the rear at least 1-3/8 in and drill the hook holes' : '') },
    { id: 'D', name: 'Drawer bottom', q: 1, l: bottomW, w: bottomD, note: (bottomKey === 'half' ? '1/2 in plywood' : '1/4 in plywood') + ', 1/16 in play in the groove, slides in from the back' },
  ];
  parts.forEach(p => { if (!(p.l > 0.5 && p.w > 0.5)) errors.push(p.name + ' comes out too small. Check the sizes.'); });
  const material = thickKey === 'three4' ? '3/4 in plywood (23/32 actual)' : thickKey === 'five8' ? '5/8 in plywood (19/32 actual, about 16 mm)' : '1/2 in plywood (15/32 actual, about 13 mm)';
  return {
    errors, warnings, parts, slide, thickKey, T, nomT: DR_T_NOM[thickKey], bottomKey, Bt, joinery,
    openingW: W, openingH: H, depth: D,
    boxW, boxH, boxD: Ls, slideLen: Ls, insideW,
    clearW, clearH, inner, groove: grooveW, grooveD, grooveUp, groovePlay: DR_GROOVE_PLAY,
    material,
    bottomName: bottomKey === 'half' ? '1/2 in plywood' : '1/4 in plywood',
  };
}
