// Prepares someone's own picture for the themes: the picture itself, the dark blurred copy that shows
// through the glass, a thumbnail, and the colours the glass is mixed from. tools/scenes.py does the
// same for the pictures that come with the extension.
JST.own = async file => {
  const bmp = await createImageBitmap(file), { lum } = JST.color;
  const draw = (w, filter, bleed = 0) => {
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(bmp.height * w / bmp.width);
    const g = c.getContext('2d', { willReadFrequently: true }); if (filter) g.filter = filter;
    g.drawImage(bmp, -bleed, -bleed, c.width + bleed * 2, c.height + bleed * 2);
    return { c, g, px: () => g.getImageData(0, 0, c.width, c.height) };
  };
  const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2; return [d ? (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
  const rgb = (h, s, l) => [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });

  const soft = draw(320, 'blur(5px) saturate(1.5)', 12), img = soft.px(), d = img.data, all = [];
  for (let i = 0; i < d.length; i += 4) all.push([d[i], d[i + 1], d[i + 2]]);
  const top = all.map(c => [lum(c), c]).sort((a, b) => a[0] - b[0])[Math.floor(all.length * 0.995)][1];
  let k = 1; while (k > 0.05 && lum(top.map(v => v * k)) > 0.1) k -= 0.01;
  for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] *= k;
  soft.g.putImageData(img, 0, 0);

  // how bright it gets where the title sits, which decides how dark the shade there must be
  const part = draw(480, 'blur(2px)'), W = part.c.width, H = part.c.height, area = part.g.getImageData(W * 0.04, H * 0.1, W * 0.56, H * 0.26).data, spots = [];
  for (let i = 0; i < area.length; i += 4) spots.push([area[i], area[i + 1], area[i + 2]]);
  const hero = spots.map(c => [lum(c), c]).sort((a, b) => a[0] - b[0])[Math.floor(spots.length * 0.95)][1];

  // the hue that covers most of the picture tints the glass; the most vivid one becomes the accent
  const small = draw(64).px().data, mass = new Array(24).fill(0), vivid = new Array(24).fill(0);
  for (let i = 0; i < small.length; i += 4) { const [h, s, l] = hsl([small[i], small[i + 1], small[i + 2]]), b = Math.floor(h / 15) % 24; mass[b] += s * (1 - Math.abs(2 * l - 1)); vivid[b] += (s * (1 - Math.abs(2 * l - 1))) ** 3; }
  const peak = a => a.indexOf(Math.max(...a)) * 15 + 7, plain = Math.max(...mass) < small.length / 4 * 0.004;
  const accent = rgb(peak(vivid), plain ? 0.1 : 0.85, 0.76);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return {
    id, meta: { name: file.name.replace(/\.\w+$/, '').slice(0, 40), thumb: draw(480).c.toDataURL('image/webp', 0.74), tint: rgb(peak(mass), plain ? 0.08 : 0.5, 0.11), bright: top.map(v => Math.round(v * k)), hero, accent: '#' + accent.map(v => v.toString(16).padStart(2, '0')).join(''), pos: '50% 50%', motes: '' },
    data: { art: draw(Math.min(1920, bmp.width)).c.toDataURL('image/webp', 0.84), soft: soft.c.toDataURL('image/webp', 0.8) },
  };
};
