// Drawer box math. All sizes in inches. The page converts for metric display.
// Opening width is the clear space between the cabinet sides (or the face-frame opening).
// Opening height is the drawer space. Cabinet depth is the inside depth available for the slide.
//
// Side-mount ball-bearing slides: 1/2 in each side, 1 in total. Box height = opening height − 1 in,
// rounded down to 1/4 in. Sides default to 1/2 in Baltic birch (figured at 1/2 in).
// Undermount: 3/8 in total width clearance. Blum-style boxes use 5/8 in sides. Height = opening − 13/16 in,
// rounded down to 1/4 in.
//
// Slide length: longest standard slide that fits the cabinet depth with spare room
// (side-mount: length + 1/2 in; undermount: Blum minimum inside depth).
//
// Simple joinery: butt joints, glued and screwed (pocket screws). Sides run the full box depth.
// Front and back fit between the sides. A 1/4 in bottom sits in a 1/4 in deep groove, 1/2 in up
// from the bottom edge. The back is shorter so the bottom can slide in from the back.
// Advanced rabbet: 1/4 in rabbets in the sides, so the front and back are 1/2 in longer than the inside width.
const DR_SIDE_LENS = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28];
const DR_UNDER_LENS = [9, 12, 15, 18, 21];
const DR_UNDER_MIN = { 9: 10.46875, 12: 12.90625, 15: 15.90625, 18: 18.90625, 21: 21.9375 };
const DR_T = { half: 0.5, five8: 0.625 };
const DR_BOTTOM = { quarter: 0.25, half: 0.5 };
const DR_GROOVE = 0.25;
const DR_GROOVE_UP = 0.5;

function drawerSlideLen(depth, slide) {
  if (slide === 'under') {
    const ok = DR_UNDER_LENS.filter(L => DR_UNDER_MIN[L] <= depth + 1e-9);
    return ok.length ? ok[ok.length - 1] : 0;
  }
  const ok = DR_SIDE_LENS.filter(L => L + 0.5 <= depth + 1e-9);
  return ok.length ? ok[ok.length - 1] : 0;
}

function drawerBox(o) {
  const errors = [];
  const W = o.openingW, H = o.openingH, D = o.depth;
  const slide = o.slide === 'under' ? 'under' : 'side';
  const thickKey = o.thick === 'five8' || o.thick === 0.625 ? 'five8' : 'half';
  const T = DR_T[thickKey];
  const bottomKey = o.bottom === 'half' ? 'half' : 'quarter';
  const Bt = DR_BOTTOM[bottomKey];
  const joinery = o.joinery === 'rabbet' ? 'rabbet' : 'butt';
  if (!(W > 0 && H > 0 && D > 0)) return { errors: ['Enter the opening width, opening height and cabinet depth.'], parts: [] };
  const clearW = slide === 'under' ? 0.375 : 1;
  const clearH = slide === 'under' ? 13 / 16 : 1;
  const boxW = W - clearW;
  const boxH = Math.floor((H - clearH) * 4 + 1e-9) / 4;
  const Ls = drawerSlideLen(D, slide);
  if (!Ls) errors.push('The cabinet is too shallow for a standard drawer slide. Make it deeper.');
  if (boxW - 2 * T < 3) errors.push('The opening is too narrow for a drawer box.');
  if (boxH < 2.5) errors.push('The opening is too short for a drawer box.');
  const inner = boxW - 2 * T;
  const rabbet = joinery === 'rabbet' ? 0.25 : 0;
  const frontL = inner + 2 * rabbet;
  const backH = boxH - Bt;
  const bottomW = inner + 2 * DR_GROOVE;
  const bottomD = Ls - T + DR_GROOVE;
  const parts = [
    { id: 'A', name: 'Drawer side', q: 2, l: Ls, w: boxH, note: 'full box depth; 1/4 × 1/4 groove 1/2 in up from the bottom edge' },
    { id: 'B', name: 'Drawer box front', q: 1, l: frontL, w: boxH, note: joinery === 'rabbet' ? 'fits 1/4 in rabbets in the sides; same groove' : 'fits between the sides; same groove' },
    { id: 'C', name: 'Drawer box back', q: 1, l: frontL, w: backH, note: 'sits on top of the bottom so the bottom can slide in' },
    { id: 'D', name: 'Drawer bottom', q: 1, l: bottomW, w: bottomD, note: bottomKey === 'half' ? '1/2 in plywood, in the grooves' : '1/4 in plywood, slides in from the back' },
  ];
  parts.forEach(p => { if (!(p.l > 0.5 && p.w > 0.5)) errors.push(p.name + ' comes out too small. Check the sizes.'); });
  return {
    errors, parts, slide, thickKey, T, bottomKey, Bt, joinery,
    openingW: W, openingH: H, depth: D,
    boxW, boxH, boxD: Ls, slideLen: Ls,
    clearW, clearH, inner, groove: DR_GROOVE, grooveUp: DR_GROOVE_UP,
    material: thickKey === 'five8' ? '5/8 in plywood' : '1/2 in Baltic birch plywood',
    bottomName: bottomKey === 'half' ? '1/2 in plywood' : '1/4 in plywood',
  };
}
