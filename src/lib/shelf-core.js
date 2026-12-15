// Shelf spacing, 32 mm pin holes and sag.
// Even spacing means equal clear openings: above the top shelf, between shelves, and under the bottom shelf.
// gap = (interior height − shelves × thickness) / (shelves + 1)
// The bottom of shelf i (1 = lowest) is i × gap + (i − 1) × thickness, measured from the inside bottom.
// The shelf sits on the pin, so the pin-hole center is at the bottom of the shelf.
//
// 32 mm system, for adjustable shelf pins (Festool LR 32 guide; the same spacing Blum and other
// European hardware use): 5 mm holes, 32 mm on center. Front row 37 mm from the front edge,
// rear row 37 mm from the back edge. The column here starts 32 mm up from the inside bottom
// and steps 32 mm, for shelf pins only (drawer-slide setbacks are a separate layout).
//
// Sag is the Wood Handbook uniform-load, simple-support beam formula:
//   δ = 5 w L^4 / (384 E I),  I = depth × thickness^3 / 12,  w = pounds per inch of span.
// Stiffness E is the low end of Wood Handbook Chapter 12, Table 12-1 (panel products), and the
// white-oak clear-wood value in that same table. Using the low end warns sooner.
//   plywood 1.01×10^6 psi, MDF 0.52×10^6, particleboard 0.40×10^6, white oak 1.78×10^6.
// 3/4 plywood is figured at 23/32 in and 1/2 at 15/32, because stiffness changes with the cube of thickness.
// The limit is 0.02 in of sag per foot of span (WoodBin Sagulator): the eye notices about 0.03 in per foot,
// and a shelf keeps sagging under a steady load, so 0.02 leaves room. This is initial sag, not a guarantee.
// Face grain must run the length of the shelf. These spans are for an even load on pins at each end.
const MM = 25.4;
const PITCH_MM = 32;
const SETBACK_MM = 37;
const HOLE_MM = 5;
const MATERIALS = {
  ply34: { id: 'ply34', name: '3/4 plywood', t: 23 / 32, E: 1.01e6, kind: 'ply' },
  ply12: { id: 'ply12', name: '1/2 plywood', t: 15 / 32, E: 1.01e6, kind: 'ply' },
  mdf: { id: 'mdf', name: '3/4 MDF', t: 0.75, E: 0.52e6, kind: 'mdf' },
  chip: { id: 'chip', name: '3/4 particleboard or melamine', t: 0.75, E: 0.40e6, kind: 'chip' },
  oak: { id: 'oak', name: '3/4 white oak', t: 0.75, E: 1.78e6, kind: 'oak' },
};
const LOADS = {
  light: { id: 'light', name: 'Light', lbPerFt: 10 },
  kitchen: { id: 'kitchen', name: 'Kitchen', lbPerFt: 20 },
  books: { id: 'books', name: 'Books', lbPerFt: 40 },
};
function sagAmount(span, depth, thickness, E, lbPerFt) {
  const w = lbPerFt / 12;
  const I = depth * thickness * thickness * thickness / 12;
  const delta = 5 * w * Math.pow(span, 4) / (384 * E * I);
  const limit = 0.02 * (span / 12);
  return { delta, limit, I, ok: delta <= limit + 1e-9 };
}
// Published check: 3/4 in (exactly 0.75) plywood, E = 1,000,000 psi, 11.25 in deep, 20 lb/ft, 36 in span.
// δ = 0.09216 in, limit = 0.06 in. Same beam formula ThePlywood.com checks against AWC Design Aid 6.
function sagPublished36() {
  return sagAmount(36, 11.25, 0.75, 1e6, 20);
}
function evenShelves(H, n, T) {
  if (!(H > 0) || !(T > 0) || !Number.isInteger(n) || n < 0) return { error: 'Enter a height, a shelf count and a thickness.' };
  if (n === 0) return { gap: H, shelves: [] };
  if (n * T >= H - 1e-9) return { error: 'Those shelves are thicker than the opening.' };
  const gap = (H - n * T) / (n + 1);
  const shelves = [];
  for (let i = 1; i <= n; i++) {
    const bottom = i * gap + (i - 1) * T;
    shelves.push({ i, bottom, top: bottom + T });
  }
  return { gap, shelves };
}
function systemHoles(H, T) {
  const pitch = PITCH_MM / MM;
  const holes = [];
  for (let k = 1; ; k++) {
    const y = k * pitch;
    if (y + T > H + 1e-9) break;
    holes.push({ k, y });
    if (k > 500) break;
  }
  return holes;
}
// Nearest free hole, ties go to the lower hole. Shelves are assigned lowest first.
function snapShelves(shelves, holes) {
  const used = new Set();
  const out = [];
  for (const s of shelves) {
    let best = null, bestD = Infinity;
    for (const h of holes) {
      if (used.has(h.k)) continue;
      const d = Math.abs(h.y - s.bottom);
      if (d < bestD - 1e-12 || (Math.abs(d - bestD) <= 1e-12 && best && h.y < best.y)) { best = h; bestD = d; }
    }
    if (!best) return { error: 'Not enough 32 mm holes for that many shelves. Use a taller opening or fewer shelves.' };
    used.add(best.k);
    out.push({ i: s.i, bottom: s.bottom, top: s.top, hole: best.y, k: best.k });
  }
  return { shelves: out };
}
function planShelves(o) {
  const mat = MATERIALS[o.material];
  const load = LOADS[o.load];
  if (!mat || !load) return { error: 'Pick a material and a load.' };
  if (!(o.span > 0) || !(o.depth > 0)) return { error: 'Enter the shelf length and depth.' };
  const n = Math.round(o.n);
  const spaced = evenShelves(o.H, n, mat.t);
  if (spaced.error) return { error: spaced.error };
  const sag = sagAmount(o.span, o.depth, mat.t, mat.E, load.lbPerFt);
  const holes = systemHoles(o.H, mat.t);
  let shelves = spaced.shelves.map(s => ({ i: s.i, bottom: s.bottom, top: s.top, hole: s.bottom, k: null }));
  let snapError = '';
  if (o.system32 && n > 0) {
    const snapped = snapShelves(spaced.shelves, holes);
    if (snapped.error) snapError = snapped.error;
    else shelves = snapped.shelves;
  }
  const setback = SETBACK_MM / MM;
  const messages = [];
  if (!sag.ok) messages.push('sag');
  if (mat.kind === 'ply' && mat.t > 0.7 && o.span > 36) messages.push('divider');
  else if (mat.kind === 'ply' && mat.t > 0.7 && o.span > 32) messages.push('edge');
  return {
    gap: spaced.gap,
    shelves,
    holes,
    sag,
    mat,
    load,
    span: o.span,
    depth: o.depth,
    pins: 4 * n,
    setback,
    rowsClose: o.depth <= setback * 2 + 1e-9,
    messages,
    snapError,
    system32: !!o.system32,
  };
}
