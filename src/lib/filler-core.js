// Cabinet filler strip math. All sizes in inches. Display rounds imperial to 1/16 in.
// leftover = wall width − sum of cabinet widths.
// one-side: one filler takes the leftover.
// both-sides: leftover splits evenly, one filler at each wall.
// corner: leftover is the clearance for handles, doors or an appliance beside a corner.
// Standard filler guidance is 1-1/2 to 3 in. Under 1 in is too narrow to scribe cleanly.
// Over 3 in, a wider cabinet or an extra cabinet usually looks better.
const FILL_MIN = 1;
const FILL_STD_LO = 1.5;
const FILL_STD_HI = 3;
const FILL_STOCK_W = 3;
const FILL_STOCK_LENS = [30, 36, 42];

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
    if (w + 1e-9 < FILL_MIN) warnings.push('The ' + which + ' filler is only ' + w + ' in, under 1 in. It is hard to scribe and can look like a gap. Make a cabinet 3 in smaller, or use a wider cabinet if the leftover is large.');
    else if (w > FILL_STD_HI + 1e-9) warnings.push('The ' + which + ' filler is ' + w + ' in, over 3 in. A wider cabinet or an extra cabinet usually looks better than a wide filler.');
    else if (w + 1e-9 < FILL_STD_LO) warnings.push('The ' + which + ' filler is ' + w + ' in. 1-1/2 to 3 in is the usual range so a door can open without hitting the wall.');
  });
  if (o.checkSwing && fillers.some(w => w + 1e-9 < FILL_STD_LO) && leftover >= 0) {
    warnings.push('Door or handle swing: leave about 1-1/2 to 3 in at a wall or beside an appliance so the door can open and drawers can come out.');
  }
  const stockLen = FILL_STOCK_LENS.find(L => L + 1e-9 >= height) || 42;
  const stockW = fillers.some(w => w > FILL_STOCK_W + 1e-9) ? Math.ceil(Math.max(...fillers) * 2) / 2 : FILL_STOCK_W;
  return {
    errors, warnings, fillers, leftover, place, wall, cabinets: cabs, height,
    stockW, stockLen, stock: stockW + ' in × ' + stockLen + ' in filler strip',
    scribe: 'Walls are rarely plumb. Hold the filler against the wall, set a compass or scribe to the widest gap, and mark the wall line. Cut or plane to the line, then sand. A filler a hair wide is easier to fit than one that is short.',
  };
}

function fillerSum(list) {
  return (list || []).reduce((t, n) => t + (Number(n) || 0), 0);
}
