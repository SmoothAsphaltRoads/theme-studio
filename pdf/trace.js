// Step 1 of reading a PDF: walks pdf.js's drawing list for one page and writes down every letter, line and
// picture with its place on the page. Coordinates are in points from the top left corner.
import { LETTERS } from './glyphs.js';

const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const boxOf = (m, [x0, y0, x1, y1]) => { const p = [at(m, x0, y0), at(m, x1, y0), at(m, x0, y1), at(m, x1, y1)], xs = p.map(q => q[0]), ys = p.map(q => q[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; };
const near = (a, b, d) => Math.abs(a - b) <= d;
const cut = (a, b) => (b ? { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) } : a);

/* ---------- letters that were drawn as shapes ---------- */
let table;
const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h; };
function letters() {
  if (table) return table;
  table = new Map();
  for (const row of LETTERS.trim().split('\n')) {
    const i = row.indexOf(':');
    table.set(parseInt(row.slice(0, i), 16), row.slice(i + 1).split('|').map(e => {
      const [code, style, ...n] = e.split(','), [w, l, b, r, t, ...mean] = n.map(Number);
      return { c: String.fromCodePoint(parseInt(code, 16)), style, w, l, b, h: t - b, ratio: (r - l) / (t - b), mean: mean.map(v => v / 1000) };
    }));
  }
  return table;
}
const drawn = {}; // stand-in fonts for them
const FACE = { r: {}, b: { bold: true }, i: { italic: true }, B: { bold: true, italic: true }, c: { cal: true }, d: {}, x: { big: true }, t: { mono: true }, s: {} };
const turnings = new Map(); // the smallest rotation of a ring of strokes
const settle = ring => { let r = turnings.get(ring); if (!r) { r = ring; for (let i = 1; i < ring.length; i++) { const t = ring.slice(i) + ring.slice(0, i); if (t < r) r = t; } turnings.set(ring, r); } return r; };
// Closing lines are spelled out and the starting point does not count, as in tools/glyphs.py
function letter(subs) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of subs) for (const [x, y] of s.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0, h = y1 - y0, eps = 0.0025 * Math.max(w, h), dots = [], seq = [];
  if (!(w > 0 && h > 0)) return null;
  for (const s of subs) {
    const a = s.pts[0], b = s.pts[s.pts.length - 1], shut = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < eps, ring = s.seq.replace(/[MZ]/g, '') + (shut ? '' : 'L');
    seq.push(settle(ring)); dots.push(...(shut && s.pts.length > 1 ? s.pts.slice(0, -1) : s.pts));
  }
  const key = seq.join('/'), all = (key.includes('C') || seq.join('').length > 4) && letters().get(hash(key)); // a plain box is a rule, not a sign
  if (!all) return null;
  let mx = 0, my = 0, both = 0;
  for (const [x, y] of dots) { const nx = (x - x0) / w, ny = (y1 - y) / h; mx += nx; my += ny; both += nx * ny; }
  const mean = [mx, my, both].map(v => v / dots.length);
  let best, least = 0.1;
  for (const e of all) { const d = Math.abs(mean[0] - e.mean[0]) + Math.abs(mean[1] - e.mean[1]) + Math.abs(mean[2] - e.mean[2]) + Math.abs(Math.log(w / h / e.ratio)) * (e.ratio > 6 || e.ratio < 0.16 ? 0.2 : 1); if (d < least) { least = d; best = e; } }
  if (!best) return null;
  const s = (best.ratio > 6 ? w / best.ratio : h) / best.h * 1000; // the height of a minus sign is too small to measure by
  return { c: best.c, x: x0 - best.l * s / 1000, y: (y0 + y1) / 2 + (best.b + best.h / 2) * s / 1000, w: best.w * s / 1000, s, f: drawn[best.style] ||= { id: 'drawn-' + best.style, name: 'MathJax', math: true, ...FACE[best.style] } };
}

