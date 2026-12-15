// Client helper for the shopping lists. AMZ_TAG is set by the page from the one config constant.
// Anchor attributes match src/components/Paid.astro. The link is appended after the item name so copy and tests still read the label.
function buyMeta(label) {
  const l = String(label).toLowerCase();
  if (l.includes('hinge')) {
    if (l.includes('inset')) return ['inset cabinet hinges', 'inset hinges'];
    if (l.includes('face frame')) return ['face frame cabinet hinges', 'face frame hinges'];
    return ['full overlay concealed cabinet hinges', 'cabinet hinges'];
  }
  if (l.includes('rear mounting bracket')) return ['undermount drawer slide rear mounting bracket', 'slide brackets'];
  if (l.includes('undermount')) return ['undermount drawer slides', 'drawer slides'];
  if (l.includes('slide')) return ['side mount drawer slides', 'drawer slides'];
  if (/\bpulls?\b/.test(l)) return ['cabinet pulls', 'cabinet pulls'];
  if (l.includes('shelf pin jig')) return ['shelf pin jig', 'shelf pin jig'];
  if (l.includes('shelf pin')) return ['5mm cabinet shelf pins', 'shelf pins'];
  if (l.includes('hardwood') && (l.includes('edge') || l.includes('strip'))) return ['3/4 x 1-1/2 poplar board', 'hardwood edge'];
  if (l.includes('edge banding')) return ['iron on edge banding', 'edge banding'];
  if (l.includes('1\u00d72') || l.includes('1x2')) return ['1x2 poplar board 8 ft', 'face frame lumber'];
  if (l.includes('drawer box')) {
    if (l.includes('5/8') || l.includes('19/32')) return ['5/8 plywood 4x8', 'plywood'];
    return ['1/2 birch plywood 4x8', 'plywood'];
  }
  if (l.includes('back') || l.includes('7/32') || l.includes('1/4')) return ['1/4 inch plywood 4x8', 'plywood'];
  if (l.includes('mdf')) return ['3/4 MDF 4x8 sheet', 'plywood'];
  if (l.includes('melamine')) return ['3/4 melamine board 4x8', 'plywood'];
  if (l.includes('baltic') || l.includes('18 mm')) return ['18mm baltic birch plywood', 'plywood'];
  if (l.includes('plywood')) {
    if (l.includes('5/8') || l.includes('19/32')) return ['5/8 plywood 4x8', 'plywood'];
    if (l.includes('1/2') || l.includes('15/32')) return ['1/2 plywood 4x8', 'plywood'];
    return ['3/4 birch plywood 4x8', 'plywood'];
  }
  return null;
}
function buyAffiliate(label) {
  const m = buyMeta(label);
  if (!m || typeof AMZ_TAG !== 'string' || !AMZ_TAG) return '';
  const href = 'https://www.amazon.com/s?k=' + encodeURIComponent(m[0]) + '&amp;tag=' + encodeURIComponent(AMZ_TAG);
  const item = String(m[1]).replace(/"/g, '');
  return '<a class="paid" data-item="' + item + '" href="' + href + '" rel="sponsored nofollow noopener" target="_blank">Check price</a>';
}
