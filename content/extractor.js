(function () {
  const DOM_NODE_CAP = 2000;
  const EXTRACTION_TIMEOUT_MS = 3000;

  function rgbToHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(Number(v))));
    const toTwo = (v) => clamp(v).toString(16).padStart(2, '0');
    return '#' + toTwo(r) + toTwo(g) + toTwo(b);
  }

  function normalizeHexForDedup(hex) {
    if (!hex || typeof hex !== 'string' || !/^#[0-9a-fA-F]{3,6}$/.test(hex)) return '';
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

  function parseComputedColor(value) {
    if (!value || typeof value !== 'string') return { ok: false };
    const v = value.trim();
    if (v === 'transparent' || v === 'rgba(0, 0, 0, 0)') return { ok: false };
    if (v.startsWith('linear-gradient') || v.startsWith('radial-gradient') || v.startsWith('url(')) return { ok: false };

    const rgb = /^rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(v);
    const rgba = /^rgba\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/i.exec(v);
    let r, g, b, a = 1;
    if (rgb) {
      r = parseInt(rgb[1], 10);
      g = parseInt(rgb[2], 10);
      b = parseInt(rgb[3], 10);
    } else if (rgba) {
      r = parseInt(rgba[1], 10);
      g = parseInt(rgba[2], 10);
      b = parseInt(rgba[3], 10);
      a = parseFloat(rgba[4], 10);
    } else {
      return { ok: false };
    }
    if (a < 0.1) return { ok: false };
    const hex = rgbToHex(r, g, b);
    return { hex, ok: true };
  }

  function collectColors() {
    const countByHex = new Map();
    const start = Date.now();
    let nodeCount = 0;
    let partial = false;

    const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'];
    const walk = (el) => {
      if (nodeCount >= DOM_NODE_CAP || (Date.now() - start) >= EXTRACTION_TIMEOUT_MS) {
        partial = true;
        return;
      }
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      nodeCount++;

      try {
        const style = window.getComputedStyle(el);
        for (const prop of props) {
          const parsed = parseComputedColor(style[prop]);
          if (!parsed.ok) continue;
          const key = normalizeHexForDedup(parsed.hex);
          if (!key) continue;
          countByHex.set(key, (countByHex.get(key) || 0) + 1);
        }
      } catch (_) {}

      if (nodeCount >= DOM_NODE_CAP || (Date.now() - start) >= EXTRACTION_TIMEOUT_MS) {
        partial = true;
        return;
      }
      for (let child = el.firstElementChild; child; child = child.nextElementSibling) {
        walk(child);
        if (partial) return;
      }
    };

    const root = document.body || document.documentElement;
    if (root) walk(root);

    const colors = Array.from(countByHex.entries())
      .map(([hex, count]) => ({ hex, count }))
      .sort((a, b) => b.count - a.count);

    return {
      url: document.location.href,
      colors,
      partial: partial || undefined
    };
  }

  return collectColors();
})();