/* ---------- fonts ---------- */
const MATH = /CMMI|CMSY|CMEX|CMBSY|MSAM|MSBM|EUFM|EURM|RSFS|(KaTeX|MathJax)_|^MathJax$|Cambria ?Math|XITSMath|STIX\w*Math|LMMath|LatinModernMath|Euclid\w*(Symbol|Extra|Math)|MT ?Extra|MTSY|MTMI|NewTXMI|NewPXMI|r?[tp]xmi|[tp]xsy|[tp]xex|MdSymbol|MnSymbol|Fourier-?Math|Libertin\w*Math|libertinust1math|bbm\d|bbold|dsrom|stmary|esint|zptmcm|HyhwpEQ|HancomEQN|^Symbol/i;
// apple: the file comes from Apple's PDF maker, which gives fonts an encoding of its own
export function face(o, id, apple) {
  const name = String(o?.name || '').replace(/^[A-Z]{6}\+/, '');
  const luc = name.match(/^nanum(?:gt|mj)([mb])[0-9a-f]{2}$/i); // Korean TeX splits its fonts by the first byte of the character
  return {
    id, name, matrix: o?.fontMatrix?.[0] || 0.001, vertical: !!o?.vertical, type3: !!o?.isType3Font,
    math: MATH.test(name), lm: !!apple && /^LM/.test(name), ex: /CMEX|KaTeX_Size|MathJax_Size/i.test(name), cal: /CMSY|CMBSY|[tp]xsy|RSFS|_Cal/i.test(name), bb: /MSBM|_AMS|[tp]xsyb|bbm\d|bbold|dsrom/i.test(name),
    bold: !!o?.bold || !!o?.black || (luc ? luc[1].toLowerCase() === 'b' : /bold|black|heavy|semibold|demi|CMBX|SSBX|CMBSY|CMMIB|[-,]bd|SFBX|LMRoman\w*-Bold|ecbx|cmb10|-Medi(Ital)?$/i.test(name)),
    italic: !!o?.italic || /ital|oblique|CMTI|CMSL|CMMI|CMBXTI|SFTI|SFSL|_Math-|ecti|[tp]xmi|HyhwpEQ/i.test(name) && !/HyhwpEQ$/i.test(name),
    mono: /mono(?!type)|courier|consol|CMTT|CMSLTT|CMITT|CMTCSC|typewriter|LMTT|LMMono|SFTT|ectt|inconsolata|lucida ?(console|sans ?typewriter)|nimbusmon|source ?code|fira ?code|txtt|menlo|andale|letter ?gothic|ocr|DejaVuSansMono|D2Coding|NanumGothicCoding/i.test(name),
    monoHint: !!o?.isMonospace, tex: apple && /^LM/.test(name) ? null : codesOf(name), apple: !!apple, symbol: /symbol|wingding|dingbat|webding|bullet/i.test(name),
  };
}

