// Step 2 of reading a PDF: turns letters, lines and pictures into a statement in reading order.
//
// Blocks:  { t: 'h', l: 2|3, x }   { t: 'p', x, c: centred }   { t: 'list', o: numbered, items: [{ n, b: blocks }] }   { t: 'pre', s }
//          { t: 'table', head, plain, rows: [[{ b: blocks, cs, rs }]], send: the pairs of a dialogue }   { t: 'io', pairs: [{ in, out, note }] }   { t: 'fig', page, box, side }
// Inline text x is a list of [text, style]; style letters: b bold, i italic, c code, m maths, k script letters, ^ raised, _ lowered.

/* ---------- small helpers ---------- */
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const near = (a, b, d) => Math.abs(a - b) <= d;
const uniq = (vals, d) => { const out = []; for (const v of [...vals].sort((a, b) => a - b)) { const last = out[out.length - 1]; if (last && v - last.v <= d) { last.v = (last.v * last.n + v) / (last.n + 1); last.n++; } else out.push({ v, n: 1 }); } return out.map(o => o.v); };
const common = (pairs, step) => { const c = new Map(); for (const [v, n] of pairs) { const k = Math.round(v / step); c.set(k, (c.get(k) || 0) + n); } let best = null; for (const [k, n] of c) if (!best || n > best[1]) best = [k, n]; return best ? best[0] * step : null; };
const inside = (g, b, d = 0) => { const x = (g.x0 + g.x1) / 2, y = (g.y0 + g.y1) / 2; return x > b.x0 - d && x < b.x1 + d && y > b.y0 - d && y < b.y1 + d; };
const join = (a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) });
const apart = (a, b) => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1, 0);
const light = c => { const m = /^#(..)(..)(..)/.exec(c || ''); return m ? (parseInt(m[1], 16) * 0.3 + parseInt(m[2], 16) * 0.59 + parseInt(m[3], 16) * 0.11) / 255 : 0; };
const brace = s => (/^[\p{L}\d]*$/u.test(s) ? s : `(${s})`);
export const plainText = x => (x || []).map(s => (s[3] ? brace(plainText(s[2])) + '/' + brace(plainText(s[3])) : s[0])).join('');

/* ---------- letters ---------- */
const GREEK = 'αβχδεφγηιϕκλμνοπθρστυϖωξψζ', CAPS = 'ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ';
const SIGN = { 0xb7: '•', 0xa7: '▪', 0xd8: '•', 0xfc: '✓', 0xa8: '◦', 0xa3: '≤', 0xb3: '≥', 0xb4: '×', 0xb9: '≠', 0xce: '∈', 0xcf: '∉', 0xe5: '∑', 0xd7: '·', 0xae: '→', 0xac: '←', 0xa5: '∞', 0xb1: '±', 0xb8: '÷', 0xd6: '√', 0xc7: '∩', 0xc8: '∪', 0xcc: '⊂', 0xcd: '⊆', 0xde: '⇒', 0xdb: '⇔', 0x2d: '−' };
const HANCOM = { 0xe044: '(', 0xe045: ')', 0xe046: '−', 0xe047: '=', 0xe048: '+', 0xe052: ',', 0xe055: '<' };
const DING = { l: '•', n: '▪', u: '•', v: '•', w: '•', q: '▪', o: '▪', '§': '▪', 'Ø': '•', 'ü': '✓', '¨': '◦', '\u00a8': '◦' };
const DOUBLE = { N: 'ℕ', Z: 'ℤ', R: 'ℝ', Q: 'ℚ', P: 'ℙ', C: 'ℂ', H: 'ℍ', E: '𝔼', F: '𝔽' };
const ACCENT = { '´': '\u0301', '`': '\u0300', 'ˇ': '\u030c', '¨': '\u0308', 'ˆ': '\u0302', '˜': '\u0303', '˘': '\u0306', '˙': '\u0307', '˝': '\u030b', '˚': '\u030a', '¸': '\u0327', '˛': '\u0328', '¯': '\u0304' };
function clean(gs, lost) {
  const out = [], seen = new Map();
  for (const g of gs) {
    let c = g.c, p = c.codePointAt(0) || 0;
    if (/HyhwpEQ|HancomEQN/i.test(g.f.name) && p >= 0xe000 && p < 0xe100) { // Hancom's own places for the letters of formulas
      c = p < 0xe01a ? String.fromCharCode(65 + p - 0xe000) : p >= 0xe0e5 && p < 0xe0ff ? String.fromCharCode(97 + p - 0xe0e5) : p >= 0xe034 && p < 0xe03e ? '1234567890'[p - 0xe034] : HANCOM[p] || ''; if (!c) lost.n++; g.f = { ...g.f, italic: /[a-z]/i.test(c), math: true };
    } else if (p >= 0xf000 && p <= 0xf0ff && /wing|ding/i.test(g.f.name)) c = DING[String.fromCharCode(p - 0xf000)] || '•';
    else if (p >= 0xf000 && p <= 0xf0ff) { p -= 0xf000; c = SIGN[p] || (p > 0x60 && p < 0x7b ? GREEK[p - 0x61] : p > 0x40 && p < 0x5b ? CAPS[p - 0x41] : p > 0x20 && p < 0x7f ? String.fromCharCode(p) : ''); }
    else if (g.f.symbol && /wingding|dingbat/i.test(g.f.name) && DING[c]) c = DING[c];
    else if (p >= 0xfb00 && p <= 0xfb06 || p >= 0x1d400 && p <= 0x1d7ff || p >= 0xff01 && p <= 0xff5e) { if (p >= 0x1d400 && p < 0x1d7ce) g.f = { ...g.f, math: true, italic: /[a-zA-Zα-ω]/.test(c.normalize('NFKC')) && !(p < 0x1d434) }; c = p === 0xff5e ? '~' : c.normalize('NFKC'); }
    else if (g.f.bb && DOUBLE[c]) c = DOUBLE[c];
    else if (p === 0xad || p === 0x200b || p === 0xfeff) c = p === 0xad ? '-' : '';
    else if (p === 0xa0 || p === 0x09 || p === 0x3000) c = ' ';
    else if (p >= 0xe000 && p <= 0xf8ff) { lost.n++; c = ''; }
    if (!c) continue;
    const sp = !c.trim();
    // bold faked by printing twice, or a letter both filled and outlined
    const key = c + Math.round(g.x) + '|' + Math.round(g.y), twin = !sp && (seen.get(key) || seen.get(c + Math.round(g.x - 0.5) + '|' + Math.round(g.y)));
    if (twin && near(twin.x, g.x, 0.7) && near(twin.y, g.y, 0.7)) { if (!g.shape && !near(twin.x, g.x, 0.05)) twin.f = { ...twin.f, bold: true }; continue; }
    // big signs of TeX hang from their baseline
    const n = { ...g, c, sp, y: g.f.ex && !g.shape && /^CM/i.test(g.f.name) ? g.y + 0.75 * g.s : g.y };
    if (!sp) seen.set(key, n);
    out.push(n);
  }
  // accents set as separate signs, and the stroke through = and ∈
  for (let i = 0; i < out.length; i++) {
    const g = out[i], m = ACCENT[g.c];
    if (m) { const base = out.slice(Math.max(0, i - 2), i + 3).find(b => b !== g && /^[a-zA-Zıȷ]$/.test(b.c) && g.x + g.w / 2 > b.x - 0.1 * b.s && g.x + g.w / 2 < b.x + b.w + 0.1 * b.s && near(b.y, g.y, 0.4 * b.s)); if (base) { base.c = (base.c.replace('ı', 'i').replace('ȷ', 'j') + m).normalize('NFC'); g.c = ''; } }
    if (g.c === '/' && !g.sp) { const eq = out.slice(Math.max(0, i - 2), i + 3).find(b => b.c === '=' && Math.min(b.x + b.w, g.x + g.w) - Math.max(b.x, g.x) > 0.5 * Math.min(b.w, g.w) && near(b.y, g.y, 0.3 * b.s)); if (eq) { eq.c = '≠'; g.c = ''; } }
    if (g.c === '\u0338' || g.c === '̸') { const base = out.slice(Math.max(0, i - 2), i + 3).find(b => b !== g && /[=∈≡⊂⊆]/.test(b.c) && near(b.x, g.x, 0.9 * b.s)); if (base) base.c = { '=': '≠', '∈': '∉', '≡': '≢', '⊂': '⊄', '⊆': '⊈' }[base.c]; g.c = ''; }
  }
  return out.filter(g => g.c).map(g => ({ ...g, x0: g.x, x1: g.x + g.w, y0: g.y - 0.72 * g.s, y1: g.y + 0.2 * g.s }));
}

/* ---------- lines ---------- */
const clash = (a, b) => { // two runs printed over each other cannot share a line
  if (a.x0 >= b.x1 || b.x0 >= a.x1) return false;
  const [few, many] = a.g.length < b.g.length ? [a, b] : [b, a], ink = few.g.filter(g => !g.sp);
  const hit = ink.filter(g => many.g.some(q => !q.sp && Math.min(g.x + g.w, q.x + q.w) - Math.max(g.x, q.x) > 0.5 * Math.min(g.w, q.w))).length;
  return hit > 0 && hit >= 0.34 * ink.length;
};
const sizeOf = gs => common(gs.filter(g => !g.sp).map(g => [g.s, 1]), 0.5) || 10;
function linesOf(gs) {
  const rows = [];
  for (const g of [...gs].sort((a, b) => a.y - b.y || a.x - b.x)) {
    let row = null;
    for (let i = rows.length - 1; i >= 0 && i > rows.length - 9; i--) if (near(rows[i].y, g.y, 0.07 * g.s) && near(rows[i].s / g.s, 1, 0.13)) { row = rows[i]; break; }
    if (row) row.g.push(g); else rows.push({ y: g.y, s: g.s, g: [g] });
  }
  const segs = [];
  for (const r of rows) {
    r.g.sort((a, b) => a.x - b.x);
    let s = null, held = null; // a space may be stretched over a formula drawn separately, so only ink counts
    for (const g of r.g) {
      if (g.sp) { held = g; continue; }
      if (!s || g.x - s.x1 > 0.9 * g.s) segs.push(s = { y: r.y, s: g.s, x0: g.x, x1: g.x + g.w, g: [] });
      else if (held) s.g.push(held);
      s.g.push(g); s.x1 = Math.max(s.x1, g.x + g.w); s.s = Math.max(s.s, g.s); held = null;
    }
    if (s && held) s.trail = held;
  }
  const lines = [];
  for (const s of segs.sort((a, b) => Math.round(b.s - a.s) || a.y - b.y || a.x0 - b.x0)) {
    let best = null;
    for (const l of lines) {
      const dy = s.y - l.y, S = l.s, k = s.s / S;
      if (Math.abs(dy) > S * 1.1) continue;
      const gap = Math.min(...l.segs.map(m => Math.max(s.x0 - m.x1, m.x0 - s.x1, 0)));
      let lv = null;
      if (k > 0.9 || Math.abs(dy) <= (k > 0.78 ? 0.14 : 0.03) * S) { if (Math.abs(dy) < 0.24 * S && !l.segs.some(m => !m.lv && clash(m, s))) lv = 0; }
      else if (k < 0.87 && s.g.length < 26 && gap < 0.45 * S && dy < -0.12 * S && dy > -0.95 * S) lv = 1;
      else if (k < 0.87 && s.g.length < 26 && gap < 0.45 * S && dy > 0.03 * S && dy < 0.62 * S) lv = -1;
      else if (Math.abs(dy) <= 0.14 * S) lv = 0;
      if (lv !== null && (!best || Math.abs(dy) + gap * 0.01 < best.cost)) best = { l, lv, cost: Math.abs(dy) + gap * 0.01 };
    }
    if (best) { s.lv = best.lv; best.l.segs.push(s); } else { s.lv = 0; lines.push({ y: s.y, s: s.s, segs: [s] }); }
  }
  return lines.map(l => {
    const u = [];
    for (const s of l.segs) s.g.forEach((g, i) => {
      const op = s.lv && l.segs.find(m => !m.lv && m.g.some(o => /[∑∏⋃⋂∫]|^(max|min|lim)$/.test(o.c) && o.x < s.x1 && o.x + o.w > s.x0));
      u.push({ ...g, lv: s.lv, key: s.lv ? (op ? Math.max(s.x0, op.g.find(o => /[∑∏⋃⋂∫]/.test(o.c)).x + 0.01) : s.x0) + i * 1e-4 : g.x });
    });
    u.sort((a, b) => a.key - b.key || a.lv - b.lv);
    const end = l.segs.reduce((a, b) => (b.x1 > a.x1 ? b : a));
    return line(u, l.y, l.s, !!end.trail);
  }).filter(Boolean).sort((a, b) => a.y - b.y || a.x0 - b.x0);
}
function line(u, y, s, trail) {
  const ink = u.filter(g => !g.sp), main = ink.filter(g => !g.lv);
  if (!main.length) return null;
  const share = f => sum(main, g => (f(g) ? 1 : 0)) / main.length, words = main.filter(g => !g.f.math); // formulas are often set a little larger
  return { u, y, s: common((words.length ? words : main).map(g => [g.s, 1]), 0.25) || s, words: words.filter(g => /\p{L}/u.test(g.c)).length, bare: !words.some(g => /[\p{L}\d]/u.test(g.c)), x0: Math.min(...ink.map(g => g.x0)), x1: Math.max(...ink.map(g => g.x1)), y0: Math.min(...ink.map(g => g.y0)), y1: Math.max(...ink.map(g => g.y1)), mono: share(g => g.f.mono), bold: main.some(g => g.f.bold) && sum(words, g => (g.f.bold || !/[\p{L}\d]/u.test(g.c) ? 1 : 0)) > 0.94 * words.length, text: ink.map(g => g.c).join(''), trail };
}
// parts of a line that stand far apart, or on either side of a vertical rule
function bitsOf(l, rules = [], wide = 1.6) {
  const out = []; let from = 0, end = -1e9;
  l.u.forEach((g, i) => {
    if (g.sp) return;
    if (i && end > -1e9 && (g.x - end > wide * l.s || rules.some(v => v.y0 < l.y && v.y1 > l.y - l.s * 0.6 && v.x > end - 1 && v.x < g.x + 1))) { out.push(l.u.slice(from, i)); from = i; }
    end = Math.max(end, g.x + g.w);
  });
  out.push(l.u.slice(from));
  return out.length === 1 ? [l] : out.map(u => { while (u[0]?.sp) u.shift(); while (u[u.length - 1]?.sp) u.pop(); return u.length && line(u, l.y, l.s); }).filter(Boolean);
}

/* ---------- inline text ---------- */
const styleOf = (g, bold) => (g.f.mono ? 'c' : '') + (g.f.bold && !bold ? 'b' : '') + (g.f.italic && /\p{L}/u.test(g.c) ? 'i' : '') + (g.f.cal && /[A-Z]/.test(g.c) ? 'k' : g.f.math ? 'm' : '') + (g.root ? 'r' : '') + (g.lv > 0 ? '^' : g.lv < 0 ? '_' : '');
const CJK = /[\u1100-\u11ff\u3040-\u30ff\u3130-\u318f\u3400-\u9fff\uac00-\ud7a3\uff00-\uffef]/;
function charsOf(u, bold) {
  const out = []; let end = null, prev = null, gap = false;
  for (const [i, g] of u.entries()) {
    if (g.sp) { gap = true; continue; }
    if (prev && prev.lv && prev.f.math && !g.lv && !g.f.math && !gap && /\p{Ll}/u.test(g.c) && u[i + 1] && !u[i + 1].sp && !/^(th|st|nd|rd|s)$/.test(u.slice(i, i + 3).map(o => (o.sp ? '' : o.c)).join('').replace(/[^a-z].*$/, ''))) gap = true;
    if (prev) {
      const d = g.x - end, em = Math.max(prev.s, g.s, prev.lv || g.lv ? 0 : g.s), both = prev.f.mono && g.f.mono;
      const stacked = prev.lv && g.lv && prev.lv !== g.lv && g.x < end;
      if (stacked) { /* one above the other */ }
      else if ((prev.f.math || prev.lv || prev.f.mono && !g.f.mono) && !g.lv && /[.,;:!?)\]]/.test(g.c) && d < (/[.,;:]/.test(g.c) ? 0.9 : 0.4) * em) { /* slanted letters are given room on their right */ }
      else if (/[,;]/.test(g.c) && !g.f.mono && !g.lv && d < 1.2 * em) { /* never stands alone */ }
      else if (/[([]/.test(g.c) && g.f.math && prev.f.math && /[\p{L}\d]/u.test(prev.c) && !prev.lv && !gap && d < 0.22 * em) { /* f(x), a[i] */ }
      else if (/[([{⌊⌈]/.test(prev.c) && !prev.f.mono && g.f.math && !g.lv && d < 0.6 * em) { /* nor does a bracket need any */ }
      else if (both && !prev.lv && !g.lv) { const n = Math.round(d / prev.w); if (n > 0 || gap) out.push({ c: ' '.repeat(Math.min(Math.max(n, 1), 40)), st: 'c' }); }
      else if (gap || d > (prev.f.math && CJK.test(g.c) ? 0.3 : 0.19) * em || prev.lv > 0 && !g.lv && /[a-z]/.test(prev.c) && /[a-z]/i.test(g.c) && !g.f.math) out.push({ c: ' ', st: g.lv && prev.lv ? styleOf(g, bold) : '' });
      else if (d > 0.1 * em && (/\d/.test(prev.c) && /\d/.test(g.c) || prev.f.math || g.f.math || /[≤≥=<>+−,]/.test(prev.c + g.c)) && !CJK.test(g.c)) out.push({ c: /\d/.test(prev.c) && /\d/.test(g.c) ? '\u202f' : '\u2009', st: '' });
    }
    if (g.pic) { out.push({ c: '\ufffc', st: 'p', pic: g.pic }); end = g.x + g.w; prev = g; gap = false; continue; }
    out.push(g.over ? { c: '⁄', st: 'f' + (g.lv > 0 ? '^' : g.lv < 0 ? '_' : ''), up: inner(g.over), low: inner(g.under) } : { c: g.c, st: styleOf(g, bold) });
    end = Math.max(prev && g.lv && prev.lv && g.lv !== prev.lv ? end : -1e9, g.x + g.w); prev = g; gap = false;
  }
  return out;
}
// A formula is set in the maths font as a whole: digits, brackets and signs between or next to maths letters belong to it.
function maths(cs) {
  const script = c => /[\^_]/.test(c.st), letter = c => /\p{L}/u.test(c.c) && !script(c), slanted = i => /i/.test(cs[i].st) && !/[mc]/.test(cs[i].st);
  const beyond = (i, d) => { let k = i + d; while (cs[k] && !letter(cs[k])) k += d; if (!cs[k]) return false; const more = cs[k + d] && letter(cs[k + d]); return more && slanted(k); };
  cs.forEach((c, i) => { if (/^[a-zA-Zα-ωΑ-Ω]$/.test(c.c) && slanted(i) && !script(c) && !(cs[i - 1] && letter(cs[i - 1])) && !(cs[i + 1] && letter(cs[i + 1])) && !beyond(i, -1) && !beyond(i, 1)) c.v = true; });
  cs.forEach((c, i) => { if (c.v) c.st = c.st.replace(/$/, 'm'); else if (script(c) && !/[mc]/.test(c.st) && /m/.test(cs[i - 1]?.st || '')) c.st = c.st.replace(/[\^_]/, 'm$&'); });
  const strong = c => /[mkf]/.test(c.st) && !/c/.test(c.st), soft = c => !/c/.test(c.st) && /^[\d.,()[\]{}|+\-−=<>≤≥≠×·⋅…⋯/:%∈∉∪∩⌊⌋⌈⌉ \u2009\u202f'′!]$/.test(c.c);
  for (let i = 0; i < cs.length; i++) {
    if (!strong(cs[i])) continue;
    let a = i, b = i;
    while (b + 1 < cs.length && (strong(cs[b + 1]) || soft(cs[b + 1]) || /[\^_]/.test(cs[b + 1].st))) b++;
    while (a > 0 && soft(cs[a - 1])) a--;
    // give back sentence punctuation, spaces and lone numbers at both ends
    const word = (x, y) => cs.slice(x, y).map(c => c.c).join('');
    while (b > i && /^[\s\u2009.,:]$/.test(cs[b].c)) b--;
    while (a < i && /^[\s\u2009.,:]$/.test(cs[a].c)) a++;
    let lead = word(a, i), tail = word(i + 1, b + 1);
    if (lead && !/[=<>≤≥≠+−×·∈∉]\s*$|[([{|⌊⌈,\d−]\s?$/.test(lead)) { a = i; } else { const cutAt = lead.search(/[^\s]*$/); const from = lead.match(/^(.*?[.:]\s+)(.*)$/); if (from) a += from[1].length; else if (cutAt < 0) a = i; }
    lead = word(a, i);
    const open = (lead + word(i, b + 1)).split('(').length, shut = (lead + word(i, b + 1)).split(')').length;
    if (shut > open && cs[b].c === ')') b--;
    if (open > shut) { if (lead[0] === '(') a++; else if (/\($/.test(tail)) b--; }
    while (b > i && (/^[\s\u2009.,:(]$/.test(cs[b].c) || cs[b].c === '-' && /\p{L}/u.test(cs[b + 1]?.c || ''))) b--;
    for (let k = a; k <= b; k++) if (!/[mkf]/.test(cs[k].st)) cs[k].st += 'm';
    i = Math.max(i, b); // never back: a lone closing bracket is given back above
  }
  return cs;
}
function spans(cs) {
  const out = [];
  for (const c of maths(cs)) {
    if (c.up) { out.push([c.c, c.st, c.up, c.low]); continue; }
    if (c.pic) { out.push([c.c, 'p', c.pic]); continue; }
    if (c.c === '\n') { out.push(['\n', '']); continue; }
    const last = out[out.length - 1], st = c.c.trim() ? c.st : last && /c/.test(last[1]) && /^c/.test(c.st) && !/[\^_]/.test(last[1] + c.st) ? last[1] : last && !/[\^_crpf]/.test(last[1]) && (c.st === last[1] || !c.st) ? last[1].replace(/[bi]/g, m => (c.st.includes(m) ? m : last[1].includes(m) ? m : '')) : c.st;
    if (last && last[1] === st && last[0] !== '\n' && !last[2]) last[0] += c.c; else out.push([c.c, st]);
  }
  return out.map(([t, s, ...more]) => more.length ? [t, s, ...more] : [t.replace(/(?:\.[ \u2009]?){3}(?=$|[^.])/g, m => '…' + (/\s$/.test(m) ? ' ' : '')).replace(/…[ \u2009]+(?=,)/g, '…').replace(/·[ \u2009]?·[ \u2009]?·/g, '⋯'), s]).filter(([t]) => t);
}
const inlineOf = (l, bold) => spans(charsOf(l.u, bold));

/* ---------- the document ---------- */
const BULLET = /^[•◦▪■●○‣⁃∙❖◆➢➤]$/, DASH = /^[-–—*·]$/;
const IN = /^(?:(?:sample|example|test|standard|primjer|sada|пример|예제|입출력)?\s*(?:input|stdin|ulaz|ulazni podaci|wejście|входные данные|вход|(?:стандартный )?ввод|for the input data|for the input|입력|표준 입력|entrada|intrare|eingabe|bemenet|vstup|ievaddati|ievade|sisend)(?:\s*(?:file|data|example|예제|예시|for sample|for the sample|for sample input))?|[\w-]+\.in(?:put)?|input\.txt)\s*#?\d*\s*(?:\([^()]{1,36}\))?\s*[:.]?$/i;
const OUT = /^(?:(?:sample|example|expected|test|standard|primjer|sada|пример|예제|입출력)?\s*(?:output|stdout|izlaz|izlazni podaci|wyjście|выходные данные|выход|(?:стандартный )?вывод|the correct (?:result|output|answer) is|the output is|출력|표준 출력|salida|saída|ieșire|iesire|ausgabe|kimenet|výstup|izvaddati|izvade|väljund|answer)(?:\s*(?:file|data|example|예제|예시|for sample|for the sample|for sample input))?|[\w-]+\.(?:out(?:put)?|ans)|output\.txt)\s*#?\d*\s*(?:\([^()]{1,36}\))?\s*[:.]?$/i;
const ASIDE = /^(?:(?:sample|example|please)\s*)?(?:explanations?|napomen[ae]|comments?|notes?|remarks?|clarifications?|objašnjenj[ea]|pojašnjenj[ea]|설명|비고|노트)\s*\d*\s*[:.]?$/i;
const NOTE = /^(explanation|note|notes|comment|comments|remark|pojašnjenje|설명|пояснение|description)/i;

export function layout(pages, { title = '' } = {}) {
  const letters = sum(pages, p => p.glyphs.filter(g => g.c.trim()).length), lost = sum(pages, p => p.glyphs.filter(g => g.lost).length);
  if (letters < 40) return { ok: false, why: 'scan' };
  if (lost / letters > 0.06) return { ok: false, why: 'garbled' };
  const gone = { n: 0 };
  for (const p of pages) { p.g = clean(p.glyphs, gone); fakeMono(p.g); }
  if ((lost + gone.n) / letters > 0.06) return { ok: false, why: 'garbled' };
  const all = pages.flatMap(p => p.g.filter(g => !g.sp));
  const B = common(all.filter(g => !g.f.mono).map(g => [g.s, 1]), 0.5) || sizeOf(all);

  for (const p of pages) { fractions(p, B); graphics(p, B); marks(p, B); }
  furniture(pages, B);
  const doc = { B, words: vocabulary(pages), list: [] };
  for (const p of pages) doc.list.push(...pieces(p, B));
  const lines = doc.list.filter(o => o.u);
  doc.pitch = common(lines.flatMap((l, i) => { const m = lines[i + 1]; return m && m.page === l.page && near(l.s, m.s, 0.6) && near(l.s, B, 0.6) && m.y > l.y ? [[(m.y - l.y) / l.s, 1]] : []; }).filter(([v]) => v > 0.9 && v < 2.6), 0.05) || 1.3;
  const area = margins(lines.filter(l => near(l.s, B, 0.6)));
  const dents = lines.flatMap((l, i) => { const n = lines[i + 1]; return n && n.page === l.page && near(n.x0, area.x0, 1.5) && near(n.s, l.s, 0.4) && l.x0 - n.x0 > 0.7 * l.s && l.x0 - n.x0 < 3.6 * l.s && n.y - l.y < 1.9 * l.s && l.x1 > area.x0 + 0.85 * (area.x1 - area.x0) && !bulletOf(l) ? [[l.x0 - area.x0, 1]] : []; });
  doc.dent = dents.length > 1 ? common(dents, 1) : null;
  let blocks = flow(doc.list, area, doc);
  blocks = samples(tables(blocks));
  blocks = heading(blocks, title);
  return { ok: blocks.length > 0, blocks: tidy(blocks), size: B, lost: (lost + gone.n) / letters };
}
// fonts whose names give nothing away: the same width for i and m means typewriter
// Only what is needed to draw the text; the helpers from building it stay here
const tidy = bs => bs.map(b => (b.t === 'table' ? { t: 'table', send: b.send, head: !!b.head, plain: !!b.plain, rows: b.rows.map(r => r.map(c => ({ cs: c.cs, rs: c.rs, b: tidy(c.b) }))) }
  : b.t === 'list' ? { ...b, items: b.items.map(i => ({ n: i.n, b: tidy(i.b) })) } : b.t === 'io' ? { t: 'io', pairs: b.pairs.map(p => ({ in: p.in, out: p.out, note: p.note && tidy(p.note) })) } : b));
function fakeMono(gs) {
  const by = new Map();
  for (const g of gs) if (!g.sp && !g.f.mono && !g.f.math && g.f.monoHint) { const e = by.get(g.f) || by.set(g.f, { w: new Set(), c: new Set() }).get(g.f); if (/[!-~]/.test(g.c)) { e.w.add(Math.round(g.w / g.s * 100)); e.c.add(g.c); } }
  for (const [f, e] of by) if (e.w.size === 1 && e.c.size > 5 && !/^(CM|SF|LM|Times|Arial|Calibri)/i.test(f.name)) f.mono = true;
}
function vocabulary(pages) {
  const w = new Map();
  for (const p of pages) for (const l of linesOf(p.g)) for (const s of charsOf(l.u).map(c => c.c).join('').split(/[^\p{L}\d-]+/u)) if (s) w.set(s.toLowerCase(), (w.get(s.toLowerCase()) || 0) + 1);
  return w;
}
function margins(lines) {
  if (!lines.length) return { x0: 0, x1: 1e4 };
  const left = common(lines.map(l => [l.x0, l.x1 - l.x0]), 2), ends = lines.map(l => l.x1).sort((a, b) => a - b);
  return { x0: Math.min(left, ...lines.filter(l => l.x1 - l.x0 > 150).map(l => l.x0)), x1: ends[Math.floor((ends.length - 1) * 0.985)] };
}

/* ---------- fractions and roots ---------- */
// A fraction is a short rule with something above and below that fits it; it goes on as a single sign.
function fractions(p, B) {
  const bars = p.shapes.filter(s => s.straight && s.y1 - s.y0 <= 1.7 && s.x1 - s.x0 >= 2.2 && s.x1 - s.x0 < 0.55 * p.w).sort((a, b) => a.x1 - a.x0 - (b.x1 - b.x0));
  if (bars.length > 400) return;
  const flat_ = p.shapes.filter(s => s.straight && s.y1 - s.y0 <= 2.6 && s.x1 - s.x0 > 4 || s.rect && s.kind !== 'f'), tall = p.shapes.filter(s => s.straight && s.x1 - s.x0 <= 2.6 && s.y1 - s.y0 > 5 || s.rect && s.kind !== 'f' && s.y1 - s.y0 > 5);
  for (const r of bars) {
    const y = (r.y0 + r.y1) / 2, w = r.x1 - r.x0, near_ = p.g.filter(g => !g.sp && g.x1 > r.x0 - 14 && g.x0 < r.x1 + 14 && Math.abs(g.y - y) < 60);
    const mid = g => (g.x0 + g.x1) / 2, on = g => mid(g) > r.x0 - 0.5 && mid(g) < r.x1 + 0.5;
    // a root: its sign ends where the rule begins
    const root = near_.find(g => /√/.test(g.c) && Math.abs(g.x0 + g.w - r.x0) < 0.35 * g.s + 1 && y < g.y + 0.6 * g.s && y > g.y - 2.2 * g.s);
    if (root) { for (const g of near_) if (on(g) && g !== root && g.y > y + 0.3 * g.s && g.y < y + 1.8 * g.s) g.root = true; root.y = Math.max(...near_.filter(g => g.root && on(g)).map(g => g.y), y + 0.8 * B); root.root = false; r.used = true; continue; }
    const over = near_.filter(g => on(g) && g.y < y - 0.04 * g.s + 0.5 && g.y > y - 1.05 * g.s), under = near_.filter(g => on(g) && g.y - 0.55 * g.s > y - 1 && g.y < y + 1.55 * g.s);
    if (!over.length || !under.length) continue;
    const span = gs => Math.max(...gs.map(g => g.x1)) - Math.min(...gs.map(g => g.x0)), wide = Math.max(span(over), span(under));
    if (wide > w + 3 || w - wide > 0.5 * Math.max(...over.map(g => g.s), ...under.map(g => g.s)) + 1) continue;
    if (flat_.some(o => o !== r && [o.y0, o.y1].some(v => near(v, y, 1.2)) && o.x0 < r.x1 + 4 && o.x1 > r.x0 - 4 && Math.abs(o.x0 - r.x0) + Math.abs(o.x1 - r.x1) > 1)) continue;
    if (tall.some(o => [o.x0, o.x1].some(v => near(v, r.x0, 3) || near(v, r.x1, 3)) && o.y0 < y + 2 && o.y1 > y - 2)) continue;
    // running text would go on to the left or right of the rule
    const goes = gs => near_.some(g => !on(g) && gs.some(o => Math.abs(o.y - g.y) < 0.12 * o.s) && (g.x1 > r.x0 - (g.f.mono ? 1.4 : 0.45) * g.s && g.x1 <= r.x0 + 1 || g.x0 < r.x1 + (g.f.mono ? 1.4 : 0.45) * g.s && g.x0 >= r.x1 - 1));
    if (goes(over) || goes(under)) continue;
    const big = Math.max(...over.map(g => g.s), ...under.map(g => g.s)), beside = near_.filter(g => !on(g) && !over.includes(g) && !under.includes(g) && Math.abs(g.y - 0.27 * g.s - y) < 0.16 * g.s).sort((a, b) => Math.min(Math.abs(a.x1 - r.x0), Math.abs(a.x0 - r.x1)) - Math.min(Math.abs(b.x1 - r.x0), Math.abs(b.x0 - r.x1)))[0];
    const s = beside ? beside.s : big, base = beside ? beside.y : y + 0.27 * s, x0 = Math.min(r.x0, ...over.map(g => g.x0), ...under.map(g => g.x0)), x1 = Math.max(r.x1, ...over.map(g => g.x1), ...under.map(g => g.x1));
    const all = new Set([...over, ...under]);
    p.g = p.g.filter(g => !all.has(g) && !(g.sp && g.x > r.x0 && g.x < r.x1 && Math.abs(g.y - y) < 1.2 * big));
    p.g.push({ c: '⁄', x: x0, w: x1 - x0, y: base, s, sp: false, f: { name: 'fraction', math: true }, x0, x1, y0: Math.min(...over.map(g => g.y0)), y1: Math.max(...under.map(g => g.y1)), over, under });
    r.used = true;
  }
  p.shapes = p.shapes.filter(s => !s.used);
}
const inner = gs => linesOf(gs).flatMap((l, i) => [...(i ? [[' ', '']] : []), ...inlineOf(l)]);

/* ---------- rules, tables and figures ---------- */
function graphics(p, B) {
  const hs = [], vs = [], ink = [], tints = [], dots = [], frames = [], whole = p.w * p.h;
  for (const s of p.shapes) {
    const w = s.x1 - s.x0, h = s.y1 - s.y0, faint = s.alpha < 0.04;
    if (faint || w * h > 0.55 * whole && s.kind !== 's') continue;
    const pale = s.fill && light(s.fill) > 0.985, bare = s.kind === 'f';
    if (bare && pale) continue;
    if (w < 7.5 && h < 7.5 && w > 1.2 && h > 1.2 && w / h < 1.7 && h / w < 1.7) { dots.push(s); continue; }
    if (s.straight && h <= 2.6 && w > 6) { hs.push({ x0: s.x0, x1: s.x1, y: (s.y0 + s.y1) / 2, s }); continue; }
    if (s.straight && w <= 2.6 && h > 3) { vs.push({ y0: s.y0, y1: s.y1, x: (s.x0 + s.x1) / 2, s }); continue; }
    if (s.rect) {
      if (s.kind !== 'f' && s.line && light(s.line) < 0.985) { for (const y of [s.y0, s.y1]) hs.push({ x0: s.x0, x1: s.x1, y, s }); for (const x of [s.x0, s.x1]) vs.push({ y0: s.y0, y1: s.y1, x, s }); frames.push(s); }
      if (s.fill && s.kind !== 's' && !pale) (light(s.fill) > 0.5 ? tints : ink).push(s);
      continue;
    }
    if (w > 0.4 || h > 0.4) ink.push(s);
  }
  for (let i = ink.length - 1; i >= 0; i--) {
    const s = ink[i], w = s.x1 - s.x0, h = s.y1 - s.y0;
    const held = p.g.filter(g => !g.sp && inside(g, s)), typed = held.length > 0 && w > 0.3 * p.w && held.every(g => g.f.mono);
    if (s.n > 24 || w < 60 || h < 10 || s.fill && s.kind !== 's' && light(s.fill) < 0.82 || held.length < 12 && !typed) continue;
    if (ink.some(o => o !== s && inside(o, s) && !(near(o.x0, s.x0, 4) && near(o.x1, s.x1, 4)))) continue;
    ink.splice(i, 1); tints.push(s);
  }
  // rules on one line that touch count as one
  const merge = (list, a, b, c, gap = 3) => { const out = []; for (const r of [...list].sort((x, y) => x[c] - y[c] || x[a] - y[a])) { const m = out.find(o => near(o[c], r[c], 0.9) && r[a] <= o[b] + gap && r[b] >= o[a] - gap); if (m) { m[a] = Math.min(m[a], r[a]); m[b] = Math.max(m[b], r[b]); } else out.push({ ...r }); } return out; };
  const H = merge(hs, 'x0', 'x1', 'y'), V = merge(vs, 'y0', 'y1', 'x', 7);
  // which rules touch each other
  const all = [...H, ...V], root = all.map((_, i) => i), find = i => (root[i] === i ? i : (root[i] = find(root[i])));
  H.forEach((h, i) => V.forEach((v, j) => { if (v.x > h.x0 - 3 && v.x < h.x1 + 3 && h.y > v.y0 - 3 && h.y < v.y1 + 3) root[find(i)] = find(H.length + j); }));
  const nets = new Map(); all.forEach((r, i) => { const k = find(i); (nets.get(k) || nets.set(k, { h: [], v: [] }).get(k))[i < H.length ? 'h' : 'v'].push(r); });
  p.tables = []; p.rules = []; p.bars = []; p.figs = [];
  const text = p.g.filter(g => !g.sp);
  for (const n of nets.values()) {
    const used = () => [...n.h, ...n.v];
    if (!n.v.length) { p.rules.push(...n.h); continue; }
    if (!n.h.length) { p.bars.push(...n.v); continue; }
    const box = { x0: Math.min(...n.h.map(h => h.x0), ...n.v.map(v => v.x)), x1: Math.max(...n.h.map(h => h.x1), ...n.v.map(v => v.x)), y0: Math.min(...n.v.map(v => v.y0), ...n.h.map(h => h.y)), y1: Math.max(...n.v.map(v => v.y1), ...n.h.map(h => h.y)) };
    const xs = uniq([box.x0, box.x1, ...n.v.map(v => v.x)], 3.5), ys = uniq([box.y0, box.y1, ...n.h.map(h => h.y)], 3.5), cols = xs.length - 1, rows = ys.length - 1;
    const held = text.filter(g => inside(g, box, 1)), drawn = ink.filter(s => inside(s, box) && !s.rect), w = (box.x1 - box.x0) / cols, h = (box.y1 - box.y0) / rows;
    if (cols < 1 || rows < 1) { ink.push(...used().map(r => r.s)); continue; }
    // a wide, low box around a number or two holds a sample; it is only a drawing when other shapes touch it
    const slot = held.length > 0 && !drawn.length && box.x1 - box.x0 > 6 * B && box.y1 - box.y0 < 3.2 * B && !p.shapes.some(s => apart(s, box) < 3 && !(s.x0 < box.x0 + 3 && s.x1 > box.x1 - 3 && s.y0 < box.y0 + 3 && s.y1 > box.y1 - 3) && !(s.x0 > box.x0 - 3 && s.x1 < box.x1 + 3 && s.y0 > box.y0 - 3 && s.y1 < box.y1 + 3));
    if (cols * rows === 1) { if (!slot && held.length < 25 && (drawn.length || held.length < 3)) ink.push(...used().map(r => r.s)); else p.frames = [...(p.frames || []), box]; continue; }
    const filled = new Set(held.map(g => { const x = (g.x0 + g.x1) / 2, y = (g.y0 + g.y1) / 2; return xs.findIndex((v, i) => i && x < v) + ',' + ys.findIndex((v, i) => i && y < v); }));
    // boards and drawings: little squares, diagonals, or hardly any text
    const board = cols * rows >= 9 && near(w / h, 1, 0.35) && w < 40 && held.length <= cols * rows * 3 && cols > 2 && rows > 2;
    const rooms = new Set(drawn.map(s => xs.findIndex((v, i) => i && (s.x0 + s.x1) / 2 < v) + ',' + ys.findIndex((v, i) => i && (s.y0 + s.y1) / 2 < v))), lone = rooms.size === 1 && drawn.every(s => s.x1 - s.x0 < w * 2 && !xs.slice(1, -1).some(v => s.x0 < v - 1 && s.x1 > v + 1) && !ys.slice(1, -1).some(v => s.y0 < v - 1 && s.y1 > v + 1)); // a formula drawn inside one cell
    if (!held.length || !lone && drawn.length > 2 + rows || board || filled.size < Math.max(2, cols * rows * 0.2)) { ink.push(...used().map(r => r.s)); continue; }
    const covered = (list, a, b, c, at, from, to) => sum(list.filter(r => near(r[c], at, 4)), r => Math.max(0, Math.min(r[b], to) - Math.max(r[a], from))) > 0.55 * (to - from);
    const owner = Array.from({ length: rows }, () => Array(cols).fill(null)), cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (owner[r][c]) continue;
      let cs = 1, rs = 1;
      while (c + cs < cols && !owner[r][c + cs] && !covered(n.v, 'y0', 'y1', 'x', xs[c + cs], ys[r], ys[r + 1])) cs++;
      while (r + rs < rows && !covered(n.h, 'x0', 'x1', 'y', ys[r + rs], xs[c], xs[c + cs])) rs++;
      const cell = { r, c, cs, rs, x0: xs[c], x1: xs[c + cs], y0: ys[r], y1: ys[r + rs] };
      for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) owner[r + i][c + j] = cell;
      cells.push(cell);
    }
    p.tables.push({ ...box, rows, cols, cells });
  }
  p.tables = p.tables.filter(t => !p.tables.some(o => o !== t && o.cells.length > 1 && inside(t, o) && (t.x1 - t.x0) < (o.x1 - o.x0) * 0.98));
  // short rules right under words are underlines; the rest may frame a table, a header or a fraction
  p.rules = p.rules.filter(r => !text.some(g => r.y > g.y - 0.5 && r.y < g.y + 0.3 * g.s && g.x0 < r.x1 && g.x1 > r.x0) || r.x1 - r.x0 > 0.7 * p.w);

  // figures: pictures and drawings that sit together
  let parts = [...ink.map(s => ({ ...s })), ...p.images.filter(i => (i.x1 - i.x0) * (i.y1 - i.y0) < 0.9 * whole).map(i => ({ ...i, image: true }))].filter(s => !p.tables.some(t => inside(s, t) && !s.image));
  const pack = d => { for (let again = true; again;) { again = false; for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) if (apart(sets[i].box, sets[j].box) < d) { sets[i] = { box: join(sets[i].box, sets[j].box), n: sets[i].n + sets[j].n, image: sets[i].image || sets[j].image, pale: sets[i].pale && sets[j].pale }; sets.splice(j--, 1); again = true; } } };
  let sets = parts.map(s => ({ box: s, n: 1, image: s.image, pale: !s.image && s.kind === 'f' && light(s.fill) > 0.85 && s.fill[0] === '#' }));
  if (sets.length < 1500) { // small pictures that stand in a line of words are part of the sentence
    pack(0.3);
    sets = sets.filter(s => !(s.pale && s.box.y1 - s.box.y0 < 2.4 * B && text.some(g => inside(g, s.box)))); // only a highlight behind words
    sets = sets.filter(s => { const b = s.box; if (s.image || b.x1 - b.x0 > 7.5 || b.y1 - b.y0 > 7.5 || !text.some(g => g.x0 > b.x1 - 1 && g.x0 < b.x1 + 3 * B && b.y1 < g.y + 0.2 * g.s && b.y0 > g.y - g.s) || text.some(g => g.x1 <= b.x0 + 1 && g.x1 > b.x0 - 2 * B && near(g.y, b.y1, 0.6 * B))) return true; if (!dots.some(d => apart(d, b) < 1)) dots.push({ ...b, kind: 'f', rect: true }); return false; });
    const rows = linesOf(p.g).filter(l => l.words > 7), big = sets.filter(s => s.box.y1 - s.box.y0 > 2.4 * B || s.box.x1 - s.box.x0 > 0.5 * p.w);
    const stands = sets.filter(s => {
      const b = s.box, cy = (b.y0 + b.y1) / 2;
      if (big.includes(s) || b.x1 - b.x0 < 1.5 || big.some(o => apart(o.box, b) < 6)) return false;
      s.line = rows.find(l => cy > l.y - 0.95 * l.s && cy < l.y + 0.4 * l.s && b.x0 > l.x0 - 4 * l.s && b.x0 < l.x1 + 4 * l.s && !l.u.some(g => !g.sp && Math.min(g.x1, b.x1) - Math.max(g.x0, b.x0) > 0.5 * g.w));
      return !!s.line;
    });
    sets = sets.filter(s => !s.line);
    stands.sort((a, b) => a.line.y - b.line.y || a.box.x0 - b.box.x0);
    for (let i = 0; i < stands.length; i++) while (stands[i + 1] && stands[i + 1].line === stands[i].line && stands[i + 1].box.x0 - stands[i].box.x1 < 1.5) stands[i].box = join(stands[i].box, stands.splice(i + 1, 1)[0].box);
    for (const { box: b, line: l } of stands) {
      p.g = p.g.filter(g => !inside(g, b));
      p.g.push({ c: '\ufffc', x: b.x0, w: b.x1 - b.x0, y: l.y, s: l.s, sp: false, f: { name: 'picture', math: true }, x0: b.x0, x1: b.x1, y0: l.y - 0.72 * l.s, y1: l.y + 0.2 * l.s, pic: [p.n, b.x0, b.y0, b.x1, b.y1, l.y, l.s] });
    }
  }
  if (sets.length < 1500) pack(9); else sets = [sets.reduce((a, b) => ({ box: join(a.box, b.box), n: a.n + b.n }))];
  p.figs = sets.filter(s => s.box.x1 - s.box.x0 > 14 && s.box.y1 - s.box.y0 > 14 || s.box.x1 - s.box.x0 > 60 && s.box.y1 - s.box.y0 > 6);
  for (const f of p.figs) for (const d of dots) if (!d.rect && d.x1 - d.x0 > 3 && apart(d, f.box) < 3) f.box = join(f.box, d); // circles at the ends of its lines
  p.dots = dots.filter(d => !p.figs.some(f => inside(d, f.box, 4))); p.tints = tints;
}
// little squares and circles drawn in front of a line are its bullets
function marks(p, B) {
  const text = p.g.filter(g => !g.sp);
  for (const d of p.dots) {
    const y = (d.y0 + d.y1) / 2, right = text.filter(g => g.x0 > d.x1 - 1 && g.x0 < d.x1 + 3 * B && y < g.y + 0.05 * g.s && y > g.y - 0.65 * g.s).sort((a, b) => a.x0 - b.x0)[0];
    if (!right || text.some(g => g.x1 <= d.x0 + 1 && g.x1 > d.x0 - 2 * B && near(g.y, right.y, 2))) continue;
    p.g.push({ c: d.kind === 's' ? '◦' : d.rect ? '▪' : '•', x: d.x0, w: d.x1 - d.x0, y: right.y, s: right.s, x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1, f: { name: 'bullet' }, sp: false });
  }
}

/* ---------- running heads, page numbers and logos ---------- */
function furniture(pages, B) {
  const rows = pages.map(p => linesOf(p.g)), key = l => l.text.replace(/\d+/g, '#').toLowerCase();
  const often = new Map();
  rows.forEach((ls, i) => { for (const k of new Set(ls.filter(l => l.y < pages[i].h * 0.2 || l.y > pages[i].h * 0.86).map(l => key(l) + '@' + Math.round(l.y / 6)))) often.set(k, (often.get(k) || 0) + 1); });
  // one example to a page looks the same on each page, but "Example 1" and "Input" are no running heads
  const repeats = l => !/^(?:sample|example|input|output|예제|예시|입력|출력|primjer|ulaz|izlaz)/i.test(l.text) && [0, -1, 1].some(d => (often.get(key(l) + '@' + (Math.round(l.y / 6) + d)) || 0) >= Math.max(2, Math.ceil(pages.length * 0.5)));
  const boxes = pages.map(p => p.figs.map(f => f.box));
  pages.forEach((p, i) => {
    const drop = new Set(), ls = rows[i];
    const top = p.rules.filter(r => r.y < p.h * 0.22 && r.x1 - r.x0 > p.w * 0.55).sort((a, b) => a.y - b.y).filter(r => ls.filter(l => l.y < r.y).length <= 9 && ls.some(l => l.y > r.y) && !ls.some(l => l.y < r.y && l.text.length > 110)).reduce((a, r) => (!a || pages.length > 1 && pages.some((q, k) => k !== i && q.rules.some(o => near(o.y, r.y, 1.5) && near(o.x0, r.x0, 3) && near(o.x1, r.x1, 3))) ? r : a), null);
    const low = p.rules.find(r => r.y > p.h * 0.84 && r.x1 - r.x0 > p.w * 0.3 && ls.filter(l => l.y > r.y).length <= 4);
    p.top = top?.y ?? 0; p.low = low?.y ?? p.h;
    for (const l of ls) {
      const edge = l.y > p.h * 0.88 || l.y < p.h * 0.1, number = /^[-–—\s]*(page|strana|stranica|페이지|стр\.?|\d+\/|)?\s*\d+\s*(of|od|\/|z|iz|из)?\s*\d*[-–—\s]*$/i.test(l.text) || /^.{0,40}\(\d+of\d+\)$/i.test(l.text);
      const lone = !p.tables.some(t => inside(l, t)) && (!/^\d+$/.test(l.text) || +l.text === p.n && l === ls[ls.length - 1] || !ls.some(o => o !== l && Math.abs(o.y - l.y) < 2.4 * l.s && Math.abs(o.y - l.y) > 1));
      if (l.y < p.top || l.y > p.low + 1 || repeats(l) && lone || edge && number && lone) for (const g of l.u) drop.add(`${g.c}|${g.x.toFixed(2)}|${g.y.toFixed(2)}`);
    }
    p.g = p.g.filter(g => !drop.has(`${g.c}|${g.x.toFixed(2)}|${g.y.toFixed(2)}`));
    const first = Math.min(...linesOf(p.g).map(l => l.y0), 1e9);
    p.figs = p.figs.filter(f => {
      const b = f.box, same = boxes.filter((bs, k) => k !== i && bs.some(o => near(o.x0, b.x0, 3) && near(o.y0, b.y0, 3) && near(o.x1, b.x1, 3) && near(o.y1, b.y1, 3))).length;
      return !(b.y1 < p.top + 4 || b.y0 > p.low - 2 || same && (b.y1 < p.h * 0.25 || b.y0 > p.h * 0.8) || !i && b.y1 < p.h * 0.17 && b.y0 < p.h * 0.1 && b.y1 < first + 3 * B && b.x1 - b.x0 < p.w * 0.45);
    });
    p.rules = p.rules.filter(r => r !== top && r !== low);
  });
}

/* ---------- one page as a row of lines, tables and figures ---------- */
function pieces(p, B) {
  const out = []; let rest = p.g;
  const take = box => { const got = rest.filter(g => inside(g, box, 1)); rest = rest.filter(g => !inside(g, box, 1)); return got; };
  for (const t of p.tables) {
    const mine = take(t);
    t.cells.forEach(c => { c.lines = linesOf(mine.filter(g => inside(g, c))); });
    const rows = Array.from({ length: t.rows }, (_, r) => t.cells.filter(c => c.r === r)).filter(r => r.length);
    out.push({ table: true, page: p.n, x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1, y: t.y0, rows, tints: p.tints.filter(s => inside(s, t)) });
  }
  p.figs = p.figs.filter(f => {
    const t = out.find(o => inside(f.box, o)), c = t && t.rows.flat().find(o => inside(f.box, o));
    if (!c) return true;
    (c.figs ||= []).push({ fig: true, page: p.n, x0: Math.max(f.box.x0, c.x0), y0: Math.max(f.box.y0, c.y0), x1: Math.min(f.box.x1, c.x1), y1: Math.min(f.box.y1, c.y1), y: f.box.y0 });
    c.lines = c.lines.filter(l => !inside(l, f.box, 4) && !(l.words < 4 && apart(l, f.box) < 8));
    return false;
  });
  // labels in and around figures belong to the picture
  for (const f of p.figs) {
    const held = rest.filter(g => !g.sp && inside(g, f.box)).length;
    if (!f.image && held > 160) { f.off = true; continue; }
    for (let k = 0; k < 3; k++) {
      const had = f.box, ls = linesOf(rest);
      for (const l of ls) for (const b of bitsOf(l, [], 0.9)) {
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, in_ = cx > f.box.x0 && cx < f.box.x1 && cy > f.box.y0 && cy < f.box.y1;
        const text = b.text.length, close = apart(b, f.box), level = b.y1 > f.box.y0 && b.y0 < f.box.y1;
        if (in_ && b.bold && b.s > 1.08 * B && b.words > 3 && cy < f.box.y0 + 2 * b.s) { f.box = { ...f.box, y0: b.y1 + 1 }; continue; }
        if (in_ && (f.image || text < 60) || close < 7 && text < 12 && (level || b.x0 > f.box.x0 - 12 && b.x1 < f.box.x1 + 12 && l.text.length < 26)) f.box = join(f.box, b);
      }
      if (had === f.box || had.x0 === f.box.x0 && had.x1 === f.box.x1 && had.y0 === f.box.y0 && had.y1 === f.box.y1) break;
    }
  }
  let figs = p.figs.filter(f => !f.off);
  // drawings side by side form one picture, with the captions below them
  for (let again = true; again;) { again = false; for (let i = 0; i < figs.length; i++) for (let j = i + 1; j < figs.length; j++) { const a = figs[i].box, b = figs[j].box, over = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), gap = Math.max(a.x0 - b.x1, b.x0 - a.x1); if (apart(a, b) < 3 || over > 0.4 * Math.min(a.y1 - a.y0, b.y1 - b.y0) && gap < 90 && !rest.some(g => !g.sp && g.x0 > Math.min(a.x1, b.x1) && g.x1 < Math.max(a.x0, b.x0) && g.y > Math.max(a.y0, b.y0) && g.y < Math.min(a.y1, b.y1))) { figs[i] = { box: join(a, b), image: figs[i].image || figs[j].image }; figs.splice(j--, 1); again = true; } } }
  for (const f of figs) {
    const under = linesOf(rest).filter(l => l.y0 > f.box.y1 - 4 && l.y0 < f.box.y1 + 1.9 * B), caps = under.filter(l => { const bs = bitsOf(l, [], 1.2); return l.x0 > f.box.x0 - 30 && l.x1 < f.box.x1 + 30 && bs.length > 1 && bs.every(b => b.text.length < 26); });
    for (const l of caps) f.box = join(f.box, l);
    take(f.box);
    out.push({ fig: true, page: p.n, ...f.box, y: f.box.y0 });
  }
  // columns kept apart only by upright rules, as in many sample tables
  const bars = p.bars.filter(v => v.y1 - v.y0 > 2 * B && !figs.some(f => inside({ x0: v.x, x1: v.x, y0: v.y0, y1: v.y1 }, f.box))).sort((a, b) => a.y0 - b.y0);
  while (bars.length) {
    const set = [bars.shift()];
    for (let i = 0; i < bars.length; i++) if (bars[i].y0 < Math.max(...set.map(v => v.y1)) + 1.5 * B) set.push(...bars.splice(i--, 1));
    const xs = uniq(set.map(v => v.x), 4), y0 = Math.min(...set.map(v => v.y0)) - 0.4 * B, y1 = Math.max(...set.map(v => v.y1)) + 0.4 * B, mine = rest.filter(g => g.y > y0 && g.y - 0.5 * g.s < y1);
    if (!mine.some(g => !g.sp)) continue;
    rest = rest.filter(g => !mine.includes(g));
    const edge = [-1e9, ...xs, 1e9], cols = edge.slice(1).map((x, i) => linesOf(mine.filter(g => (g.x0 + g.x1) / 2 > edge[i] && (g.x0 + g.x1) / 2 <= x))).filter(c => c.length);
    out.push({ cols, page: p.n, y: y0, y0, y1, x0: Math.min(...mine.map(g => g.x0)), x1: Math.max(...mine.map(g => g.x1)) });
  }
  // boxes side by side, the way many samples are set: a table of one row, headed by the line above
  const boxes = (p.frames || []).filter(f => !figs.some(g => inside(f, g.box)) && rest.some(g => !g.sp && inside(g, f)));
  while (boxes.length) {
    const f = boxes.shift(), row = [f];
    for (let i = 0; i < boxes.length; i++) if (near(boxes[i].y0, f.y0, 1.5 * B) && row.every(o => boxes[i].x0 > o.x1 - 2 || boxes[i].x1 < o.x0 + 2)) row.push(...boxes.splice(i--, 1));
    if (row.length < 2) continue;
    row.sort((a, b) => a.x0 - b.x0);
    const top = Math.min(...row.map(o => o.y0)), edge = [-1e9, ...row.slice(1).map((o, i) => (row[i].x1 + o.x0) / 2), 1e9], cell = (gs, i, r) => ({ r, c: i, cs: 1, rs: 1, x0: row[i].x0, x1: row[i].x1, lines: linesOf(gs) });
    const body = row.map((o, i) => cell(take(o), i, 1)), above = linesOf(rest).filter(l => l.y < top + 2 && l.y > top - 2.4 * l.s).pop(), bits = above ? bitsOf(above, [], 0.9) : [];
    const head = bits.length === row.length && bits.every((b, i) => (b.x0 + b.x1) / 2 > edge[i] && (b.x0 + b.x1) / 2 < edge[i + 1]) ? take(above).length && bits.map((b, i) => ({ ...cell([], i, 0), lines: [b] })) : null;
    out.push({ table: true, page: p.n, x0: row[0].x0, x1: row[row.length - 1].x1, y0: head ? above.y0 : top, y1: Math.max(...row.map(o => o.y1)), rows: head ? [head, body] : [body], head: !!head, plain: !head });
  }
  let lines = linesOf(rest).map(l => Object.assign(l, { page: p.n }));
  for (const io of sampleRows(lines, p, B)) { out.push(io); lines = lines.filter(l => !io.own.includes(l)); }
  // tables ruled only across
  const groups = [];
  for (const r of p.rules.filter(q => q.x1 - q.x0 > 40).sort((a, b) => a.y - b.y)) { const g = groups.find(o => near(o[0].x0, r.x0, 5) && near(o[0].x1, r.x1, 5)); if (g) g.push(r); else groups.push([r]); }
  for (const g of groups) {
    if (g.length < 2) { // a rule under a header row only
      const r = g[0], head = lines.filter(l => l.y < r.y && l.y > r.y - 2 * l.s && l.x0 > r.x0 - 6 && l.x1 < r.x1 + 6).pop(), body = head && lines.filter(l => l.y > r.y && l.x0 > r.x0 - 6 && l.x1 < r.x1 + 6);
      if (!head || bitsOf(head, [], 0.9).length < 2) continue;
      const own = grow(body, 0, widths([head, ...body.slice(0, 1)]));
      if (own.length) { const t = ruled([head, ...own], [r.y], r); if (t) { out.push({ ...t, page: p.n }); lines = lines.filter(l => l !== head && !own.includes(l)); } }
      continue;
    }
    const y0 = g[0].y, y1 = g[g.length - 1].y, mine = lines.filter(l => l.y > y0 && l.y - l.s * 0.5 < y1 && l.x0 > g[0].x0 - 8 && l.x1 < g[0].x1 + 8);
    if (mine.length < 2 || mine.filter(l => bitsOf(l, [], 0.9).length > 1).length < mine.length * 0.4) continue;
    const t = ruled(mine, g.map(r => r.y), g[0]);
    if (t) { out.push({ ...t, page: p.n }); lines = lines.filter(l => !mine.includes(l)); }
  }
  for (const l of [...lines]) {
    if (!lines.includes(l) || l.text.length > 26 || bulletOf(l)) continue;
    const beside = m => m !== l && m.x0 > l.x1 + 0.7 * l.s, touch = lines.filter(m => beside(m) && m.y > l.y - 1.25 * l.s && m.y < l.y + 1.25 * l.s && Math.abs(m.y - l.y) > 0.15 * l.s);
    if (!touch.length || lines.some(m => m !== l && !beside(m) && Math.abs(m.y - l.y) < 0.8 * l.s)) continue;
    const X = Math.min(...touch.map(m => m.x0)), at = lines.filter(m => m.x0 > X - 2 && beside(m)), own = [...touch];
    for (let again = true; again;) { again = false; for (const m of at) if (!own.includes(m) && own.some(o => Math.abs(o.y - m.y) < 1.45 * m.s)) { own.push(m); again = true; } }
    own.sort((a, b) => a.y - b.y);
    if (own.length > 1 && Math.abs((own[0].y + own[own.length - 1].y) / 2 - l.y) > 0.6 * l.s || lines.some(m => m !== l && !own.includes(m) && m.x0 < X - 2 && m.y > own[0].y - 0.5 * l.s && m.y < own[own.length - 1].y + 0.5 * l.s)) continue;
    const cell = (c, ls, x0, x1) => ({ r: 0, c, cs: 1, rs: 1, x0, x1, lines: ls });
    out.push({ table: true, plain: true, side: true, page: p.n, x0: l.x0, x1: Math.max(...own.map(o => o.x1)), y0: Math.min(own[0].y0, l.y0), y1: Math.max(own[own.length - 1].y1, l.y1), rows: [[cell(0, [l], l.x0, X), cell(1, own, X, Math.max(...own.map(o => o.x1)) + 4)]] });
    lines = lines.filter(m => m !== l && !own.includes(m));
  }
  out.push(...columns(lines, B, p.n));
  return out.sort((a, b) => (a.u ? a.y - a.s : a.y0) - (b.u ? b.y - b.s : b.y0) || a.x0 - b.x0);
}
// Samples whose names stand side by side ("Input   Output") without a full grid around them. Everything below a name, as far as
// its column goes, is one sample; the next one starts at a rule or after a gap, where both columns begin again.
const wordsOf = l => charsOf(l.u).map(c => c.c).join('').trim();
const roleOf = s => (IN.test(s) ? 'in' : OUT.test(s) ? 'out' : ASIDE.test(s) ? 'note' : null);
const typeOf = l => { const c = new Map(); for (const g of l.u) if (!g.sp) c.set(g.f.name, (c.get(g.f.name) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0]?.[0]; };
function sampleRows(lines, p, B) {
  const found = [], used = new Set();
  for (let i = 0; i < lines.length; i++) {
    if (used.has(lines[i])) continue;
    const names = bitsOf(lines[i], [], 0.9), roles = names.map(b => roleOf(wordsOf(b)));
    if (names.length < 2 || roles.some(r => !r) || !roles.includes('in') || !roles.includes('out') && roles.some(r => r !== 'in')) continue;
    // the free strip between each two columns; it narrows as text is added
    const strip = names.slice(1).map((b, k) => ({ a: names[k].x1, b: b.x0 })), own = [lines[i]], rows = []; let face = null, last = lines[i], size = null, usual = 0; // usual: the widest step between two rows so far
    for (let j = i + 1; j < lines.length; j++) {
      const l = lines[j], bs = bitsOf(l, [], 0.9), step = (l.y - last.y) / l.s;
      if (used.has(l) || step > (rows.length ? 3.4 : 4.4)) break;
      const at = bs.map(b => { const c = (b.x0 + b.x1) / 2; let k = 0; while (k < strip.length && c > (strip[k].a + strip[k].b) / 2) k++; return k; });
      const again = bs.map(b => roleOf(wordsOf(b)));
      if (again.length > 1 && again.every(Boolean)) { if (rows.length) break; own.push(l); last = l; continue; } // a second line of names
      if (roles.includes('out') && again.length === 1 && again[0]) break;
      const next = strip.map(o => ({ ...o })); bs.forEach((b, n) => { if (at[n] > 0) next[at[n] - 1].b = Math.min(next[at[n] - 1].b, b.x0); if (at[n] < next.length) next[at[n]].a = Math.max(next[at[n]].a, b.x1); });
      if (next.some(o => o.b - o.a < 0.5 * l.s)) break; // a sentence across the columns
      const data = bs.filter((b, n) => roles[at[n]] !== 'note'), prose = b => !(b.mono > 0.6) && wordsOf(b).split(/\s+/).filter(w => /\p{L}{2}/u.test(w)).length > 3;
      if (face && data.some(b => prose(b) && (step > 1.5 || typeOf(b) !== face) || roles.includes('out') && typeOf(b) !== face && (b.bold || step > Math.max(1.7, 1.15 * usual, rows.length < 2 ? 2.2 : 0) || !near(b.s, size, 0.12 * size)))) break;
      if (!face && data.length) { if (data.some(prose) && !data.some(b => /\d/.test(b.text))) break; face = typeOf(data[0]); size = data[0].s; }
      next.forEach((o, k) => { strip[k] = o; }); own.push(l); if (rows.length) usual = Math.max(usual, step); last = l;
      const row = rows[rows.length - 1], cells = bs.map((b, n) => ({ k: at[n], l: Object.assign(b, { page: p.n }) }));
      if (row && l.y - row.y < 0.6 * l.s) row.cells.push(...cells); else rows.push({ y: l.y, y0: l.y0, s: l.s, cells });
    }
    if (!rows.length || roles.includes('out') && !['in', 'out'].every(r => rows.some(q => q.cells.some(c => roles[c.k] === r)))) continue;
    const area = { x0: Math.min(...own.map(l => l.x0)), x1: Math.max(...own.map(l => l.x1)), y0: lines[i].y0, y1: Math.max(...own.map(l => l.y1)) };
    if (!roles.includes('out')) { // each column holds whole samples, one below the other
      const cols = names.map((_, k) => rows.flatMap(r => r.cells.filter(c => c.k === k).map(c => c.l))).map((ls, k) => [Object.assign(names[k], { page: p.n }), ...ls]);
      if (!cols.every(ls => ls.some(l => OUT.test(wordsOf(l))))) continue;
      const io = cols.flatMap(ls => { const got = []; let q = null, into = null; for (const l of ls) { const r = roleOf(wordsOf(l)); if (r === 'in') { got.push(q = { in: [], out: [], note: [] }); into = 'in'; } else if (r) into = r; else q[into].push(l); } return got; });
      own.forEach(l => used.add(l)); found.push({ io, own, page: p.n, ...area }); continue;
    }
    const steps = rows.slice(1).map((r, n) => (r.y - rows[n].y) / r.s).sort((a, b) => a - b), pitch = Math.min(steps[Math.floor(steps.length / 3)] || 1.3, 1.9);
    const io = [];
    rows.forEach((r, n) => {
      const up = rows[n - 1], both = ['in', 'out'].every(q => r.cells.some(c => roles[c.k] === q));
      const rule = up && p.rules.some(q => q.y > up.y - 1 && q.y < r.y - 0.45 * r.s && q.x0 < area.x0 + 0.5 * (area.x1 - area.x0) && q.x1 - q.x0 > 0.4 * (area.x1 - area.x0));
      if (!up || rule || both && (r.y - up.y) / r.s > 1.45 * pitch) io.push({ in: [], out: [], note: [] });
      for (const c of r.cells.sort((a, b) => a.l.y - b.l.y || a.l.x0 - b.l.x0)) io[io.length - 1][roles[c.k]].push(c.l);
    });
    // a dialogue: the program speaks first, both take turns, or one of them starts further down
    const on = q => rows.map(r => r.cells.some(c => roles[c.k] === q)), A = on('in'), Z = on('out'), turns = a => a.slice(a.indexOf(true), a.lastIndexOf(true)).includes(false), many = a => a.filter(Boolean).length > 1;
    const talk = io.length === 1 && rows.length > 2 && (roles.indexOf('out') < roles.indexOf('in') || turns(A) && turns(Z) || A.indexOf(true) !== Z.indexOf(true) && many(A) && many(Z)) ? [names.map((l, k) => [k, [Object.assign(l, { page: p.n })]]), ...rows.map(r => names.map((_, k) => [k, r.cells.filter(c => c.k === k).map(c => c.l)]))].map((r, n) => r.map(([k, ls]) => ({ r: n, c: k, cs: 1, rs: 1, x0: k ? strip[k - 1].b : area.x0, x1: (k < strip.length ? strip[k].b : area.x1) + 4, lines: ls }))) : null;
    own.forEach(l => used.add(l)); found.push({ io, talk, own, page: p.n, ...area });
  }
  return found;
}
// rows and columns read off the gaps between words
function ruled(lines, ys, box) {
  const bits = lines.flatMap(l => bitsOf(l, [], 0.9).map(b => ({ ...b, in: l })));
  const cols = widths(lines);
  if (cols.length < 2) return null;
  if (cols.some((c, i) => i && c.x0 < cols[i - 1].x1)) return null;
  const colOf = b => cols.map((c, i) => [Math.min(b.x1, c.x1) - Math.max(b.x0, c.x0), i]).sort((a, c) => c[0] - a[0])[0][1];
  // bands of text with clear space between them are rows; one that leaves the first column empty belongs to its neighbour
  const bands = [];
  for (const b of [...bits].sort((a, c) => a.y0 - c.y0)) {
    const last = bands[bands.length - 1], ruleAt = last && ys.some(y => y > last.y1 - 3 && y < b.y0 + 3);
    if (last && !ruleAt && b.y0 < last.y1) { last.y1 = Math.max(last.y1, b.y1); last.b.push(b); } else bands.push({ y0: b.y0, y1: b.y1, b: [b], cut: !!ruleAt, gap: last ? b.y0 - last.y1 : 1e9 });
  }
  const rows = []; let held = null;
  for (const [i, band] of bands.entries()) {
    const next = bands[i + 1], alone = !band.b.some(b => colOf(b) === 0), last = rows[rows.length - 1], first = !i && ys.length > 1 && next && !next.cut;
    if (held) { band.b.unshift(...held.b); band.cut = held.cut; band.y0 = held.y0; held = null; }
    if (alone && !band.cut && last && (!next || next.cut || band.gap <= next.gap + 0.6)) { last.b.push(...band.b); last.y1 = band.y1; }
    else if ((alone || first) && next && !next.cut) held = band;
    else rows.push(band);
  }
  if (!rows.length) return null;
  const box_ = { x0: Math.min(box.x0, cols[0].x0), x1: Math.max(box.x1, cols[cols.length - 1].x1) };
  return { table: true, ...box_, y0: Math.min(...ys, ...bits.map(b => b.y0)), y1: Math.max(...ys, ...bits.map(b => b.y1)), rows: rows.map((r, i) => cols.map((c, k) => ({ r: i, c: k, cs: 1, rs: 1, x0: c.x0, x1: Math.max(c.x1, k + 1 < cols.length ? 0 : box_.x1) + 6, lines: r.b.filter(b => colOf(b) === k).sort((a, b) => a.y - b.y) }))), head: ys.some(y => rows[0].y1 < y + 4 && rows[1] && rows[1].y0 > y - 4) };
}
// the columns some lines make together
function widths(lines) {
  const cols = [];
  for (const b of lines.flatMap(l => bitsOf(l, [], 0.9)).sort((a, c) => (a.x1 - a.x0) - (c.x1 - c.x0))) { const hit = cols.filter(c => b.x0 < c.x1 + 2 && b.x1 > c.x0 - 2); if (hit.length === 1) { hit[0].x0 = Math.min(hit[0].x0, b.x0); hit[0].x1 = Math.max(hit[0].x1, b.x1); } else if (!hit.length) cols.push({ x0: b.x0, x1: b.x1 }); }
  return cols.sort((a, b) => a.x0 - b.x0);
}
// how far a table goes on: lines whose parts each keep to one column
function grow(lines, from, cols, loose = 0.9) {
  const own = [];
  for (let i = from; i < lines.length; i++) {
    const l = lines[i], prev = lines[i - 1], bs = bitsOf(l, [], loose), hits = bs.map(b => cols.filter(c => b.x0 < c.x1 + 1 && b.x1 > c.x0 - 1));
    if (prev && l.y - prev.y > 3 * l.s || !cols.length || hits.some(h => h.length > 1)) break;
    const free = hits.findIndex(h => !h.length); if (free >= 0 && (bs.length < 2 || !hits.some(h => h.length))) break;
    const beside = [lines[i - 1], lines[i + 1]].some(o => o && Math.abs(o.y - l.y) < 0.95 * l.s);
    if (bs.length < 2 && !beside && (hits[0][0] === cols[0] || prev && l.y - prev.y > 1.7 * l.s)) break;
    own.push(l);
    bs.forEach((b, k) => { const c = hits[k][0]; if (!c) { cols.push({ x0: b.x0, x1: b.x1 }); cols.sort((a, d) => a.x0 - d.x0); } else if (!cols.some(o => o !== c && b.x0 < o.x1 + 4 && b.x1 > o.x0 - 4)) { c.x0 = Math.min(c.x0, b.x0); c.x1 = Math.max(c.x1, b.x1); } });
  }
  return own;
}
// lines set in columns without any rules
function columns(lines, B, page) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const first = bitsOf(lines[i]); let j = i;
    if (first.length > 1 && !lines[i].mono) {
      const starts = first.map(b => b.x0);
      while (j + 1 < lines.length && lines[j + 1].y - lines[j].y < 3 * B) { const bs = bitsOf(lines[j + 1]); if (bs.length > 1 && bs.length <= starts.length + 1 && bs.filter(b => starts.some(x => near(x, b.x0, 6))).length >= 2) j++; else break; }
      if (j > i) j += grow(lines, j + 1, widths(lines.slice(i, j + 1)), 1.6).length;
    }
    if (j > i) { const t = ruled(lines.slice(i, j + 1), [], { x0: lines[i].x0, x1: lines[i].x1 }); if (t) { out.push({ ...t, page, plain: true, y: t.y0 }); i = j; continue; } }
    out.push(lines[i]);
  }
  return out;
}

/* ---------- blocks ---------- */
function bulletOf(l, area) {
  const u = l.u, a = u[0], next = u.findIndex((g, i) => i && !g.sp);
  if (!a || next < 0) return null;
  const gap = u[next].x - (a.x + a.w), word = u.slice(0, 7).map(g => (g.sp ? ' ' : g.c)).join('');
  if (BULLET.test(a.c) && gap > -0.5) return { n: null, bx: a.x, tx: u[next].x, from: next, kind: a.c };
  if (a.c === 'o' && a.f.mono && !u[next].f.mono && gap > 0.4 * a.s) return { n: null, bx: a.x, tx: u[next].x, from: next, kind: 'o' };
  if (DASH.test(a.c) && gap > 0.18 * a.s && !/[\d(]/.test(u[next].c) && (a.c !== '*' || gap > 0.2 * a.s)) return { n: null, bx: a.x, tx: u[next].x, from: next, kind: '-' };
  const num = /^(\d{1,2}|[a-zA-Z]|[ivx]{2,4})[.)]|^\((\d{1,2}|[a-zA-Z]|[ivx]{1,4})\)/.exec(word);
  if (!num) return null;
  let k = 0, n = 0; while (n < num[0].length && k < u.length) { if (!u[k].sp) n++; k++; }
  while (u[k]?.sp) k++;
  const end = u.slice(0, k).filter(g => !g.sp).pop();
  if (!u[k] || u[k].x - (end.x + end.w) < 0.18 * a.s || /^[a-zA-Z]\./.test(num[0])) return null;
  return { n: num[1] || num[2], bx: a.x, tx: u[k].x, from: k, kind: /\d/.test(num[0]) ? '1' : 'a' };
}
const firstWord = (l, from = 0) => {
  let x = 0, prev = null, sum_ = false; const sign = g => g.f.math || /[\d=<>≤≥≠+\-−×·,()[\]{}|…]/.test(g.c);
  for (const g of l.u.slice(from)) {
    if (g.sp) { if (prev && !sum_) break; continue; }
    const gap = prev ? g.x - (prev.x + prev.w) : 0;
    if (prev && (gap > 0.19 * g.s && !(sum_ && sign(prev) && sign(g) && gap < 0.6 * g.s) || /[\u3040-\u30ff\u4e00-\u9fff]/.test(prev.c))) break;
    x += g.w + Math.max(gap, 0); sum_ ||= g.f.math; prev = g;
  }
  return x;
};

function flow(list, area, doc) {
  const { B, pitch } = doc, out = [], stack = []; let cur = null, prev = null;
  const home = () => (stack.length ? stack[stack.length - 1].items[stack[stack.length - 1].items.length - 1].b : out);
  const push = b => { home().push(b); cur = b; return b; };
  const full = Math.max(area.x1 - area.x0, 1);
  const right = (l, next) => {
    const beside = room => list.find(o => o.fig && o.page === l.page && o.x0 > l.x1 && l.y > o.y0 - room && l.y0 < o.y1 + room);
    const side = beside(2) || (next && /^\p{Ll}/u.test(next.text) && !/[.!?:;]$/.test(l.text) ? beside(2.2 * l.s) : null);
    return side ? Math.min(area.x1, side.x0) : area.x1;
  };
  const shoved = l => list.some(o => o.fig && o.page === l.page && o.x1 < l.x0 && l.y > o.y0 - 2 && l.y0 < o.y1 + 2);
  const early = (a, l, from) => a.x1 + firstWord(l, from) + 0.3 * l.s < right(a, l) - 0.5 * l.s;
  const widest = (a, l) => { const at = list.indexOf(a), kin = list.slice(Math.max(0, at - 6), at + 8).filter(o => o.u && o.page === a.page && near(o.s, a.s, 0.3) && (near(o.x0, l.x0, 1.5) || o === a)); return kin.length > 2 ? Math.max(...kin.map(o => o.x1), area.x0 + 0.8 * full) : 1e9; };
  const follows = (a, l) => {
    if (!a || !a.bare && !l.bare && !near(a.s, l.s, 0.14 * B + 0.1)) return false;
    if (a.page !== l.page) return !early(a, l) && !/[.!?:;]$/.test(a.text);
    if (/[.;,)]$/.test(a.text) && a.text.length > 14 && a.text.slice(0, 12) === l.text.slice(0, 12)) return false;
    const step = (l.y - a.y) / l.s, own = cur?.step || pitch, tall = a.u.some(g => g.lv) || l.u.some(g => g.lv);
    if (step >= Math.max(own, pitch) * (tall ? 1.45 : 1.22) + 0.05 || step <= 0.5) return false;
    // a narrower block, seen by its own widest line, is only trusted when the sentence plainly goes on
    return !early(a, l) || /[^.!?:;]$/.test(a.text) && !/^\p{Lu}/u.test(l.text) && !bulletOf(l, area) && a.x1 + firstWord(l) + 0.3 * l.s > widest(a, l);
  };
  const add = (l, from = 0) => { // text of a line, joined to the block being written
    const cs = charsOf(from ? l.u.slice(from) : l.u, cur.bold), last = cur.cs[cur.cs.length - 1];
    if (last && cs.length) {
      const tail = cur.cs.slice(-24).map(c => c.c).join(''), head = cs.slice(0, 24).map(c => c.c).join(''), a = tail.match(/([\p{L}]+)-$/u), b = head.match(/^([\p{L}]+)/u);
      if (a && b && !/[mc]/.test(last.st)) {
        const whole = (a[1] + b[1]).toLowerCase(), dashed = (a[1] + '-' + b[1]).toLowerCase();
        if (!doc.words.has(dashed) && (doc.words.has(whole) || /^\p{Ll}/u.test(b[1])) && !(/^pre$/i.test(a[1]) && /^(exist|comput|process|defin|determin|sort|order|select|alloc|built|install|calc)/.test(b[1])) && !/^(non|self|well|semi|zero|one|two|three|four|five|six|ten|multi|k|n|i|j|m|x|y)$/i.test(a[1])) cur.cs.pop();
      } else if (/^[.,;:!?)]/.test(head) && !/c/.test(cs[0].st)) { /* belongs to the word before */
      } else if (!/[-–—/]$/.test(tail) || /\s[-–—]$/.test(tail)) {
        const cjk = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef、。]$/.test(tail) && /^[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef、。]/.test(head);
        const glued = /[\uac00-\ud7a3]$/.test(tail) && !cur.trail && hangul(tail, head, doc);
        if (!cjk && !glued) cur.cs.push({ c: ' ', st: /c/.test(last.st) && /c/.test(cs[0].st) ? 'c' : '' });
      }
    }
    cur.cs.push(...cs); cur.trail = l.trail;
  };
  const isHead = (l, next, go) => {
    const t = l.text, solid = l.u.filter(g => !g.sp);
    if (doc.cell || go && cur?.cs && !cur.head || !/\p{L}\p{L}|[\u3040-\u9fff\uac00-\ud7a3]/u.test(t)) return false;
    if (t.length > 95 || l.words < 2 || l.mono > 0.6) return false;
    if (l.s > 1.12 * B) return !/[,;]$/.test(t);
    if (!l.bold || /[.,;]$/.test(t) && !/^\d/.test(t)) return false;
    if (l.x1 > area.x0 + 0.93 * full && full > 120) return false;
    const run = next?.u && next.page === l.page && next.bold && near(next.s, l.s, 0.3) && next.y - l.y < 1.7 * l.s && next.x1 > area.x0 + 0.6 * full;
    return !run && solid.length > 1;
  };

  for (let i = 0; i < list.length; i++) {
    const l = list[i];
    if (!l.u) { // tables, figures and columns
      const left = l.x0 > area.x0 + 6 && stack.length && l.x0 > stack[stack.length - 1].bx ? home() : (stack.length = 0, out);
      if (l.fig && cur?.t === 'p' && cur.cs && prev) { // a picture beside, above or below a paragraph that goes on: it does not cut the text in two
        const then = list.slice(i + 1).find(o => o.u), at = home().indexOf(cur), aside = then && then.page === l.page && (then.x1 < l.x0 + 4 || then.x0 > l.x1 - 4);
        if (at >= 0 && aside && !bulletOf(then, area) && !isHead(then, null, false) && (follows(prev, then) || shoved(then) && then.y - prev.y < 1.7 * then.s && !early(prev, then))) { home().splice(at, 0, { t: 'fig', page: l.page, box: [l.x0, l.y0, l.x1, l.y1], side: then.x0 > l.x1 - 4 ? 'l' : 'r' }); continue; }
      }
      if (l.fig) { const beside = list.filter(o => o.u && o.page === l.page && o.y > l.y0 + 2 && o.y0 < l.y1 - 2); left.push({ t: 'fig', page: l.page, box: [l.x0, l.y0, l.x1, l.y1], side: beside.length > 1 ? (beside[0].x0 > l.x1 - 4 ? 'l' : beside[0].x1 < l.x0 + 4 ? 'r' : null) : null }); }
      else if (l.talk) left.push({ t: 'table', head: true, plain: true, page: l.page, x0: l.x0, x1: l.x1, rows: l.talk.map(r => r.map(c => cellBlock(c, l.page, doc))), send: l.io.map(q => ({ in: plainSigns(rawOf(q.in)), out: plainSigns(rawOf(q.out)) })) });
      else if (l.io) left.push({ t: 'io', pairs: l.io.map(q => ({ in: rawOf(q.in), out: rawOf(q.out), note: q.note.length ? cellOf({ lines: q.note, x1: l.x1 + 4 }, l.page, doc) : undefined })) });
      else if (l.cols) left.push({ t: 'cols', cols: l.cols.map(c => flow(c.map(o => Object.assign(o, { page: l.page })), margins(c), doc)) });
      else left.push({ t: 'table', head: l.head, plain: l.plain, side: l.side, page: l.page, last: i === list.length - 1 || list[i + 1].page !== l.page, first: !i || list[i - 1].page !== l.page, x0: l.x0, x1: l.x1, rows: l.rows.map(r => r.map(c => cellBlock(c, l.page, doc))) });
      cur = null; prev = l.fig && l.x0 > area.x0 + 0.5 * full ? prev : null; continue;
    }
    const next = list[i + 1], go = follows(prev, l); let mark = bulletOf(l, area);
    if (mark?.n != null && go) { const top = stack[stack.length - 1], had = top?.items[top.items.length - 1].n; if (!(had != null && (+mark.n === +had + 1 || mark.n.charCodeAt(0) === String(had).charCodeAt(0) + 1 && mark.n.length === 1))) mark = null; }
    else if (mark && mark.n == null && mark.kind === '-' && go) mark = null;
    const code = !(doc.cell && !doc.typed) && l.mono > 0.93 && !mark && !(go && cur?.cs && !cur.head) || cur?.t === 'pre' && l.mono > 0.6 && go;
    if (code) {
      const gap = prev && cur?.t === 'pre' && prev.page === l.page ? (l.y - prev.y) / l.s : 0;
      if (cur?.t === 'pre' && (prev.page !== l.page || gap < 3.4)) { cur.lines.push(l); }
      else { while (stack.length && l.x0 < stack[stack.length - 1].bx + 0.5 * l.s) stack.pop(); push({ t: 'pre', lines: [l] }); }
      prev = l; continue;
    }
    if (isHead(l, next, go) && !(mark && mark.n == null)) {
      if (cur?.head && prev && near(prev.s, l.s, 0.3) && prev.page === l.page && l.y - prev.y < 1.75 * l.s && !early(prev, l)) add(l);
      else { stack.length = 0; push({ t: 'h', head: true, bold: true, s: l.s, cs: [] }); add(l); }
      prev = l; continue;
    }
    if (mark) {
      while (stack.length && mark.bx < stack[stack.length - 1].bx - 0.55 * l.s) stack.pop();
      let top = stack[stack.length - 1];
      if (top && near(mark.bx, top.bx, 0.55 * l.s) && top.kind !== mark.kind && mark.n == null !== (top.kind === '1' || top.kind === 'a')) { /* the same list with other dots */ }
      else if (top && near(mark.bx, top.bx, 0.55 * l.s) && top.kind !== mark.kind) { stack.pop(); top = null; }
      if (!top || mark.bx > top.bx + 0.55 * l.s) { const block = { t: 'list', o: mark.n != null, items: [] }; home().push(block); stack.push({ bx: mark.bx, tx: mark.tx, kind: mark.kind, items: block.items }); }
      top = stack[stack.length - 1]; top.items.push({ n: mark.n, b: [] }); top.tx = mark.tx;
      push({ t: 'p', cs: [] }); add(l, mark.from); prev = l; continue;
    }
    // plain text: the next line of a paragraph, or a new one
    const top = stack[stack.length - 1];
    if (go && cur?.cs && !cur.head && !(l.x0 > prev.x0 + 0.9 * l.s && cur.count > 1 && !shoved(l)) && !(top && l.x0 < top.bx - 0.3 * l.s)) { if (!cur.step && prev.page === l.page) cur.step = (l.y - prev.y) / l.s; cur.count++; add(l); prev = l; continue; }
    // an indented first line belongs where the rest of its paragraph stands
    const tail = next?.u && next.page === l.page && next.x0 < l.x0 - 0.5 * l.s && next.y - l.y < 1.9 * l.s && !early(l, next) && !bulletOf(next, area) ? next.x0 : l.x0, gapped = prev && prev.page === l.page && l.y - prev.y > 1.15 * pitch * l.s;
    if (!doc.cell && doc.dent && near(l.x0, area.x0 + doc.dent, 1.6) && stack.length && (tail < l.x0 || gapped && !near(l.x0, stack[stack.length - 1].tx, 1.2))) stack.length = 0;
    while (stack.length && tail < stack[stack.length - 1].tx - 0.7 * l.s) stack.pop();
    const mid = near((l.x0 + l.x1) / 2, (area.x0 + area.x1) / 2, 1.2 * l.s) && l.x0 > area.x0 + 3 * l.s && !stack.length;
    push({ t: 'p', c: mid || undefined, count: 1, cs: [], at: l }); add(l); prev = l;
  }
  const short = b => b?.t === 'p' && b.cs && b.count === 1 && b.at && !doc.cell && b.cs.length < 46 && !/[^.⋮][.!?]$/.test(b.cs.map(c => c.c).join('')) && !/\p{L}{3}.*\s.*\p{L}{3}/u.test(b.cs.map(c => c.c).join(''));
  const dots = b => b?.t === 'p' && b.cs && /^[.:·⋅]$/.test(b.cs.map(c => c.c).join('').trim());
  const stackUp = bs => {
    const res = [];
    for (let i = 0; i < bs.length; i++) {
      let b = bs[i];
      if (dots(b) && dots(bs[i + 1]) && dots(bs[i + 2])) { b = { ...b, cs: [{ c: '⋮', st: 'm' }], last: bs[i + 2].at }; i += 2; }
      const p = res[res.length - 1], from = p?.last || p?.at;
      if (p && from && (short(p) || p.lined) && short(b) && from.page === b.at.page && b.at.y - from.y < Math.max(1.9, 1.45 * pitch) * b.at.s && near(b.at.x0, p.at.x0, 60)) { res[res.length - 1] = { ...p, lined: true, cs: [...p.cs, { c: '\n', st: '' }, ...b.cs], last: b.last || b.at }; continue; }
      res.push(b.t === 'list' ? { ...b, items: b.items.map(it => ({ ...it, b: stackUp(it.b) })) } : b);
    }
    return res;
  };
  // pictures standing next to each other stay next to each other
  const pairUp = bs => bs.map((b, i) => { const a = bs[i - 1]; return b.t === 'fig' && !b.side && a?.t === 'fig' && !a.side && a.page === b.page && Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]) > 0.5 * Math.min(a.box[3] - a.box[1], b.box[3] - b.box[1]) ? { ...b, row: true } : b; });
  const done = bs => pairUp(stackUp(bs)).map(b => {
    if (b.t === 'pre') return { t: 'pre', s: rawOf(b.lines) };
    if (b.t === 'list') return { t: 'list', o: b.o || undefined, items: b.items.map(it => ({ n: it.n ?? undefined, b: done(it.b) })) };
    if (!b.cs) return b;
    const x = spans(b.cs);
    return b.head ? { t: 'h', l: b.s > 1.28 * B ? 2 : 3, x } : { t: 'p', c: b.c, x };
  }).filter(b => !b.x || plainText(b.x).trim());
  return done(out);
}
const cellBlock = (c, page, doc) => ({ cs: c.cs, rs: c.rs, raw: rawOf(c.lines), text: c.lines.map(o => plainText(inlineOf(o))).join(' '), bold: c.lines.length > 0 && c.lines.every(o => o.bold || o.bare), b: cellOf(c, page, doc), ls: c.figs ? null : c.lines, edge: c.x1, part: l => cellBlock({ ...c, lines: [l] }, page, doc) });
// a cell holds plain paragraphs; several short typed lines stay typed text
function cellOf(c, page, doc) {
  const ls = [...c.lines.map(o => Object.assign(o, { page })), ...(c.figs || [])].sort((a, b) => a.y - b.y), area = { x0: Math.min(...ls.map(o => o.x0)), x1: Math.max(c.x1 - 4, ...ls.map(o => o.x1)) };
  const typed = ls.length > 1 && ls.every(o => o.u && o.mono > 0.93) && ls.slice(1).every((o, i) => ls[i].x1 + firstWord(o) + 0.3 * o.s < area.x1);
  return flow(ls, area, { ...doc, cell: true, typed });
}
// Korean may break a line inside a word. A break before a particle or ending is taken as such.
const TAIL = /^(은|는|이|가|을|를|의|에|에서|에게|로|으로|와|과|도|만|다|한다|된다|이다|있다|없다|하다|하여|하고|하는|해야|했다|까지|부터|라고|라는|며|면|지|고|수)(?=[\s.,)]|$)/;
const hangul = (tail, head, doc) => { const a = tail.match(/([\uac00-\ud7a3]+)$/)?.[1] || '', b = head.match(/^([\uac00-\ud7a3]+)/)?.[1] || ''; return !!b && (doc.words.has(a + b) || TAIL.test(head) && !doc.words.has(a)); };

