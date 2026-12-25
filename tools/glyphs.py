#!/usr/bin/env python3
"""Builds pdf/glyphs.js: how to recognise formula letters that a PDF draws as plain shapes.

Many olympiad PDFs (IOI, APIO, ...) were printed from web pages, and their formulas are drawings with no
text behind them. The outlines are MathJax's or KaTeX's own, so each letter can be told by its sequence of
strokes and a few proportions. Only those measurements are stored here, never the outlines.

Usage (needs fonttools): glyphs.py <mathjax 2.7.9 svg fonts folder> <font files, .ttf or .otf ...>
"""
import pathlib, re, sys
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

out = pathlib.Path(__file__).parent.parent / 'pdf' / 'glyphs.js'
# r roman, b bold, i italic, B bold italic, c calligraphic, d double-struck and other AMS signs, t typewriter, x big signs
STYLE = {'Main-Regular': 'r', 'Math-Italic': 'i', 'AMS-Regular': 'd', 'Main-Bold': 'b', 'Math-BoldItalic': 'B', 'Caligraphic-Regular': 'c',
         'Size1-Regular': 'x', 'Size2-Regular': 'x', 'Size3-Regular': 'x', 'Size4-Regular': 'x', 'Typewriter-Regular': 't', 'Main-Italic': 'i'}
ENTRY = re.compile(r"0x([0-9A-F]+): \[(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),'([^']*)'\]")
# plain text, Greek, and the signs that turn up in problem statements
USED = [(0x21, 0x7e), (0xac, 0xb7), (0x338, 0x338), (0xd7, 0xd7), (0xf7, 0xf7), (0x391, 0x3f6), (0x2013, 0x2026), (0x2032, 0x2033), (0x210f, 0x2135), (0x2190, 0x21d5), (0x2200, 0x22ff), (0x2308, 0x230b), (0x25a0, 0x25ca), (0x2605, 0x2605), (0x2713, 0x2713), (0x27e8, 0x27ff), (0x2a00, 0x2ae0)]


def walk(d):
    """Contours of a MathJax path: for each, its strokes (L line, C curve) and the points they lead to, start first."""
    out, x, y = [], 0, 0
    for cmd, nums in re.findall(r'([MLHVQTCSZ])([^MLHVQTCSZ]*)', 'M' + d):
        n = [float(v) for v in re.findall(r'-?[\d.]+', nums)]
        if cmd == 'Z': continue
        step = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'Q': 4, 'T': 2, 'C': 6, 'S': 4}[cmd]
        for i in range(0, len(n), step):
            p = n[i:i + step]
            if cmd == 'H': x = p[0]
            elif cmd == 'V': y = p[0]
            else: x, y = p[-2:]
            if cmd == 'M': out.append(['', [(x, y)]])
            else: out[-1][0] += 'L' if cmd in 'LHV' else 'C'; out[-1][1].append((x, y))
    return out


class Strokes(BasePen):
    def __init__(self, glyphs): super().__init__(glyphs); self.out = []
    def _add(self, kind, p): self.out[-1][0] += kind; self.out[-1][1].append(p)
    def _moveTo(self, p): self.out.append(['', [p]])
    def _lineTo(self, p): self._add('L', p)
    def _curveToOne(self, a, b, c): self._add('C', c)
    def _qCurveToOne(self, a, b): self._add('C', b)


def signature(contours):
    """The same for every way of writing an outline: closing lines spelled out, and no matter which point comes first."""
    pts = [p for _, ps in contours for p in ps]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    l, r, b, t = min(xs), max(xs), min(ys), max(ys); eps = 0.0025 * max(r - l, t - b)
    seq, dots = [], []
    for kinds, ps in contours:
        shut = abs(ps[0][0] - ps[-1][0]) + abs(ps[0][1] - ps[-1][1]) < eps
        ring = kinds if shut else kinds + 'L'
        seq.append(min(ring[i:] + ring[:i] for i in range(len(ring))) if ring else ''); dots += ps[:-1] if shut and len(ps) > 1 else ps
    if r == l or t == b or not dots: return None
    nx, ny = [(p[0] - l) / (r - l) for p in dots], [(p[1] - b) / (t - b) for p in dots]
    return '/'.join(seq), (l, b, r, t), (sum(nx) / len(nx), sum(ny) / len(ny), sum(x * y for x, y in zip(nx, ny)) / len(nx))


def fnv(s):
    h = 0x811c9dc5
    for ch in s: h = ((h ^ ord(ch)) * 0x01000193) & 0xffffffff
    return h


table, seen = {}, set()
def add(c, style, w, contours, unit=1):
    if not contours or not any(a <= c <= b for a, b in USED): return
    sig = signature([(k, [(x * unit, y * unit) for x, y in ps]) for k, ps in contours])
    if not sig or len(sig[0]) < 4: return
    seq, box, mean = sig
    row = [chr(c), style, *(round(v) for v in (w * unit, *box)), *(round(v * 1000) for v in mean)]
    key = (seq, c, *(v // 6 for v in row[3:]))
    if key in seen: return
    seen.add(key); table.setdefault(fnv(seq), []).append(row)


for folder in sorted(pathlib.Path(sys.argv[1]).glob('*/*')):
    style = STYLE.get(f'{folder.parent.name}-{folder.name}')
    for f in sorted(folder.glob('*.js')) if style else []:
        for code, _, _, w, _, _, d in ENTRY.findall(f.read_text(encoding='utf8')):
            if d: add(int(code, 16), style, float(w), walk(d))
for f in sys.argv[2:]:
    style = STYLE.get(re.sub(r'^\w+?_|\.\w+$', '', pathlib.Path(f).name))
    if not style: continue
    font = TTFont(f); glyphs = font.getGlyphSet()
    for c, name in font.getBestCmap().items():
        pen = Strokes(glyphs); glyphs[name].draw(pen)
        add(c, style, glyphs[name].width, pen.out, 1000 / font['head'].unitsPerEm)

rows = [f"{h:x}:" + '|'.join(','.join(['%x' % ord(e[0]), e[1], *map(str, e[2:])]) for e in es) for h, es in sorted(table.items())]
out.write_text("""// Measurements of the letters in MathJax 2.7.9 (Apache-2.0) and KaTeX (MIT), made by tools/glyphs.py. Each row:
// a hash of the outline's strokes, then per letter: code, style, advance, left, bottom, right, top (1/1000 em) and
// the average place of its points across, up, and both multiplied (1/1000 of its box).
export const LETTERS = `
""" + '\n'.join(rows) + "\n`;\n", encoding='utf8')
print(sum(map(len, table.values())), 'letters,', len(table), 'stroke sequences,', max(map(len, table.values())), 'share the most common one,', out.stat().st_size, 'bytes')