// TeX's fonts have their own order of characters. PDFs that leave the names out hand over the bare numbers.
const CODES = {
  OMS: '−·×∗÷⋄±∓⊕⊖⊗⊘⊙◯∘•≍≡⊆⊇≤≥⪯⪰∼≈⊂⊃≪≫≺≻←→↑↓↔↗↘≃⇐⇒⇑⇓⇔↖↙∝′∞∈∋△▽\u0338↦∀∃¬∅ℜℑ⊤⊥ℵABCDEFGHIJKLMNOPQRSTUVWXYZ∪∩⊎∧∨⊢⊣⌊⌋⌈⌉{}⟨⟩|∥↕⇕\\≀√∐∇∫⊔⊓⊑⊒§†‡¶♣♦♥♠',
  OML: 'ΓΔΘΛΞΠΣΥΦΨΩαβγδϵζηθικλμνξπρστυϕχψωεϑϖϱςφ↼↽⇀⇁‘’▹◃0123456789.,</>⋆∂ABCDEFGHIJKLMNOPQRSTUVWXYZ♭♮♯⌣⌢ℓabcdefghijklmnopqrstuvwxyzıȷ℘',
  OMX: '()[]⌊⌋⌈⌉{}⟨⟩|∥/\\()()[]⌊⌋⌈⌉{}⟨⟩/\\()[]⌊⌋⌈⌉{}⟨⟩/\\/\\⎛⎞⎡⎤⎣⎦⎢⎥⎧⎫⎩⎭⎨⎬⎪⏐⎝⎠⎜⎟⟨⟩⊔⊔∮∮⊙⊙⊕⊕⊗⊗∑∏∫⋃⋂⊎⋀⋁∑∏∫⋃⋂⊎⋀⋁∐∐ˆˆˆ˜˜˜[]⌊⌋⌈⌉{}√√√√√',
  OT1: { 0: 'Γ', 1: 'Δ', 2: 'Θ', 3: 'Λ', 4: 'Ξ', 5: 'Π', 6: 'Σ', 7: 'Υ', 8: 'Φ', 9: 'Ψ', 10: 'Ω', 11: 'ff', 12: 'fi', 13: 'fl', 14: 'ffi', 15: 'ffl', 16: 'ı', 17: 'ȷ', 34: '”', 39: '’', 60: '¡', 62: '¿', 92: '“', 96: '‘', 123: '–', 124: '—' },
  MSA: { 3: '□', 4: '■', 6: '◇', 7: '◆', 53: '≦', 54: '⩽', 61: '≧', 62: '⩾', 46: '≲', 38: '≳', 88: '✓' }, MSB: { 63: '∅', 45: '∤', 107: '𝕜' },
};
for (const k of ['OMS', 'OML', 'OMX']) CODES[k] = [...CODES[k]];
const codesOf = name => (/^CMB?SY|^r?[tp]xsy$|^MTSY|^LMMathSymbols/i.test(name) ? 'OMS' : /^CMM?IB?\d|^CMMI|^r?[tp]xmi|^MTMI|^New[TP]XMI|^LMMathItalic/i.test(name) ? 'OML' : /^CMEX|^r?[tp]xex$|^LMMathExtension/i.test(name) ? 'OMX' : /^MSAM/i.test(name) ? 'MSA' : /^MSBM/i.test(name) ? 'MSB' : /^CM(R|BX|TI|SL|SS\w*|CSC|B|BXTI)\d|^r[tp]x(r|b|i|sl|sc|bi)$/i.test(name) ? 'OT1' : null);
// The old Mac table has key symbols where TeX's fonts have signs: an apple at the place of ≤, the tab key at the place of ×
const KEYS = { 0xf8ff: 20, 0x21e5: 2, 0x21e4: 3, 0x2318: 17, 0x2713: 18, 0x25c6: 19 };
const T1 = ['–', '—', '', '', 'ı', 'ȷ', 'ff', 'fi', 'fl', 'ffi', 'ffl']; // places 21 to 31
const APPLE = { 'Æ': '≤', '≠': '−' }; // signs of Latin Modern as they are mislabelled there
function read(f, c) {
  const u = c.unicode || '', n = u.codePointAt(0);
  if (f.lm) { // Latin Modern: joined letters come without a name; their widths tell them apart
    const w = c.width * f.matrix; if (/MathSymbols/.test(f.name)) return APPLE[u] || u;
    if ((!u || n < 32) && /^LM(Roman|Sans)/.test(f.name)) return near(w, 0.571, 0.02) ? 'ff' : near(w, 0.82, 0.03) ? 'ffi' : u;
  }
  if (!f.tex) return f.type3 && n < 32 && n > 20 && T1[n - 21] || u; // old TeX files with drawn letters give bare numbers
  if (f.apple && f.tex === 'OML' && n > 32 && n < 127) return u;
  if (f.apple && KEYS[n] && /^OM[SL]$/.test(f.tex)) return CODES[f.tex][KEYS[n]];
  const bare = !u || n < 32 || n === 127 || n < 128 && n === c.originalCharCode && !(f.tex === 'OMX' ? false : /[A-Z]/.test(u));
  if (!bare) return u;
  return CODES[f.tex][u && n < 128 ? n : c.originalCharCode] || u;
}