// typed text, kept in its columns
function rawOf(lines) {
  if (!lines.length) return '';
  const first = Math.min(...lines.map(l => l.x0)), cw = common(lines.flatMap(l => l.u.filter(g => !g.sp && g.f.mono).map(g => [g.w, 1])), 0.05), out = []; let prev = null;
  const mid = l => (l.x0 + l.x1) / 2, centred = lines.length > 1 && lines.some(l => !near(l.x0, lines[0].x0, 1)) && lines.every(l => near(mid(l), mid(lines[0]), 1.2) && /^[-−\d.,]+$/.test(l.text));
  for (const l of lines) {
    if (prev && prev.page === l.page) { const step = (l.y - prev.y) / l.s, blank = Math.round(step / 1.35) - 1; if (blank > 0 && step > 2.2 && l.mono) for (let k = 0; k < Math.min(blank, 2); k++) out.push(''); }
    const lead = cw && l.mono > 0.6 && !centred ? Math.round((l.x0 - first) / cw) : 0;
    out.push(' '.repeat(Math.min(Math.max(lead, 0), 60)) + charsOf(l.u).map(c => c.c).join('').replace(/\u2009|\u202f/g, '')); prev = l;
  }
  return out.join('\n').replace(/^\n+|\s+$/g, '');
}

