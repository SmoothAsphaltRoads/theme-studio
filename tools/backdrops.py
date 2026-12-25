#!/usr/bin/env python3
"""Draws the two backdrops that are made by code: python3 tools/backdrops.py <folder with the originals>

pixel.webp: a painting rebuilt as pixel art (small grid, few colours), saved small and scaled up by the browser.
race.webp:  long-exposure light trails on a night circuit, drawn from scratch.
"""
import os, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'backdrops')
os.makedirs(OUT, exist_ok=True)


def pixel():
    im = Image.open(os.path.join(SRC, 'comet.webp')).convert('RGB')
    im = ImageEnhance.Color(im).enhance(1.45)
    im = ImageEnhance.Contrast(im).enhance(1.18)
    w, h = 384, 216
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.BOX)
    im = im.crop(((im.width - w) // 2, (im.height - h) // 2, (im.width - w) // 2 + w, (im.height - h) // 2 + h))
    im = im.filter(ImageFilter.UnsharpMask(1, 90, 2))
    # an ordered 4x4 pattern between few colours is what makes old hardware skies look the way they do
    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.47
    a = np.asarray(im).astype(float) + np.tile(bayer, (h // 4, w // 4))[..., None] * 20
    im = Image.fromarray(a.clip(0, 255).astype('uint8'))
    im = im.quantize(28, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGB')
    im.save(os.path.join(OUT, 'pixel.webp'), lossless=True, method=6)


def race():
    W, H = 960, 540                                    # soft light needs no more; enlarged at the end
    rng = np.random.default_rng(7)
    hor, vx = 0.15 * H, 0.95 * W                       # horizon and vanishing point
    top = int(hor) + 1
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    out = np.array([9, 11, 18], np.float32) + np.exp(-((y - hor) / 45) ** 2)[..., None] * np.array([46, 40, 58], np.float32)
    # everything below works on the road only
    y, x = y[top:], x[top:]
    d = (y - hor) / (H - hor)
    bend = lambda t: vx - 330 * np.sin(np.minimum(t, 1.1) * 2.5) ** 1.0 + 60 * t ** 2 - 210 * t ** 1.3
    wide = lambda t: 9 + 430 * t ** 1.2
    road = out[top:]
    road += (14 + 16 * (1 - d) + rng.normal(0, 2.4, d.shape).astype(np.float32))[..., None] * np.array([1, 1.02, 1.12], np.float32)
    # kerbs, red and white, getting smaller with distance
    band = np.floor(9 / (d + 0.055)) % 2 == 0
    for side in (-1, 1):
        near = np.abs(x - bend(d) - side * wide(d)) < 2.5 + 17 * d
        road[near & band] = [150, 18, 26]
        road[near & ~band] = [170, 172, 178]
    road *= 0.35 + 0.65 * np.sqrt(d)[..., None]
    # light trails: tail lights going away, headlights coming back. Each lamp only covers a thin strip.
    light = np.zeros((H, W, 3), np.float32)
    rows = np.arange(top, H, dtype=np.float32)
    for i in range(64):
        away = i % 5 != 0
        off = rng.uniform(-0.2, 0.86) if away else rng.uniform(-0.86, -0.06)
        c = np.array([255, 26, 34] if away and i % 7 else [255, 176, 82] if away else [232, 240, 255], np.float32) * rng.uniform(0.35, 1)
        t0 = rng.uniform(0, 0.55); t1 = min(1.2, t0 + rng.uniform(0.35, 0.8)); lift = rng.uniform(0.012, 0.085)
        dd = np.clip((rows + lift * H * (rows - hor) / (H - hor) - hor) / (H - hor), 0, 1.15)
        path, w = bend(dd) + off * wide(dd), 0.5 + 2.7 * dd
        fade = np.clip((dd - t0) / 0.07, 0, 1) * np.clip((t1 - dd) / 0.1 + 0.2, 0, 1)
        for r, (px, pw, f) in enumerate(zip(path, w, fade)):
            lo, hi = max(0, int(px - 3 * pw)), min(W, int(px + 3 * pw) + 2)
            if f > 0 and hi > lo:
                light[top + r, lo:hi] += (np.exp(-((np.arange(lo, hi) - px) / pw) ** 2) * f)[:, None] * c
    for _ in range(26):                                # floodlights along the stands
        fx, fy = int(rng.uniform(4, W - 4)), int(hor - rng.uniform(4, 32))
        yy, xx = np.mgrid[-4:5, -4:5]
        patch = np.exp(-(xx ** 2 + yy ** 2) / 3.0)[..., None] * np.array([255, 236, 205]) * rng.uniform(0.6, 1.4)
        y0, x0 = max(0, fy - 4), max(0, fx - 4)
        part = light[y0:fy + 5, x0:fx + 5]; part += patch[:part.shape[0], :part.shape[1]]
    img = Image.fromarray(np.clip(light, 0, 255).astype('uint8'))
    bloom = sum(np.asarray(img.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) * g for r, g in ((2.5, 1.0), (11, 0.95), (35, 0.9)))
    out = 255 * (1 - np.exp(-(out + light + bloom) / 175))
    Image.fromarray(np.clip(out, 0, 255).astype('uint8')).resize((1920, 1080), Image.LANCZOS).save(os.path.join(OUT, 'race.webp'), quality=84, method=5)


pixel()
race()
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