/* ---------- the walk ---------- */
export function trace(list, OPS, fontOf, base) {
  const glyphs = [], turned = [], shapes = [], images = [], covers = []; let z = 0; // z: the order of painting
  const N = {}; for (const k in OPS) N[OPS[k]] = k;
  const PAINT = { fill: 'f', eoFill: 'f', stroke: 's', closeStroke: 's', fillStroke: 'b', eoFillStroke: 'b', closeFillStroke: 'b', closeEOFillStroke: 'b' };
  let g = { m: base, fill: '#000000', line: '#000000', lw: 1, clip: null, fa: 1, sa: 1, font: null, size: 0, dir: 1, cs: 0, ws: 0, hs: 1, lead: 0, rise: 0, mode: 0 };
  const stack = []; let tm = [1, 0, 0, 1, 0, 0], x = 0, y = 0, lx = 0, ly = 0, clipNext = false;
  const save = () => stack.push({ ...g }), restore = () => { if (stack.length) g = stack.pop(); };
  const colour = a => (a.length >= 3 ? '#' + a.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : String(a[0]));
  const move = (dx, dy) => { x = lx += dx; y = ly += dy; };

  function show(run) {
    const f = g.font;
    if (!f || !run) return;
    const M = mul(g.m, tm), up = Math.hypot(M[2], M[3]), across = Math.hypot(M[0], M[1]), s = g.size * up, hs = g.hs * g.dir;
    const flat = M[0] > 0 && Math.abs(M[1]) < 0.02 * Math.abs(M[0]) && g.dir > 0 && !f.vertical;
    let adv = 0;
    for (const c of run) {
      if (typeof c === 'number') { adv -= c * g.size / 1000; continue; }
      if (!c) continue;
      const w = c.width * g.size * f.matrix, [px, py] = at(M, x + adv * hs, y + g.rise);
      const text = read(f, c), seen = g.mode !== 3 && g.mode !== 7 && (!g.clip || (px + w * across > g.clip.x0 - 1 && px < g.clip.x1 + 1 && py > g.clip.y0 - 1 && py - s * 0.7 < g.clip.y1 + 1));
      if (seen && s > 0.5) (flat ? glyphs : turned).push({ c: text, x: px, y: py, w: w * across * g.hs, s, f, sp: !(f.tex && text.trim()) && (c.isSpace || !text.trim() && !/[\0-\x1f]/.test(text)), col: g.fill, z: ++z, lost: !text || /[\0-\x08\x0e-\x1f\ufffd]/.test(text) });
      adv += w + ((c.isSpace ? g.ws : 0) + g.cs) * g.dir;
    }
    x += adv * hs;
  }

  function path(op, data, box) {
    const d = data?.[0], kind = PAINT[N[op]];
    if (clipNext && box) { g.clip = cut(boxOf(g.m, box), g.clip); clipNext = false; }
    if (!d || !kind || !d.length) return;
    // split into strokes of the pen; plain boxes and lines count one by one, anything else as a whole
    const subs = []; let sub = null, count = 0;
    for (let i = 0; i < d.length;) {
      const o = d[i];
      if (o === 0) { subs.push(sub = { seq: '', pts: [] }); }
      const step = [3, 3, 7, 5, 1][o];
      if (step === undefined) return;
      if (sub) { sub.seq += 'MLCCZ'[o]; if (step > 1) sub.pts.push(at(g.m, d[i + step - 2], d[i + step - 1])); }
      count++; i += step;
    }
    const lw = g.lw * Math.sqrt(Math.abs(g.m[0] * g.m[3] - g.m[1] * g.m[2])), pts = subs.flatMap(s => s.pts);
    const found = count > 3 && count < 400 && letter(subs);
    // a dot this large is the bullet of a list, not a full stop
    if (found && found.s > 3 && found.s < (/[.·⋅∙•∘]/.test(found.c) ? 22 : 60)) { glyphs.push({ ...found, sp: false, col: kind === 's' ? g.line : g.fill, shape: true, z: ++z }); return; }
    const put = (ps, curved) => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [px, py] of ps) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
      const b = cut({ x0, y0, x1, y1 }, g.clip);
      if (b.x1 < b.x0 - 0.01 || b.y1 < b.y0 - 0.01) return;
      const box = !curved && ps.length >= 4 && ps.length <= 6 && ps.every(([px, py]) => (Math.abs(px - x0) < 0.4 || Math.abs(px - x1) < 0.4) && (Math.abs(py - y0) < 0.4 || Math.abs(py - y1) < 0.4));
      shapes.push({ ...b, kind, lw, fill: kind === 's' ? null : g.fill, line: kind === 'f' ? null : g.line, rect: box, straight: !curved && (box || ps.length === 2), alpha: kind === 's' ? g.sa : g.fa, n: ps.length, z: ++z });
      if (box && kind !== 's' && g.fa > 0.98 && /^#f[a-f\d]f[a-f\d]f[a-f\d]$/.test(g.fill) && b.x1 - b.x0 > 4 && b.y1 - b.y0 > 4) covers.push(shapes[shapes.length - 1]);
    };
    if (subs.every(s => !s.seq.includes('C') && s.pts.length <= 6)) for (const s of subs) { if (s.pts.length > 1) put(s.pts, false); }
    else put(pts, true);
  }
  // a rule or box painted as a picture of one pixel, the way older TeX tools do it
  const solid = () => { const b = cut(boxOf(g.m, [0, 0, 1, 1]), g.clip); if (b.x1 > b.x0 && b.y1 > b.y0) shapes.push({ ...b, kind: 'f', lw: 0, fill: g.fill, line: null, rect: true, straight: true, alpha: g.fa, n: 4, z: ++z }); };
  const image = (m = g.m) => { const b = cut(boxOf(m, [0, 0, 1, 1]), g.clip); if (b.x1 - b.x0 > 0.5 && b.y1 - b.y0 > 0.5) images.push({ ...b, z: ++z }); };

  list.fnArray.forEach((fn, i) => {
    const a = list.argsArray[i] || [];
    switch (N[fn]) {
      case 'save': save(); break;
      case 'restore': restore(); break;
      case 'transform': g.m = mul(g.m, a); break;
      case 'paintFormXObjectBegin': save(); if (a[0]) g.m = mul(g.m, a[0]); if (a[1]) g.clip = cut(boxOf(g.m, a[1]), g.clip); break;
      case 'paintFormXObjectEnd': restore(); break;
      case 'beginGroup': save(); if (a[0]?.matrix) g.m = mul(g.m, a[0].matrix); break;
      case 'endGroup': case 'endAnnotation': restore(); break;
      case 'beginAnnotation': // [id, rect, transform, matrix]: notes start afresh from the page
        save(); g = { ...g, m: base, clip: a[1] ? boxOf(base, a[1]) : null, fill: '#000000', line: '#000000', lw: 1, fa: 1, sa: 1, cs: 0, ws: 0, hs: 1, rise: 0, mode: 0 };
        for (const m of [a[2], a[3]]) if (m?.length === 6) g.m = mul(g.m, m);
        break;
      case 'setFillRGBColor': g.fill = colour(a); break;
      case 'setStrokeRGBColor': g.line = colour(a); break;
      case 'setFillTransparent': g.fill = 'none'; break;
      case 'setStrokeTransparent': g.line = 'none'; break;
      case 'setFillColorN': g.fill = 'pattern'; break;
      case 'setLineWidth': g.lw = a[0]; break;
      case 'setGState': for (const [k, v] of a[0] || []) { if (k === 'LW') g.lw = v; if (k === 'ca') g.fa = v; if (k === 'CA') g.sa = v; if (k === 'Font') { g.font = fontOf(v[0]); g.size = v[1]; } } break;
      case 'clip': case 'eoClip': clipNext = true; break;
      case 'constructPath': path(...a); break;
      case 'endPath': clipNext = false; break;
      case 'beginText': tm = [1, 0, 0, 1, 0, 0]; x = y = lx = ly = 0; break;
      case 'setFont': g.font = fontOf(a[0]); g.dir = a[1] < 0 ? -1 : 1; g.size = Math.abs(a[1]); break;
      case 'setTextMatrix': tm = [...(a.length === 6 ? a : a[0])]; x = y = lx = ly = 0; break;
      case 'moveText': move(a[0], a[1]); break;
      case 'setLeadingMoveText': g.lead = a[1]; move(a[0], a[1]); break;
      case 'setLeading': g.lead = -a[0]; break;
      case 'nextLine': move(0, g.lead); break;
      case 'setCharSpacing': g.cs = a[0]; break;
      case 'setWordSpacing': g.ws = a[0]; break;
      case 'setHScale': g.hs = a[0] / 100; break;
      case 'setTextRise': g.rise = a[0]; break;
      case 'setTextRenderingMode': g.mode = a[0]; break;
      case 'showText': case 'showSpacedText': show(a[0]); break;
      case 'nextLineShowText': move(0, g.lead); show(a[0]); break;
      case 'paintImageXObject': case 'paintInlineImageXObject': case 'paintImageMaskXObject': image(); break;
      case 'paintSolidColorImageMask': solid(); break;
      case 'paintImageXObjectRepeat': case 'paintImageMaskXObjectRepeat': case 'paintInlineImageXObjectGroup': case 'paintImageMaskXObjectGroup': case 'shadingFill': if (g.clip) images.push({ ...g.clip, z: ++z }); break;
    }
  });
  // what a white box was later painted over cannot be seen
  const seen = o => { const x = o.w === undefined ? (o.x0 + o.x1) / 2 : o.x + o.w / 2, y = o.w === undefined ? (o.y0 + o.y1) / 2 : o.y - o.s * 0.3; return !covers.some(c => c.z > o.z && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1); };
  return covers.length ? { glyphs: glyphs.filter(seen), turned: turned.filter(seen), shapes: shapes.filter(seen), images: images.filter(seen) } : { glyphs, turned, shapes, images };
}
