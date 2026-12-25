// QOJ's scripts colour names, scores and times one by one, for white paper; DMOJ's score cells do too. Each coloured element gets the hue
// of its colour as an attribute, and css/page.css picks a shade of it that reads on the theme.
JST.hue = (() => {
  const pen = document.createElement('canvas').getContext('2d'), seen = new Map();
  // 0 to 345 in steps of 15, or "ink" for black and "grey"; also for words such as "red"
  function of(color) {
    if (!seen.has(color)) {
      pen.fillStyle = '#000'; pen.fillStyle = color;
      const [r, g, b] = JST.color.parse(/^#/.test(pen.fillStyle) ? pen.fillStyle : '#000000').map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
      const x = 1.978 * l - 2.4286 * m + 0.4506 * s, y = 0.0259 * l + 0.7828 * m - 0.8087 * s;
      seen.set(color, Math.hypot(x, y) > 0.035 ? String(Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) / 15) % 24 * 15) : l > 0.5 ? 'grey' : 'ink');
    }
    return seen.get(color);
  }
  function mark(e) {
    const c = e.style?.color || (e.tagName === 'FONT' && e.color);
    if (!c || /^(inherit|currentcolor|transparent|var)/i.test(c)) return e.removeAttribute('data-jst-hue');
    if (e.closest('pre, svg, .CodeMirror, .ace_editor, .MathJax_SVG, .MathJax, .btn, .contest-tag')) return;
    const h = of(c); if (e.getAttribute('data-jst-hue') !== h) e.setAttribute('data-jst-hue', h);
  }
  const all = root => { if (root.nodeType === 1) { if (root.matches('[style], font')) mark(root); root.querySelectorAll('[style*="color"], font[color]').forEach(mark); } };
  let on = null;
  // Names in a table arrive, and change, long after the page has loaded
  function follow(root) {
    if (on === root) return;
    on = root; all(root);
    new MutationObserver(list => { for (const m of list) if (m.type === 'attributes') mark(m.target); else m.addedNodes.forEach(all); }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'color'] });
  }
  return { follow, of };
})();
