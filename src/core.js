// Settings, themes and small helpers. Shared by the sites, the popup and the Studio.
var JST = {
  THEMES: {
    // art: which gallery the background comes from. dark: page tone. title: has an opening title.
    anime: { name: 'Anime', note: 'Painted scenes under glass, film titles', art: 'scenes', dark: true, title: true },
    woodblock: { name: 'Woodblock', note: 'Prints by Hokusai and Kuniyoshi', art: 'prints', dark: false, title: true },
    manga: { name: 'Manga', note: 'Ink, screentone and loud lettering', art: 'scenes', dark: false, title: true },
    arcade: { name: 'Arcade', note: 'A 16-bit sky, stages and health bars', art: 'pixel', dark: true, title: true },
    news: { name: 'Newspaper', note: 'Your problem makes the front page', art: 'paper', dark: false, title: true },
    race: { name: 'Race day', note: 'Broadcast graphics and start lights', art: 'race', dark: true, title: true },
    blueprint: { name: 'Blueprint', note: 'Drawn to scale on cyan paper', art: 'grid', dark: true },
    midnight: { name: 'Midnight', note: 'Quiet dark, nothing moves', art: 'none', dark: true },
    daylight: { name: 'Daylight', note: 'Quiet light, nothing moves', art: 'none', dark: false },
  },
  VIEWS: {
    cinema: { name: 'Cinema', note: 'Title on the scene, problem list at the side' },
    split: { name: 'Split', note: 'Fits one screen, code box beside the statement on AtCoder' },
    focus: { name: 'Focus', note: 'One column, nothing but the statement' },
  },
  DEFAULTS: {
    v: 2,
    enabled: true,
    theme: 'anime',
    view: 'cinema',
    sites: { cses: true, ojuz: true, atcoder: true, qoj: true, dmoj: true },
    // which picture shows where; 'mine:<id>' is one of your own
    scenes: { home: 'sky-islands', easy: 'hill-town', medium: 'evening-line', hard: 'storm-dragon' },
    prints: { home: 'red-fuji', easy: 'kajikazawa', medium: 'great-wave', hard: 'skeleton' },
    solid: 35,        // glass: 0 is as clear as stays readable, 100 is solid
    motes: true,      // petals, rain, embers
    size: 17,         // statement text, px
    siteFont: false,  // keep the site's own font for statements
    intro: 'first',   // opening title: every | first (once per problem) | never
    moments: true,
    momentsInContest: false,
    rankUp: true,
    sound: false,
    volume: 60,
    japanese: true,
    countdown: true,
    darkPdf: true,
    pdfText: true,     // oj.uz and QOJ: PDF statements as text
    translate: 'auto', // auto (Japanese, Korean and so on) | ask | never
    lang: 'en',        // translate into
    code: true,        // the code viewer
    still: false,
    port: 27121,       // where cph-ng listens for problems
    css: '',
  },
  merge(saved) {
    const d = JST.DEFAULTS;
    let s = saved || {};
    if (s.v !== 2) s = s.sites ? { sites: s.sites, enabled: s.enabled } : {}; // 1.0 had other themes
    const out = { ...d, ...s, v: 2 };
    for (const k of ['sites', 'scenes', 'prints']) out[k] = { ...d[k], ...s[k] };
    if (!JST.THEMES[out.theme]) out.theme = d.theme;
    if (!JST.VIEWS[out.view]) out.view = d.view;
    for (const [kind, bank] of [['scenes', JST.SCENES], ['prints', JST.PRINTS]])
      for (const slot in out[kind]) if (bank && !bank[out[kind][slot]] && !/^mine:/.test(out[kind][slot])) out[kind][slot] = d[kind][slot];
    return out;
  },
  async load() { return JST.merge((await chrome.storage.local.get('settings')).settings); },
  save: settings => chrome.storage.local.set({ settings }),

  // PDFs already read, texts already translated and oj.uz submissions already looked at, so they open at once next time. The oldest make room.
  shelf: {
    LIMIT: { pdf: 80, tr: 200, sub: 500 },
    async get(kind, id) { const k = `${kind}:${id}`; return (await chrome.storage.local.get(k))[k]; },
    async put(kind, id, value) {
      const k = `${kind}:${id}`, all = 'shelf:' + kind, list = [...((await chrome.storage.local.get(all))[all] || []).filter(x => x !== k), k];
      const old = list.splice(0, Math.max(0, list.length - JST.shelf.LIMIT[kind]));
      if (old.length) await chrome.storage.local.remove(old);
      await chrome.storage.local.set({ [k]: value, [all]: list });
    },
  },

  // h('div.card', { onclick }, child, 'text'): strings always go in as text, never as markup
  h(tag, props, ...kids) {
    const [name, ...cls] = tag.split('.');
    const svg = /^(svg|path|circle|rect|g|line|polygon|polyline|text|defs|clipPath|use)$/.test(name);
    const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', name) : document.createElement(name);
    if (cls.length) el.setAttribute('class', cls.join(' '));
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') for (const p in v) el.style.setProperty(p, v[p]);
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(9).filter(k => k != null && k !== false && k !== ''));
    return el;
  },

  /* ---------- colour ---------- */
  color: (() => {
    const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const contrast = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return x > y ? x / y : y / x; };
    const over = (top, a, under) => top.map((c, i) => c * a + under[i] * (1 - a));
    const parse = s => { const n = parseInt(String(s).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const css = (c, a = 1) => `rgba(${c.map(Math.round).join(', ')}, ${+a.toFixed(3)})`;
    // Moves a colour towards white or black in small steps until it reads on every background given.
    const legible = (c, grounds, want, towards) => {
      for (let k = 0; k <= 1; k += 0.04) {
        const t = over(towards, k, c);
        if (grounds.every(g => contrast(t, g) >= want)) return t;
      }
      return towards;
    };
    // The thinnest coat of `paint` that keeps `ink` readable over the worst pixel behind it.
    const coat = (paint, ink, want, worst) => {
      let a = 0;
      while (a < 1 && contrast(ink, over(paint, a, worst)) < want) a += 0.01;
      return Math.min(1, a);
    };
    return { lum, contrast, over, parse, css, legible, coat };
  })(),

  // Glass colours for a picture: { tint, bright (its brightest blurred area), hero (its brightest area behind the title), accent }
  glass(pic, solid) {
    const C = JST.color, white = [255, 255, 255], ink = [240, 237, 248], muted = [186, 180, 206];
    const paint = pic.tint, least = Math.max(C.coat(paint, ink, 9, pic.bright), C.coat(paint, muted, 5, pic.bright));
    const a = least + (0.97 - least) * (solid / 100);
    const ground = C.over(paint, least, pic.bright), raised = C.over(white, 0.1, ground), grounds = [ground, raised, paint];
    const fit = (hex, want = 4.6) => C.css(C.legible(C.parse(hex), grounds, want, white));
    const accent = C.parse(pic.accent);
    return {
      '--j-bg': C.css(paint), '--j-surface': C.css(paint, a), '--j-solid': C.css(C.over(white, 0.05, paint)),
      '--j-raised': 'rgba(255, 255, 255, 0.075)', '--j-hover': 'rgba(255, 255, 255, 0.13)', '--j-line': 'rgba(255, 255, 255, 0.15)',
      '--j-code': C.css(C.over([0, 0, 0], 0.45, paint), 0.55), '--j-text': C.css(ink), '--j-muted': C.css(C.legible(muted, grounds, 4.6, white)),
      '--j-shade': Math.ceil(100 * C.coat(paint, ink, 4.6, pic.hero || [190, 190, 190])) + '%',
      '--j-link': fit(pic.accent), '--j-accent': C.css(accent), '--j-accent-ink': C.contrast(accent, white) > 4.5 ? '#fff' : '#120d1c',
      '--j-ok': fit('#5fdc9c'), '--j-bad': fit('#ff8593'), '--j-warn': fit('#ffc861'), '--j-info': fit('#a9b4ff'),
    };
  },

  art: (kind, id) => (kind === 'prints' ? JST.PRINTS : JST.SCENES)?.[id],
  url: p => (globalThis.chrome?.runtime?.getURL ? chrome.runtime.getURL(p) : '../' + p),
};
