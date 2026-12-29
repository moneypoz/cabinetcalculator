// Cabinet filler strip math. All sizes in inches. Display rounds imperial to 1/16 in.
// leftover = wall width − sum of cabinet widths.
// one-side: one filler takes the leftover.
// both-sides: leftover splits evenly, one filler at each wall.
// corner: leftover is the clearance for handles, doors, drawers or an appliance beside a corner.
// Wall fillers: 1-1/2 to 3 in. Under 1 in is too narrow to scribe cleanly.
// Over 3 in at a wall, a wider cabinet or an extra cabinet usually looks better.
// Corner fillers with drawers or pulls typically need 3 to 3-1/2 in so perpendicular
// doors and drawers clear adjacent hardware. 1-1/2 in only clears doors without handles.
// Over 6 in at a corner, a wider cabinet or a blind-corner adjustment usually looks better.
// Next to a range or fridge, leave 4-1/2 to 6 in depending on door swing.
const FILL_MIN = 1;
const FILL_STD_LO = 1.5;
const FILL_STD_HI = 3;
const FILL_CORNER_LO = 3;
const FILL_CORNER_MAX = 6;
const FILL_APPLIANCE_LO = 4.5;
const FILL_STOCK_W = 3;
const FILL_STOCK_LENS = [30, 36, 42, 84, 96];

function fillerStock(n, height) {
  if (!(n > 0) || !(height > 0)) return { stockLen: 36, stockQty: 0, splice: false, per: 0 };
  if (height > 96 + 1e-9) {
    return { stockLen: 96, stockQty: n, splice: true, per: 1 };
  }
  let best = null;
  FILL_STOCK_LENS.forEach(L => {
    if (L + 1e-9 < height) return;
    const per = Math.max(1, Math.floor((L + 1e-9) / height));
    const qty = Math.ceil(n / per);
    if (!best || qty < best.stockQty || (qty === best.stockQty && L < best.stockLen)) {
      best = { stockLen: L, stockQty: qty, splice: false, per };
    }
  });
  return best || { stockLen: 96, stockQty: n, splice: true, per: 1 };
}

function fillerPlan(o) {
  const errors = [];
  const wall = o.wall, cabs = o.cabinets;
  const place = o.place === 'both' || o.place === 'corner' ? o.place : 'one';
  const height = o.height > 0 ? o.height : 36;
  if (!(wall > 0)) errors.push('Enter the wall or space width.');
  if (!(cabs >= 0) || !isFinite(cabs)) errors.push('Enter the total cabinet width.');
  if (errors.length) return { errors, fillers: [], leftover: 0 };
  const leftover = wall - cabs;
  if (leftover < -1e-9) {
    return { errors: ['The cabinets are wider than the wall. Make a cabinet smaller or leave one out.'], fillers: [], leftover, place, wall, cabinets: cabs };
  }
  let fillers = [];
  if (leftover < 1 / 32) fillers = [];
  else if (place === 'both') fillers = [leftover / 2, leftover / 2];
  else fillers = [leftover];
  const warnings = [];
  fillers.forEach((w, i) => {
    const which = fillers.length > 1 ? (i === 0 ? 'left' : 'right') : (place === 'corner' ? 'corner' : 'wall');
    if (place === 'corner') {
      if (w + 1e-9 < FILL_MIN) warnings.push('The corner filler is only ' + w + ' in, under 1 in. It is hard to scribe and can look like a gap.');
      else if (w + 1e-9 < FILL_CORNER_LO) warnings.push('The corner filler is ' + w + ' in. Corner fillers with drawers or pulls usually need 3 to 3-1/2 in so perpendicular doors and drawers clear the handles. 1-1/2 in only clears doors without conflicting handles or drawers.');
      else if (w > FILL_CORNER_MAX + 1e-9) warnings.push('The corner filler is ' + w + ' in, over 6 in. A wider cabinet or a blind-corner adjustment usually looks better than a very wide corner filler.');
    } else {
      if (w + 1e-9 < FILL_MIN) warnings.push('The ' + which + ' filler is only ' + w + ' in, under 1 in. It is hard to scribe and can look like a gap. Make a cabinet 3 in smaller, or use a wider cabinet if the leftover is large.');
      else if (w > FILL_STD_HI + 1e-9) warnings.push('The ' + which + ' filler is ' + w + ' in, over 3 in. A wider cabinet or an extra cabinet usually looks better than a wide filler.');
      else if (w + 1e-9 < FILL_STD_LO) warnings.push('The ' + which + ' filler is ' + w + ' in. 1-1/2 to 3 in is the usual range so a door can open without hitting the wall.');
    }
  });
  if (o.checkSwing && leftover >= 0) {
    if (place === 'corner' && fillers.some(w => w + 1e-9 < FILL_CORNER_LO)) {
      warnings.push('Door or handle swing: leave about 3 to 3-1/2 in at a corner so drawers and doors clear the handles. Next to a range or fridge, 4-1/2 to 6 in is safer.');
    } else if (place !== 'corner' && fillers.some(w => w + 1e-9 < FILL_STD_LO)) {
      warnings.push('Door or handle swing: leave about 1-1/2 to 3 in at a wall or beside an appliance so the door can open and drawers can come out.');
    } else if (place === 'corner' && fillers.some(w => w + 1e-9 < FILL_APPLIANCE_LO)) {
      warnings.push('Next to a range or fridge, leave 4-1/2 to 6 in depending on door swing so the appliance door can open and drawers can come out.');
    }
  }
  const stock = fillerStock(fillers.length, height);
  const stockW = fillers.some(w => w > FILL_STOCK_W + 1e-9) ? Math.ceil(Math.max(...fillers) * 2) / 2 : FILL_STOCK_W;
  const spliceNote = stock.splice
    ? 'This cabinet is taller than a 96 in filler strip. Use a custom or spliced strip.'
    : (stock.per > 1 ? 'Two shorter fillers can be cut from one longer strip.' : '');
  return {
    errors, warnings, fillers, leftover, place, wall, cabinets: cabs, height,
    stockW, stockLen: stock.stockLen, stockQty: stock.stockQty, splice: stock.splice, spliceNote,
    stock: stockW + ' in × ' + stock.stockLen + ' in filler strip',
    scribe: 'Walls are rarely plumb. Rip the filler a little wider than the widest gap. Hold it flush with the cabinet face, pushed against the wall, and set a compass to how far it overlaps the cabinet edge at the tightest spot. Ride the wall to mark the line, cut or plane to it, then sand. A filler a hair wide is easier to fit than one that is short.',
  };
}

function fillerSum(list) {
  return (list || []).reduce((t, n) => t + (Number(n) || 0), 0);
}
