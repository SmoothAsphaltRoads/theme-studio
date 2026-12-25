// Starts on every page of the sites: picks the look, waits for the page, and hands it to the shell.
(() => {
  const site = JST.readers.of(location.hostname);
  if (!site || !/html/.test(document.contentType)) return; // the browser also starts this on a PDF or a picture opened by itself
  const reader = JST.readers[site], html = document.documentElement, path = location.pathname, { $, $$, txt } = JST.readers, { h, look } = JST;
  let cfg, memo = {}, mine = {}, model = null, ready = false, opened = null;

  const active = () => cfg.enabled && cfg.sites[site];
  const remember = () => { try { localStorage.setItem('jst-cache', JSON.stringify(cfg)); } catch { /* storage is off */ } };

  /* ---------- the page ---------- */
  function render() {
    if (!active()) return look.undress();
    look.fonts();
    if (!document.body) return look.dress(cfg, site, null, mine);
    if (!ready) return look.backdrop(cfg, null, look.dress(cfg, site, null, mine));
    try {
      model = reader.page(path, memo);
      const data = reader.nav(path);
      const pic = look.dress(cfg, site, model, mine);
      if (model.kind === 'home') model.show = countdown(model.upcoming[0]);
      if (site === 'atcoder' && model.kind === 'problem' && model.span && !model.live) model.asks = JST.lookup.parts(model.id);
      if (site === 'ojuz' && model.kind === 'problem') model.sewn = JST.stitch.card(model.id, active);
      const typing = !!JST.shell.root?.activeElement?.closest('.tabs');
      const app = JST.shell.draw(reader, site, model, data, cfg, act);
      app.querySelector('.nav > .wrap').dataset.date = [model.live ? 'Live edition' : 'Daily edition', new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 'Price: one submission'].join('  ·  ');
      look.backdrop(cfg, model, pic);
      // people's own pictures are stored one by one, so a page only loads the one it shows
      if (pic?.own && !pic.art) chrome.storage.local.get('pic:' + pic.own).then(s => { const got = s['pic:' + pic.own]; if (got && mine[pic.own]) { Object.assign(mine[pic.own], got); look.backdrop(cfg, model, { ...pic, ...got }); } });
      if (model.facts) { const s = model.facts.find(f => f[0] === 'Success'); if (s) app.querySelector('[data-k=success]')?.style.setProperty('--v', parseFloat(s[1]) / 100); }
      JST.shell.followScores(model);
      JST.reading.show(model, cfg, act, site + path);
      if (site === 'atcoder') ink();
      if (site === 'qoj' || site === 'dmoj') JST.hue.follow(reader.ready());
      if (site === 'qoj') tabbed(typing);
      if (sending) busy();
      if (model.store) keep(model.store);
    } catch (e) {
      // Whatever went wrong, the site itself must keep working.
      console.error('[Judge Studio]', e);
      look.undress();
    }
  }
  // QOJ keeps the sections of a problem on one page. Its script only moves the class "active", so that is what to watch.
  let strip = null;
  const open = () => $$('.uoj-content ul.nav-tabs a.active, .uoj-content .tab-pane.active').map(e => e.id || e.getAttribute('href')).join();
  function tabbed(focus) {
    if (focus) JST.shell.app.querySelector('.tabs [aria-current]')?.focus();
    const box = $('.uoj-content ul.nav-tabs'); if (!box || strip) return;
    strip = box; let was = open();
    const seen = new MutationObserver(() => { const now = open(); if (now === was || !$('.uoj-content .tab-content > .tab-pane.active')) return; was = now; if (active()) render(); });
    for (const p of [box, ...$$('.uoj-content .tab-content > .tab-pane')]) seen.observe(p, { subtree: p === box, attributes: true, attributeFilter: ['class'] });
  }
  const act = {
    palette: () => palette(), quick: e => quick(e), send: () => send(),
    site,
    async copy(text) { try { await navigator.clipboard.writeText(text); } catch { const t = h('textarea'); t.value = text; JST.shell.over.append(t); t.select(); document.execCommand('copy'); t.remove(); } },
  };
  function keep(store) { Object.assign(memo, store); chrome.storage.local.set({ memo }); }

  // A task page knows its neighbours only once the list has been seen: fetch it once, then remember it.
  async function learn() {
    if (!model?.wantsList || !/^(cses|atcoder)$/.test(site) || (site === 'cses' && !/^\/problemset\//.test(path))) return;
    try {
      const url = site === 'cses' ? '/problemset/' : `/contests/${model.contest}/tasks`;
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok) return;
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      if (site === 'cses') { const chapters = reader.chapters(doc); if (!chapters.length) return; keep({ cses: { at: Date.now(), me: reader.me(), chapters } }); }
      else { const tasks = reader.tasks(doc); if (!tasks.length) return; keep({ atcoder: { ...memo.atcoder, [model.contest]: { at: Date.now(), tasks } } }); }
      await opened; // a redraw in the middle would cut the opening title short
      if (active()) render();
    } catch { /* offline: the page works without it */ }
  }

  // The opening title: once per problem unless asked otherwise, never during a contest, a reload or the back button
  function opening() {
    if (model?.kind !== 'problem' || !JST.shell.app || model.live || cfg.intro === 'never' || document.hidden) return;
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
    const id = `${site}:${model.id}`, seen = memo.seen || [];
    if (cfg.intro === 'first' && seen.includes(id)) return;
    if (!seen.includes(id)) keep({ seen: [...seen.slice(-1500), id] });
    return JST.moments.open(model, cfg);
  }

  /* ---------- AtCoder extras ---------- */
  function countdown(next) {
    if (!next || !cfg.countdown) return null;
    const num = h('span.clock'), box = h('div.soon', {}, h('p.kicker', {}, h('span', {}, 'Next contest'), h('a', { href: next.href }, next.t)), num);
    const part = (v, u) => h('span', {}, String(v).padStart(2, '0'), h('small', {}, u));
    const tick = () => {
      if (!box.isConnected && tick.shown) return clearInterval(tick.id);
      tick.shown = box.isConnected;
      const s = Math.max(0, Math.floor((next.at - Date.now()) / 1000)), d = Math.floor(s / 86400);
      num.replaceChildren(...[d && part(d, d === 1 ? 'day' : 'days'), part(Math.floor(s / 3600) % 24, 'h'), part(Math.floor(s / 60) % 60, 'min'), part(s % 60, 's')].filter(Boolean));
    };
    tick(); tick.id = setInterval(tick, 1000);
    return box;
  }
  // Top users pick any name colour; note how light it is so the stylesheet can back it where needed
  function ink() {
    for (const e of $$('.username > span[style*="color"]:not([data-jst-ink])')) {
      const c = e.style.color.match(/[\d.]+/g);
      if (c) { const l = JST.color.lum(c.map(Number)); e.dataset.jstInk = l < 0.145 ? 'dark' : l < 0.18 ? 'low' : l < 0.45 ? 'mid' : 'light'; }
    }
    const table = $('#vue-standings'); // filled in, and re-paged, by the site after load
    if (table && !ink.on) { ink.on = new MutationObserver(() => { clearTimeout(ink.t); ink.t = setTimeout(ink, 200); }); ink.on.observe(table, { childList: true, subtree: true }); }
  }

  /* ---------- jump to a problem ---------- */
  function known() {
    const all = [];
    for (const c of memo.cses?.chapters || []) for (const p of c.items) all.push({ t: p.t, sub: c.name, href: 'https://cses.fi' + p.href, site: 'cses', state: p.state });
    for (const [c, v] of Object.entries(memo.atcoder || {})) for (const p of v.tasks) all.push({ t: `${p.no} - ${p.t}`, sub: c.toUpperCase(), href: 'https://atcoder.jp' + p.href, site: 'atcoder' });
    for (const p of memo.ojuz?.items || []) all.push({ t: p.t, sub: p.sub, href: 'https://oj.uz' + p.href, site: 'ojuz' });
    for (const p of memo.qoj?.items || []) all.push({ t: p.t, sub: p.sub, href: 'https://qoj.ac' + p.href, site: 'qoj' });
    for (const p of memo.dmoj?.items || []) all.push({ t: p.t, sub: p.sub, href: 'https://dmoj.ca' + p.href, site: 'dmoj' });
    return all.sort((a, b) => (b.site === site) - (a.site === site));
  }
  function palette() {
    const over = JST.shell.over;
    if (!over || over.querySelector('.palette')) return;
    const all = known(), list = h('ul', { role: 'listbox' }), from = document.activeElement;
    const close = () => { box.remove(); from?.focus?.(); };
    const show = q => {
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const hit = all.filter(p => { const s = `${p.t} ${p.sub}`.toLowerCase(); return words.every(w => s.includes(w)); }).sort((a, b) => (words[0] ? b.t.toLowerCase().startsWith(words[0]) - a.t.toLowerCase().startsWith(words[0]) : 0)).slice(0, 9);
      if (/^(qoj|dmoj)$/.test(site) && q.trim()) hit.push({ t: `Search ${reader.brand} for “${q.trim()}”`, sub: 'All problems', href: `/problems${site === 'dmoj' ? '/' : ''}?search=${encodeURIComponent(q.trim())}` });
      list.replaceChildren(...(hit.length ? hit.map((p, i) => h('li', { role: 'option', 'aria-selected': String(i === 0) }, h('a', { href: p.href }, h('b', {}, p.t), h('span', {}, p.sub)))) : [h('li.empty', {}, all.length ? 'No problem by that name' : 'Open a problem list once and its problems show up here')]));
    };
    const input = h('input', {
      type: 'text', placeholder: 'Problem name', 'aria-label': 'Problem name', oninput: () => show(input.value),
      onkeydown: e => {
        e.stopPropagation();
        const items = [...list.querySelectorAll('[role=option]')], at = items.findIndex(x => x.getAttribute('aria-selected') === 'true');
        if (e.key === 'Escape') close();
        else if (e.key === 'Enter') { const link = items[at]?.querySelector('a'); if (link) location.href = link.href; }
        else if (/^Arrow(Down|Up)$/.test(e.key) && items.length) { e.preventDefault(); const to = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((x, i) => x.setAttribute('aria-selected', String(i === to))); }
      },
    });
    const box = h('div.palette', { onclick: e => { if (e.target === box) close(); } }, h('div.sheet2', { role: 'dialog', 'aria-label': 'Jump to a problem' }, h('label', {}, JST.shell.icon('find', 18), input), list));
    over.append(box); show(''); input.focus();
  }

  /* ---------- the quick panel ---------- */
  function quick() {
    const over = JST.shell.over, old = over.querySelector('.quickbox');
    if (old) return old.remove();
    const change = o => { cfg = { ...cfg, ...o }; JST.save(cfg); render(); quick(); };
    const pick = (all, key) => h('div.opts', {}, Object.entries(all).map(([id, x]) => h('button', { type: 'button', 'aria-pressed': String(cfg[key] === id), onclick: () => change({ [key]: id }) }, x.name)));
    over.append(h('div.quickbox', { role: 'dialog', 'aria-label': 'Look and layout' },
      h('h2', {}, 'Theme'), pick(JST.THEMES, 'theme'), h('h2', {}, 'Layout'), pick(JST.VIEWS, 'view'),
      h('div.row', {}, h('button.more', { type: 'button', onclick: () => chrome.runtime.sendMessage({ open: 'studio' }) }, 'Open the Studio'), h('button.more', { type: 'button', onclick: () => { cfg = { ...cfg, sites: { ...cfg.sites, [site]: false } }; JST.save(cfg); render(); } }, `Turn off on ${reader.brand}`))));
  }

  /* ---------- to the editor ---------- */
  // oj.uz and QOJ only: Competitive Companion does this on the others. Also works while the look is off.
  const problem = () => { try { const m = /^(ojuz|qoj)$/.test(site) && ready && reader.page(path, memo); return m && m.kind === 'problem' ? m : null; } catch { return null; } };
  let sending = false;
  const button = () => JST.shell.app?.querySelector('.send');
  const busy = () => { if (button()) { delete button().dataset.done; button().dataset.busy = ''; } }; // also after a redraw in the meantime
  async function send() {
    const m = problem();
    if (!m || sending) return;
    sending = true; busy();
    const told = await JST.task.send(m, cfg.port), b = button();
    sending = false; JST.shell.say(told);
    if (b) { delete b.dataset.busy; if (told.ok) { b.dataset.done = ''; setTimeout(() => delete b.dataset.done, 1600); } }
  }
  chrome.runtime.onMessage.addListener((q, from, answer) => { if (q?.ask === 'problem') answer((m => m && (m.label || m.id))(problem()) || null); if (q?.send) send(); });

  /* ---------- start ---------- */
  // The copy in localStorage is there before anything is drawn, so the original page never flashes up.
  try { cfg = JST.merge(JSON.parse(localStorage.getItem('jst-cache'))); } catch { cfg = JST.merge(); }
  render();
  if (!document.body) new MutationObserver((_, o) => { if (document.body) { o.disconnect(); if (active() && !ready) render(); } }).observe(html, { childList: true });
  const stored = chrome.storage.local.get(['settings', 'memo', 'mine']).then(s => { cfg = JST.merge(s.settings); memo = s.memo || {}; mine = s.mine || {}; remember(); });

  chrome.storage.onChanged.addListener(ch => {
    if (ch.mine) mine = ch.mine.newValue || {};
    if (ch.settings) { const next = JST.merge(ch.settings.newValue); if (JSON.stringify(next) === JSON.stringify(cfg)) return; cfg = next; remember(); }
    if (ch.settings || ch.mine) render();
  });
  addEventListener('pageshow', e => { if (e.persisted) JST.load().then(s => { cfg = s; render(); }); }); // back button
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && active()) { e.preventDefault(); palette(); }
    if (e.key === 'Escape' && !JST.code.close()) JST.shell.over?.querySelector('.quickbox')?.remove();
  }, true);
  JST.scene.follow(() => active() && !cfg.still && cfg.theme === 'anime');

  const dom = new Promise(r => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r()));
  // AtCoder draws its rating graph in Lato once everything has loaded, but nothing else here asks for that font
  dom.then(() => { if (site === 'atcoder' && active() && $('#main-container canvas')) document.fonts.load('12px Lato'); });
  Promise.all([stored, dom]).then(() => {
    ready = true; render(); opened = opening(); learn();
    const now = () => ({ cfg, live: model?.live, on: active() && !!JST.shell.app });
    JST.watch.submission(site, () => reader.me(), now);
    if (site === 'atcoder') JST.watch.rank(reader.me(), now);
  });
})();