/* ---------- after the page: tables over two pages, samples, the title ---------- */
function split(rows) {
  return rows.flatMap(r => {
    const full = r.filter(c => c.ls?.length), n = Math.max(0, ...full.map(c => c.ls.length));
    if (n < 2 || r.some(c => c.rs > 1) || full.length < 2 || !full.every(c => c.ls.length === n && c.ls.every((l, i) => near(l.y, full[0].ls[i].y, 0.35 * l.s)))) return [r];
    if (!full.every(c => c.ls.slice(1).every((l, i) => c.ls[i].x1 + firstWord(l) + 0.3 * l.s < c.edge - 2))) return [r];
    return Array.from({ length: n }, (_, i) => r.map(c => (c.ls?.length ? c.part(c.ls[i]) : c)));
  });
}
function tables(bs) {
  const out = [];
  const top = c => (c.ls?.length ? wordsOf(c.ls[0]) : c.text).trim();
  const isIO = b => b.rows.slice(0, 2).some(r => r.some(c => IN.test(c.text.trim())) && r.some(c => OUT.test(c.text.trim())) || r.length > 1 && r.every(c => IN.test(top(c))));
  for (const b of bs) if (b.t === 'table' && !b.send && !isIO(b) && b.rows.length <= 3) b.rows = split(b.rows);
  for (const b of bs) {
    const last = out[out.length - 1];
    if (b.t === 'table' && last?.t === 'table' && last.page !== b.page && near(last.x0, b.x0, 4) && near(last.x1, b.x1, 4) && last.rows[0].length === b.rows[0].length && !b.side) {
      const again = b.rows[0].every((c, i) => c.text === last.rows[0][i]?.text);
      last.rows.push(...b.rows.slice(again ? 1 : 0)); last.page = b.page; continue;
    }
    if (b.t === 'table' && b.side && last?.side && last.page === b.page && near(last.x0, b.x0, 60)) { last.rows.push(...b.rows); continue; }
    if (b.t === 'table' && b.head == null) { const r = b.rows[0]; b.head = b.rows.length > 1 && r.length > 1 && r.every(c => c.bold || !c.text.trim()) && r.some(c => /\p{L}{3}/u.test(c.text)) || r.length > 1 && r.some(c => IN.test(c.text.trim())) && r.some(c => OUT.test(c.text.trim())); }
    out.push(b);
  }
  return out;
}
function samples(bs) {
  const out = [];
  let open = null; // a sample whose output has not come yet: it may stand in the next column or on the next page
  const add = pair => { const last = out[out.length - 1]; if (last?.t === 'io') last.pairs.push(pair); else out.push({ t: 'io', pairs: [pair] }); open = pair.in && !pair.out ? pair : null; };
  const trim = p => { p.in = p.in.replace(/^\n+|\s+$/g, ''); p.out = p.out.replace(/^\n+|\s+$/g, ''); return p; };
  const textOf = b => (b.t === 'pre' ? b.s : plainText(b.x)).trim();
  // Walks blocks that read "Input", its text, "Output", its text
  const pairsIn = (blocks, held = null) => {
    const got = [], rest = []; let pair = held, into = null;
    for (const b of blocks) {
      const s = b.t === 'p' || b.t === 'h' || b.t === 'pre' ? textOf(b) : null;
      const lines = b.t === 'pre' ? b.s.split('\n') : null, head = lines && lines.length > 1 && (IN.test(lines[0].trim()) || OUT.test(lines[0].trim()));
      const one = s && !s.includes('\n');
      if (one && IN.test(s)) { got.push(pair = { in: '', out: '' }); into = 'in'; }
      else if (one && OUT.test(s) && pair) into = 'out';
      else if (head) { for (const q of lines) { if (IN.test(q.trim())) { got.push(pair = { in: '', out: '' }); into = 'in'; } else if (OUT.test(q.trim()) && pair) into = 'out'; else if (into) pair[into] += (pair[into] ? '\n' : '') + q; else rest.push(b); } }
      else if (pair && into && s != null && b.t !== 'h' && (b.t === 'pre' || !pair[into])) pair[into] += (pair[into] ? '\n' : '') + (b.t === 'pre' ? b.s : s);
      else { rest.push(b); if (pair?.out) into = null; }
    }
    if (held) trim(held);
    const all = got.map(trim).filter(p => p.in || p.out), last = got.length ? got[got.length - 1] : held;
    return { got: all, rest, open: last && last.in && !last.out ? last : null };
  };
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    if (b.t === 'io') { b.pairs.forEach(add); continue; }
    if (b.t === 'table' && !b.send) {
      const headRow = b.rows.findIndex(r => r.some(c => IN.test(c.text.trim())) && r.some(c => OUT.test(c.text.trim()))), head = b.rows[headRow];
      const twice = !head && b.rows.length === 2 && b.rows[0].length === 2 && b.rows[0].every(c => /\d/.test(c.text) && IN.test(c.text.trim())) && b.rows[1].every(c => !OUT.test(wordsOf(c.ls?.[0] || { u: [] })) && !IN.test(wordsOf(c.ls?.[0] || { u: [] })));
      if (twice) { add({ in: b.rows[1][0].raw, out: b.rows[1][1].raw }); continue; } // a misprint: both columns are called input
      if (head && headRow < 2 && b.rows.length > headRow + 1) {
        const roles = r => r.map(c => (IN.test(c.text.trim()) ? 'in' : OUT.test(c.text.trim()) ? 'out' : 'note')); let at = roles(head);
        for (const r of b.rows.slice(headRow + 1)) { const again = roles(r); if (again.includes('in') && again.includes('out')) { at = again; continue; } const pair = { in: '', out: '' }; r.forEach((c, k) => { if (at[k] === 'note') { if (c.b.length && (!/^\d*$/.test(c.text) || c.b.some(x => x.t === 'fig'))) pair.note = c.b; } else if (at[k]) pair[at[k]] = c.raw; }); if (pair.in || pair.out) add(pair); }
        continue;
      }
      // one row: "Sample input 1 <text>" beside its output, or a column of input over output
      const cells = b.rows.flat(), chain = lists => { let on = null; return lists.map(l => { const f = pairsIn(l, on); on = f.open; return f; }); };
      let found = chain(cells.map(c => c.b));
      // whole samples side by side, each from top to bottom: its input, then its output
      const flat_ = b.rows.length > 1 && b.rows.every(r => r.length === b.rows[0].length), down = flat_ && b.rows[0].every(c => IN.test(c.text.trim())) && b.rows.some(r => r.every(c => OUT.test(c.text.trim())));
      if (down) found = b.rows[0].map((_, k) => pairsIn(b.rows.flatMap(r => r[k].b)));
      if (cells.length && found.some(f => f.got.length) && found.every(f => !f.rest.length)) { found.flatMap(f => f.got).forEach(add); continue; }
      const one = b.rows.length <= 2 && b.rows[0].length === 2 && cells.length >= 2 && cells.map(c => c.raw.split('\n'));
      if (one && IN.test(one[0][0].trim()) && OUT.test(one[1][0].trim()) && b.rows.length === 1) { add({ in: one[0].slice(1).join('\n').trim(), out: one[1].slice(1).join('\n').trim() }); continue; }
    }
    if (b.t === 'cols') {
      const was = open?.out; let on = open; const found = b.cols.map(c => { const f = pairsIn(c, on); on = f.open; return f; });
      if (found.some(f => f.got.length) || open && open.out !== was) { found.forEach(f => { f.got.forEach(add); out.push(...f.rest); }); continue; }
      out.push(...b.cols.flat()); continue;
    }
    // "Sample Input" as a heading, then the text; the same for the output
    const label = b.t === 'h' || b.t === 'p' ? textOf(b) : '';
    // both names in one line, the two texts below in a table
    const both = label.length < 70 && label.match(/^(\S.*?)\s+((?:sample |example |expected )?output\b.*)$/i), under = bs[i + 1];
    if (both && IN.test(both[1]) && OUT.test(both[2]) && under?.t === 'table' && under.rows.every(r => r.length === 2)) { under.rows.forEach(r => add({ in: r[0].raw, out: r[1].raw })); i++; continue; }
    const data = b => (b?.t === 'pre' ? b.s : b?.t === 'p' && /^[-−\d\s.,:+#*|]*\d[-−\d\s.,:+#*|]*$/.test(plainText(b.x)) ? plainText(b.x).replace(/−/g, '-').trim() : null);
    if (IN.test(label) && /sample|example|\d|예제|ulaz|input/i.test(label) && data(bs[i + 1]) != null) {
      const o = bs[i + 2], ol = o && (o.t === 'h' || o.t === 'p') ? textOf(o) : '';
      if (OUT.test(ol) && data(bs[i + 3]) != null) { add({ in: data(bs[i + 1]), out: data(bs[i + 3]) }); i += 3; continue; }
    }
    out.push(b);
  }
  if (!out.some(b => b.t === 'io' || b.send)) {
    const says = (b, w) => b?.t === 'p' && new RegExp(`(?:example|sample|above|below)[^.:]*\\b${w}\\b[^.:]*:?$|\\b${w}\\b[^.:]*(?:example|sample|above|below|follow)[^.:]*:?$`, 'i').test(textOf(b)), typed = b => b?.t === 'pre' && /\d/.test(b.s) && !/[;{}#]|\w\(/.test(b.s);
    out.forEach((b, i) => {
      if (!says(b, 'input') || says(b, 'output') || !typed(out[i + 1])) return;
      const k = out.findIndex((o, j) => j > i + 1 && j < i + 6 && says(o, 'output') && typed(out[j + 1]));
      if (k > 0) out[i + 1].send = [{ in: plainSigns(out[i + 1].s), out: plainSigns(out[k + 1].s) }];
    });
  }
  for (const b of out) if (b.t === 'io') for (const p of b.pairs) { p.in = plainSigns(p.in); p.out = plainSigns(p.out); }
  return out;
}
// Samples are fed to programs: typographic dashes, quotes and spaces go back to the plain ones
const plainSigns = s => s.replace(/[\u200b-\u200f\u2060\ufeff]/g, '').replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, ' ').replace(/[−–‐‑‒]/g, '-').replace(/—/g, '--').replace(/[“”„‟]/g, '"').replace(/[‘’‚‛]/g, "'").replace(/…/g, '...').replace(/ +$/gm, '');
const flat = s => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\d]+/gu, '');
// what oj.uz shows above the statement anyway
const KNOWN = /^((problem|task|zadatak|문제)\s*(name|title|id|이름)?|(time|memory|cpu|stack)\s*(limits?)?|(input|output|source|header|입력|출력)\s*(files?|code|filename|파일)?|(시간|메모리)\s*제한|programming languages?|languages?|points|score|marks|배점|feedback|grading( system)?|scoring|vrijeme|memorija|limits?|(vremensko|memorijsko) ograničenje)$/i;
const onlyFacts = t => !t.replace(/(maximum\s*)?(time|memory|stack|cpu|available memory|time of execution)\s*(limits?)?(\s*per\s*test|\s*\/\s*test)?\s*[:：]/gi, ' ').replace(/\b(time|memory|stack|cpu)\s*limits?|\/\s*test\b/gi, ' ').replace(/\d+([.,]\d+)?\s*(m?s|m?sec(onds?)?|milliseconds?|[mgk]i?b|(mega|giga|kilo)bytes?|points?)(?![\p{L}])/giu, ' ').replace(/[\s|,/.:;()–—-]+/g, '');
const known = s => { const m = /^([^:：]{3,24}?)\s*[:：]\s*(.*)$/s.exec(s.trim()); return !!m && m[2].length < 60 && KNOWN.test(m[1]); };
function heading(bs, title) {
  const names = [title, title.replace(/\(.*?\)/g, ''), title.match(/\((.*?)\)/)?.[1] || ''].map(flat).filter(t => t.length > 2);
  const text = b => (b.x ? plainText(b.x) : b.t === 'table' ? b.rows.flat().map(c => c.text).join(' ') : '').trim();
  const header = b => { const s = text(b); return s.length < 90 && /\b(english|korean|version|day \d|olympiad)\b|\d\.\d$/i.test(s) && names.some(n => new RegExp(`(^|[^\\p{L}])${n}([^\\p{L}]|$)`, 'iu').test(s)); };
  const named = b => { const t = flat(text(b)); return b.t !== 'table' && header(b) || t.length > 2 && names.some(n => t === n || t.includes(n) && t.length < n.length + (b.t === 'h' || b.c ? 40 : 9) || b.t === 'h' && n.includes(t) && t.length > 4) && b.t !== 'table'; };
  const lead = b => { const s = text(b), n = [title.replace(/\(.*?\)/g, '').trim()].find(n => n.length > 2 && s.toLowerCase().startsWith(n.toLowerCase())); return !!n && s.length < 130 && b.t !== 'table' && onlyFacts(s.slice(n.length)); };
  let from = 0;
  for (let i = 0; i < Math.min(bs.length, 9); i++) { if (lead(bs[i])) from = i + 1; if (named(bs[i])) from = i + 1; if (/^(list|io|pre)$/.test(bs[i].t) || text(bs[i]).length > 160 && bs[i].t !== 'table') break; }
  for (; from < bs.length; from++) {
    const b = bs[from], t = text(b);
    if (b.t === 'table' ? !(b.rows.length < 9 && (b.rows.every(r => KNOWN.test(r[0].text.trim().replace(/[:：]$/, ''))) || b.rows.flat().every(c => known(c.text)))) : !(known(t) || t && t.length < 90 && onlyFacts(t) || t.length < 130 && t.split(/(?=(?:Input|Output|Source|Time|Memory)\b)/).every(known))) break;
  }
  return bs.slice(from);
}
