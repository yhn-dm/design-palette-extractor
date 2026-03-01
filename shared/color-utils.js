function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(Number(v))));
  const toTwo = (v) => clamp(v).toString(16).padStart(2, '0');
  return '#' + toTwo(r) + toTwo(g) + toTwo(b);
}

function isSolidColor(r, g, b, a) {
  const alpha = Number(a);
  return !(alpha < 0.1 || isNaN(alpha));
}

function normalizeHexForDedup(hex) {
  if (!hex || typeof hex !== 'string' || !/^#[0-9a-fA-F]{3,6}$/.test(hex)) return hex || '';
  let r, g, b;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const step = 17;
  const round = (v) => Math.round(v / step) * step;
  return rgbToHex(round(r), round(g), round(b));
}
