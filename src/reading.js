// What the text of a page shows: the site's own statement, its PDF as text, a translation, and code in the
// viewer. The statement element gets a shadow root of its own for that. A lone slot in it means "as sent".
JST.reading = (() => {
  const { h } = JST, { $, $$ } = JST.readers, T = JST.text;
  const WHY = { scan: 'This PDF holds no text, only pictures or drawn shapes, so here is the file itself.', garbled: 'The letters in this PDF cannot be read as text, so here is the file itself.', long: 'This PDF is a whole booklet, so here is the file itself.' };
  let p = null; // the text on this page and what has been made of it so far
  const manual = new Map();

  const opened = new Set();
  const inside = node => { const sr = node.shadowRoot || node.attachShadow({ mode: 'open' }); opened.add(sr); return sr; };
  const own = l => !!$(`:scope > .lang > .lang-${l}`, p.node);
  const siteShows = () => $$(':scope > .lang > span', p.node).find(s => s.style.display && s.style.display !== 'none')?.className.replace('lang-', '') || document.documentElement.lang;
  const set = o => { Object.assign(p, o); paint(); };

  function show(m, cfg, act, id) {
    if (m.text) {
      if (p?.node !== m.text) {
        p = { node: m.text, made: {}, view: null, lang: null, pdf: null, from: null };
        const box = $(':scope > .lang', p.node); // AtCoder picks the language shown a moment after the page loads
        if (box) new MutationObserver(() => { if (!p.lone) paint(); }).observe(box, { attributes: true, attributeFilter: ['style'], subtree: true });
      }
      if (p.to && p.to !== cfg.lang) { p.made = {}; p.lang = null; p.alias = ''; }
      Object.assign(p, { m, cfg, act, id, to: cfg.lang, away: false });
      paint();
    }
    else if (p) { p.away = true; p.m.frame?.removeAttribute('data-jst-read'); } // on QOJ another tab of the problem is open; the statement waits
    codes(m, cfg, act);
  }

  function paint() {
    if (p.away) return;
    const { m, cfg, node, to } = p, sr = inside(node), failed = p.pdf?.state === 'fail';
    const asText = !!m.pdf && !failed && (p.view || (cfg.pdfText ? 'text' : 'pdf')) === 'text';
    if (asText && !p.pdf) readPdf();
    if (asText && p.pdf.state === 'done' && !p.made.pdf) p.made.pdf = T.fromPdf(p.pdf.data, p.act);
    const ready = asText ? p.made.pdf : m.pdf ? null : node;
    const from = !ready ? null : asText ? (p.pdf.from ??= JST.translate.detect(words(ready))) : own('en') ? 'en' : (p.from ??= JST.translate.detect(words(node)));
    const foreign = !!from && from !== to && !own(to) && !m.versions?.some(v => v.lang === to) && cfg.translate !== 'never';
    const lang = foreign ? p.lang || (cfg.translate === 'auto' && from !== 'en' ? 'new' : 'own') : 'own';

    let body = asText ? p.made.pdf : null, waiting = asText && !body;
    if (!asText && !m.pdf && (lang !== 'own' || (cfg.code && m.codey))) {
      body = p.made.copy;
      if (!body && !p.copying) { p.copying = true; const q = p; settled(node).then(() => { q.copying = false; q.made.copy = T.copyOf(node, JST.readers[q.act.site], q.act); if (p === q) paint(); }); }
    }
    const note = failed && cfg.pdfText && p.view !== 'pdf' ? h('p.by', {}, h('span', {}, WHY[p.pdf.why] || `The PDF could not be read as text. ${p.pdf.note || ''}`), !WHY[p.pdf.why] && h('button.chip', { type: 'button', onclick: () => { p.pdf = null; paint(); } }, 'Try again')) : null;
    if (body) { T.suit(body, cfg); body.dataset.show = lang; if (lang !== 'own') translate(body, from); }

    // only touch the tree when something else is to be seen
    const face = waiting ? 'wait' : body ? 'body' : note ? 'note' : 'own';
    if (p.face !== face || p.body !== body || !sr.firstChild || p.lone) {
      p.face = face; p.body = body; p.lone = false;
      const style = () => h('style', {}, ':host{display:block!important}' + T.css + JST.code.css), site = () => h('div.behind', {}, h('slot'));
      if (face === 'own') sr.replaceChildren(h('slot'));
      else if (face === 'note') sr.replaceChildren(style(), note, h('slot'));
      // QOJ keeps notes around the file, so only the file itself makes way
      else if (m.rest && m.pdf) sr.replaceChildren(...[style(), T.katex(), h('slot'), waiting ? T.wait('Reading the PDF', cfg.still) : body].filter(Boolean));
      else sr.replaceChildren(...[style(), T.katex(), waiting ? T.wait('Reading the PDF', cfg.still) : body, m.pdf && site()].filter(Boolean));
    }
    if (m.rest) m.frame?.toggleAttribute('data-jst-read', waiting || !!body);
    JST.shell.app?.toggleAttribute('data-pdf', !!m.pdf && !asText);
    p.shown = lang; named();
    switches({ asText, failed, foreign, from, lang, body });
  }
  const words = root => { const c = root.cloneNode(true); for (const e of $$('pre, code, .code, .katex, var, .m, script, style, .by, .lang-en', c)) e.remove(); return c.textContent.slice(0, 12000); };

  // The switches beside the title
  function switches({ asText, failed, foreign, from, lang, body }) {
    const { m, to } = p, groups = [], name = JST.translate.name;
    if (m.pdf && !failed) groups.push({ label: 'Statement as', items: [{ t: 'Text', on: asText, go: () => set({ view: 'text' }) }, { t: 'PDF', on: !asText, go: () => set({ view: 'pdf' }) }] });
    const site = (m.langs || []).length > 1 ? m.langs.map(l => ({ t: l.t, lang: l.lang, on: lang === 'own' && siteShows() === l.lang, go: () => { l.el.click(); setTimeout(() => set({ lang: 'own' }), 0); } })) : [];
    // the site's own versions come first; a machine translation is only offered into a language it does not have
    if (m.versions?.length) { const now = m.versions.find(v => v.on) || m.versions.find(v => from && v.lang === from); site.push(...m.versions.map(v => ({ t: v.t, lang: v.lang, href: v.href, title: 'Version on the site', on: v === now && lang === 'own', go: () => set({ lang: 'own' }) }))); for (const v of site) if (lang !== 'own' && v.lang === now?.lang) delete v.href; }
    const items = foreign ? [...(site.length ? site : [{ t: name(from), lang: from, on: lang === 'own', go: () => set({ lang: 'own' }) }]), { t: name(to), lang: to, title: 'Machine translation', on: lang === 'new', go: () => set({ lang: 'new' }) }, { t: 'Both', title: 'Each paragraph with its translation', on: lang === 'both', go: () => set({ lang: 'both' }) }] : site;
    if (items.length) groups.push({ label: 'Language', items });
    const copy = (body || !m.pdf || (asText && !failed)) && m.kind === 'problem' ? { t: 'Copy the statement as Markdown', off: !!m.pdf && !body, go: () => p.act.copy(T.markdown(p.body || T.copyOf(p.node, JST.readers[p.act.site], p.act), m.title)) } : null;
    JST.shell.modes(groups, copy);
  }

  /* ---------- PDF ---------- */
  function readPdf() {
    const q = p, url = JST.pdf.source(q.m.frame);
    q.pdf = { state: 'load' };
    for (const f of ['16px KaTeX_Main', 'italic 16px KaTeX_Math']) document.fonts.load(f).catch(() => {}); // formulas stay blank until these arrive
    (url ? JST.pdf.read(JST.pdf.key(q.m, url), url, q.m.title, JST.shell.lab()) : Promise.reject(new Error('Its address is missing.')))
      .then(data => { q.pdf = data.ok ? { state: 'done', data } : { state: 'fail', why: data.why }; }, e => { q.pdf = { state: 'fail', note: e.message }; })
      .then(() => { if (p === q && !p.lone) paint(); });
  }

  /* ---------- translation ---------- */
  function translate(body, from) {
    if (body.job) return;
    const q = p, line = h('p.by', { role: 'status' }), say = (...kids) => line.replaceChildren(...kids);
    const run = () => {
      body.job = true; say(h('span', {}, `Translating from ${JST.translate.english(from)}…`));
      JST.translate.fill(body, from, q.to, q.id + (body === q.made.pdf ? '#pdf' : ''), q.m.kind === 'problem' ? q.m.title : null).then(
        ({ n, title }) => { if (title) { q.alias = title; if (p === q) named(); } return n ? say(h('span', {}, 'Machine translation by Google. Formulas, samples and code are the original.')) : line.remove(); },
        e => { say(h('span', {}, e.message), h('button.chip', { type: 'button', onclick: run }, 'Try again')); });
    };
    line.className = 'by dst ok'; body.prepend(line); run();
  }
  const named = () => JST.shell.alias(p.shown !== 'own' && p.alias, p.to);
  // AtCoder writes its formulas, and turns its news from Markdown into a page, a moment after loading;
  // a copy made earlier would show the raw text
  const settled = node => new Promise(done => {
    const raw = () => (node.matches('.blog-post') && !node.firstElementChild) || $$('var', node).some(v => !v.firstElementChild) || $$('script[type^="math/tex"]', node).some(s => !T.drawn(s)) || $$('span, p, li, td', node).some(e => !e.closest('.katex, pre, code') && [...e.childNodes].some(c => c.nodeType === 3 && /\\\(|\\\[|\$[^$\s][^$]*\$/.test(c.data)));
    if (!raw()) return done();
    let quiet; const end = () => { clearTimeout(limit); clearTimeout(quiet); seen.disconnect(); done(); }, limit = setTimeout(end, $('script[type^="math/tex"]', node) || document.querySelector('script[src*="MathJax"]') ? 9000 : 3000);
    const seen = new MutationObserver(() => { clearTimeout(quiet); quiet = setTimeout(() => { if (!raw()) end(); }, 50); });
    seen.observe(node, { childList: true, subtree: true });
  });

  /* ---------- code on submission pages ---------- */
  // Only the code block is swapped; everything around it stays the site's own. That needs slots filled by hand.
  function codes(m, cfg, act) {
    for (const pre of m.codes || []) {
      const box = pre.parentElement, text = T.codeOf(pre), hint = `${m.language || ''} ${pre.className} ${pre.dataset.aceMode || ''} ${$('code', pre)?.className || ''}`, on = cfg.code && !!text && JST.code.guess(text, hint) !== 'text';
      if (!manual.has(box)) {
        if (!on || !/^(DIV|SECTION|ARTICLE|MAIN|SPAN|P)$/.test(box.tagName) || box.shadowRoot) continue;
        $('.source-code-expand-btn', box)?.addEventListener('click', () => manual.get(box).view?.toggleAttribute('data-short')); // AtCoder's own Expand works on the viewer too
        manual.set(box, { sr: box.attachShadow({ mode: 'open', slotAssignment: 'manual' }), pre, seen: new MutationObserver(() => deal(box)) });
      }
      const s = manual.get(box); box.toggleAttribute('data-jst-code', on);
      if (!on) { s.view = null; s.sr.replaceChildren(h('slot')); }
      else if (!s.view) { s.view = JST.code.view(text, { hint, act }); s.sr.replaceChildren(h('style', {}, ':host{font-size:var(--j-size)}' + JST.code.css), h('slot'), s.view, h('slot')); }
      deal(box); s.seen.observe(box, { childList: true });
    }
  }
  function deal(box) {
    const { sr, pre } = manual.get(box), slots = [...sr.querySelectorAll('slot')], all = [...box.childNodes].filter(n => n.nodeType === 1 || n.nodeType === 3), at = all.indexOf(pre);
    if (slots.length < 2 || at < 0) return slots[0].assign(...all);
    const rest = list => list.filter(n => !n.matches?.('.div-btn-copy, .source-code-for-copy, .copy-clipboard')); // the viewer has its own Copy
    slots[0].assign(...rest(all.slice(0, at))); slots[1].assign(...rest(all.slice(at + 1)));
  }

  // Everything back to how the site sent it
  function plain() {
    for (const sr of opened) sr.replaceChildren(h('slot'));
    p?.m?.frame?.removeAttribute('data-jst-read');
    if (p) { p.lone = true; if (p.pdf?.state === 'load') p.pdf = null; }
    for (const [box, s] of manual) { s.view = null; box.removeAttribute('data-jst-code'); s.sr.replaceChildren(h('slot')); deal(box); }
  }
  return { show, plain };
})();
