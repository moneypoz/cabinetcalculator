// Imperial / metric display. Internal math stays in inches.
// Preference is stored in localStorage as cc-units = "in" | "mm". Default is inches.
const CC_MM = 25.4;
const CC_UNIT_KEY = 'cc-units';
function ccReadUnit() {
  try { return localStorage.getItem(CC_UNIT_KEY) === 'mm' ? 'mm' : 'in'; } catch (e) { return 'in'; }
}
let CC_UNIT = ccReadUnit();
function ccIsMm() { return CC_UNIT === 'mm'; }
function ccSetUnit(u) {
  CC_UNIT = u === 'mm' ? 'mm' : 'in';
  try { localStorage.setItem(CC_UNIT_KEY, CC_UNIT); } catch (e) {}
  if (typeof document !== 'undefined' && document.documentElement) document.documentElement.dataset.units = CC_UNIT;
}
function ccToMm(inches) { return inches * CC_MM; }
function ccToIn(mm) { return mm / CC_MM; }
function ccFmtMm(inches) {
  if (!isFinite(inches)) return '–';
  const mm = inches * CC_MM;
  const r = Math.round(mm * 10) / 10;
  return Math.abs(r - Math.round(r)) < 1e-9 ? String(Math.round(r)) : r.toFixed(1);
}
function ccFrIn(x) {
  if (!isFinite(x)) return '–';
  const n = Math.round(x * 16);
  let w = Math.floor(n / 16), r = n - w * 16;
  if (!r) return String(w);
  let d = 16;
  while (r % 2 === 0) { r /= 2; d /= 2; }
  return (w ? w + ' ' : '') + r + '/' + d;
}
function ccDim(inches) { return ccIsMm() ? ccFmtMm(inches) : ccFrIn(inches); }
function ccUnitName() { return ccIsMm() ? 'mm' : 'in'; }
function ccDimU(inches) { return ccDim(inches) + ' ' + ccUnitName(); }
function uSuf() { return ccIsMm() ? ' mm' : ' in'; }
function fru(x) { return (typeof fr === 'function' ? fr(x) : ccDim(x)) + uSuf(); }
function ccFeet(inches) {
  if (ccIsMm()) {
    const m = inches * CC_MM / 1000;
    const r = Math.round(m * 1000) / 1000;
    return (Math.abs(r - Math.round(r)) < 1e-9 ? String(Math.round(r)) : String(r)) + ' m';
  }
  const f = Math.floor(inches / 12 + 1e-9), i = inches - f * 12;
  return ((f ? f + ' ft ' : '') + (i > 1e-9 || !f ? ccFrIn(i) + ' in' : '')).trim();
}
function ccSheetLabel(SL, SW) {
  if (ccIsMm()) {
    if (SL === 96 && SW === 48) return '1220×2440 mm';
    if (SL === 120 && SW === 48) return '1220×3050 mm';
    if (SL === 60 && SW === 60) return '1525×1525 mm';
    if (SL === 97 && SW === 49) return '1245×2464 mm';
    return ccFmtMm(SW) + '×' + ccFmtMm(SL) + ' mm';
  }
  if (SL === 96 && SW === 48) return '4×8 ft';
  if (SL === 120 && SW === 48) return '4×10 ft';
  if (SL === 60 && SW === 60) return '5×5 ft';
  if (SL === 97 && SW === 49) return '49×97 in';
  return SW + '×' + SL + ' in';
}
function ccShowIn(inches) {
  if (!isFinite(inches)) return '';
  if (!ccIsMm()) return String(inches);
  const mm = inches * CC_MM;
  const r = Math.round(mm * 10) / 10;
  return Math.abs(r - Math.round(r)) < 1e-9 ? String(Math.round(r)) : String(r);
}
function ccReadIn(el, fallback) {
  if (!el) return fallback;
  const v = parseFloat(el.value);
  if (!isFinite(v)) return fallback;
  return ccIsMm() ? v / CC_MM : v;
}
function ccStep(inchStep) {
  if (!ccIsMm()) return inchStep;
  if (inchStep >= 1) return 1;
  return 0.1;
}
function ccSyncToggle() {
  const inn = document.getElementById('u-in'), mm = document.getElementById('u-mm');
  if (inn) inn.setAttribute('aria-pressed', ccIsMm() ? 'false' : 'true');
  if (mm) mm.setAttribute('aria-pressed', ccIsMm() ? 'true' : 'false');
  document.querySelectorAll('[data-unit]').forEach(el => { el.textContent = ccUnitName(); });
  document.querySelectorAll('[data-unit-in]').forEach(el => {
    const inches = parseFloat(el.getAttribute('data-unit-in'));
    if (!isFinite(inches)) return;
    el.textContent = ccIsMm() ? ccFmtMm(inches) + ' mm' : (el.getAttribute('data-unit-in-label') || (ccFrIn(inches) + ' in'));
  });
}
function ccMountUnits(onChange) {
  ccSetUnit(ccReadUnit());
  ccSyncToggle();
  const inn = document.getElementById('u-in'), mm = document.getElementById('u-mm');
  const go = u => {
    if ((u === 'mm') === ccIsMm()) return;
    ccSetUnit(u);
    ccSyncToggle();
    if (typeof onChange === 'function') onChange(CC_UNIT);
  };
  if (inn) inn.addEventListener('click', () => go('in'));
  if (mm) mm.addEventListener('click', () => go('mm'));
}
