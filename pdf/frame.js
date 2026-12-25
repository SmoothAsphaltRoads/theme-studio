// Runs in a hidden frame of its own, so a long statement never makes the page stutter. The page sends
// the bytes of one PDF; back come blocks of text and the pictures, cut out. Nothing leaves the browser.
import * as pdfjs from './lib/pdf.min.mjs';
import { face, trace } from './trace.js';
import { layout } from './layout.js';

const at = path => new URL(path, import.meta.url).href, { OPS, AnnotationMode } = pdfjs, SCALE = 3;
pdfjs.GlobalWorkerOptions.workerSrc = at('lib/pdf.worker.min.mjs');
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

async function convert(data, title) {
  const doc = await pdfjs.getDocument({
    data, cMapUrl: at('lib/cmaps/'), cMapPacked: true, standardFontDataUrl: at('lib/standard_fonts/'), wasmUrl: at('lib/wasm/'), useWasm: false,
    fontExtraProperties: true, verbosity: 0,
  }).promise;
  if (doc.numPages > 30) return { ok: false, why: 'long' };
  const apple = /Quartz/.test((await doc.getMetadata().catch(() => null))?.info?.Producer || '');
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n), view = page.getViewport({ scale: 1 }), list = await page.getOperatorList({ annotationMode: AnnotationMode.ENABLE });
    // the browser hands a font over a moment after the page that uses it
    const used = new Set(list.fnArray.flatMap((f, i) => (f === OPS.setFont ? [list.argsArray[i][0]] : [])));
    await within(Promise.all([...used].map(id => new Promise(r => page.commonObjs.get(id, r)))), 5000);
    const fonts = {}, fontOf = id => (fonts[id] ||= face(page.commonObjs.has(id) ? page.commonObjs.get(id) : null, id, apple));
    pages.push({ n, w: view.width, h: view.height, ...trace(list, OPS, fontOf, view.transform) });
  }
  const out = layout(pages, { title });
  return out.ok ? { ok: true, blocks: out.blocks, pics: await pictures(doc, out.blocks, out.size) } : out;
}

// Finds every picture in the text, draws its page once and cuts the pictures out of it
async function pictures(doc, blocks, size) {
  const jobs = new Map(), pics = [];
  const want = (page, box, put) => { if (!jobs.has(page)) jobs.set(page, []); jobs.get(page).push({ box, put }); };
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    if (o.t === 'fig') return want(o.page, o.box, k => { o.pic = k; delete o.box; delete o.page; });
    if (Array.isArray(o) && /p/.test(o[1]) && typeof o[2]?.[6] === 'number') { const [page, x0, y0, x1, y1, base, s] = o[2]; return want(page, [x0, y0, x1, y1], k => { o[2] = { pic: k, h: (y1 - y0) / s, down: (y1 - base) / s }; }); }
    for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v);
  })(blocks);
  for (const [n, list] of jobs) {
    const page = await doc.getPage(n), view = page.getViewport({ scale: SCALE }), canvas = document.createElement('canvas');
    canvas.width = Math.ceil(view.width); canvas.height = Math.ceil(view.height);
    // 'print' because a hidden frame gets no animation frames to draw in
    await page.render({ canvas, viewport: view, intent: 'print', annotationMode: AnnotationMode.ENABLE, background: '#fff' }).promise;
    for (const { box, put } of list) { const p = cut(canvas, box, size); if (p) { put(pics.length); pics.push(p); } else put(-1); }
    canvas.width = 0;
  }
  return pics;
}

function cut(from, [x0, y0, x1, y1], size) {
  const pad = 1.5, X = Math.max(0, Math.floor((x0 - pad) * SCALE)), Y = Math.max(0, Math.floor((y0 - pad) * SCALE)), W = Math.min(from.width - X, Math.ceil((x1 - x0 + 2 * pad) * SCALE)), H = Math.min(from.height - Y, Math.ceil((y1 - y0 + 2 * pad) * SCALE));
  if (W < 2 || H < 2) return null;
  const img = from.getContext('2d').getImageData(X, Y, W, H), d = img.data;
  // the part that is not empty paper, and whether this is a drawing or a photo
  let a = W, b = H, c = -1, e = -1, ink = 0; const tones = new Set();
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    if (Math.min(d[i], d[i + 1], d[i + 2]) > 246) continue;
    ink++; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y;
    if ((x + y * 7) % 5 === 0) tones.add((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4);
  }
  if (c < 0) return null;
  a = Math.max(0, a - 2); b = Math.max(0, b - 2); c = Math.min(W - 1, c + 2); e = Math.min(H - 1, e + 2);
  const w = c - a + 1, h = e - b + 1, art = ink < 0.62 * w * h && tones.size < 260, out = document.createElement('canvas'), g = out.getContext('2d');
  out.width = w; out.height = h;
  // a drawing loses its white paper, so it sits on any theme
  if (art) for (let i = 0; i < d.length; i += 4) { const k = 255 - Math.min(d[i], d[i + 1], d[i + 2]); if (!k) { d[i + 3] = 0; continue; } for (let j = 0; j < 3; j++) d[i + j] = 255 - (255 - d[i + j]) * 255 / k; d[i + 3] = k; }
  g.putImageData(img, -a, -b);
  return { src: art ? out.toDataURL('image/png') : out.toDataURL('image/webp', 0.9), w: +(w / SCALE / size).toFixed(2), r: +(w / h).toFixed(4), art };
}

addEventListener('message', async e => {
  const port = e.ports[0], job = e.data;
  if (!/^https:\/\/(oj\.uz|(www\.)?qoj\.ac)$/.test(e.origin) || !port || !(job?.pdf instanceof ArrayBuffer)) return;
  try { port.postMessage(await convert(new Uint8Array(job.pdf), String(job.title || ''))); }
  catch (err) { port.postMessage({ ok: false, why: 'error', note: String(err?.message || err) }); }
});
