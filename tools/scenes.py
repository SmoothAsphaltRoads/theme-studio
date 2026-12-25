#!/usr/bin/env python3
"""Builds assets/scenes, assets/prints and src/scenes.js from the original pictures.

    python3 tools/scenes.py <folder with the originals>

For each picture it writes the picture itself, a small blurred copy (the frost behind glass) and a
thumbnail, and measures the colours JST.glass needs to keep text readable on top.
Needs Pillow and numpy.
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

Image.MAX_IMAGE_PIXELS = None
SRC, ROOT = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = json.load(open(os.path.join(ROOT, 'tools', 'catalog.json')))


def load(e):
    im = Image.open(os.path.join(SRC, e['src']))
    im = im.convert('RGB')
    if 'sheets' in e:  # a triptych: join the three sheets without the pale gaps between them
        parts = [im.crop(tuple(b)) for b in e['sheets']]
        im = Image.new('RGB', (sum(p.width for p in parts), min(p.height for p in parts)))
        x = 0
        for p in parts:
            im.paste(p, (x, 0)); x += p.width
    if 'crop' in e:
        w, h = im.size
        x0, y0, x1, y1 = e['crop']
        im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
    if 'grade' in e:  # [colour, contrast], for a picture that came out flat
        im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(e['grade'][0])).enhance(e['grade'][1])
    return im


def lum(a):
    a = a / 255.0
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    return a @ np.array([0.2126, 0.7152, 0.0722])


def frost(im):
    """The copy seen through the glass: blurred, richer in colour, and dark enough that the glass
    itself can stay clear. src/own.js does the same to people's own pictures."""
    small = im.resize((320, round(320 * im.height / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
    a = np.asarray(ImageEnhance.Color(small).enhance(1.5)).astype(float)
    k = 1.0
    while np.quantile(lum(a * k), 0.995) > 0.1:
        k -= 0.01
    a = a * k
    order = np.argsort(lum(a).ravel())
    bright = a.reshape(-1, 3)[order[int(len(order) * 0.995)]]
    return Image.fromarray(a.round().astype('uint8')), [round(c) for c in bright]


def hero(im):
    """How bright the picture gets where the title sits: it decides how dark the shade there must be."""
    a = np.asarray(im.resize((480, round(480 * im.height / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2))).astype(float)
    h, w = a.shape[:2]
    part = a[int(h * .1):int(h * .36), int(w * .04):int(w * .6)].reshape(-1, 3)
    return [round(c) for c in part[np.argsort(lum(part))[int(len(part) * .95)]]]


def build(job):
    kind, id_, e = job
    base, src = os.path.join(ROOT, 'assets', kind), os.path.join(SRC, e['src'])
    if not os.path.exists(src):
        return kind, id_, None, 'missing'
    im = load(e)
    big = os.path.join(base, id_ + '.webp')
    fresh = os.path.exists(big) and os.path.getmtime(big) > os.path.getmtime(src) and '--all' not in sys.argv
    soft, bright = frost(im)
    soft.save(os.path.join(base, 'soft', id_ + '.webp'), quality=80, method=5)
    if not fresh:  # writing the files is the slow part; measuring is quick
        scale = 1920 / im.width
        out = im.resize((1920, round(im.height * scale)), Image.LANCZOS)
        if scale > 1:
            out = out.filter(ImageFilter.UnsharpMask(1.6, 70, 2))
        out.save(big, quality=e.get('q', 82), method=5)
        im.resize((480, round(480 * im.height / im.width)), Image.LANCZOS).save(os.path.join(base, 'thumb', id_ + '.webp'), quality=74, method=5)
    info = {'name': e['name'], 'note': e['note'], 'mood': e['mood'], 'accent': e['accent'], 'tint': e.get('tint', [18, 16, 30]), 'bright': bright, 'hero': hero(im), 'pos': e.get('pos', '50% 50%'), 'motes': e.get('motes', '')}
    return kind, id_, info, f"{'kept' if fresh else 'built'} {os.path.getsize(big) // 1024} KB"


def main():
    out = {'scenes': {}, 'prints': {}}
    for kind in CATALOG:
        for d in ('soft', 'thumb'):
            os.makedirs(os.path.join(ROOT, 'assets', kind, d), exist_ok=True)
    with ProcessPoolExecutor(4) as pool:  # four at a time: the largest scans need a lot of memory
        for kind, id_, info, note in pool.map(build, [(k, i, e) for k, items in CATALOG.items() for i, e in items.items()]):
            print(id_, note)
            if info:
                out[kind][id_] = info

    with open(os.path.join(ROOT, 'src', 'scenes.js'), 'w') as f:
        f.write('// Written by tools/scenes.py. bright and hero are measured from each picture.\n')
        for name, kind in (('SCENES', 'scenes'), ('PRINTS', 'prints')):
            f.write(f'JST.{name} = {{\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in out[kind].items()) + '};\n')


if __name__ == '__main__':
    main()
