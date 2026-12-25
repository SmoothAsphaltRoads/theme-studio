// Draws the rebuilt page. The whole layout lives in a shadow root on <body>, and the site's own
// elements appear in it through slots. They are never moved, added to or rewritten: a shadow root is
// not part of the page's HTML, so Competitive Companion still parses exactly what the site sent.
JST.shell = (() => {
  const { h } = JST, { $$, txt } = JST.readers;
  let root, app, over, sheet, signed = false, marked = [], labels = [];

  /* ---------- the shadow root ---------- */
  function attach() {
    if (root) return root;
    root = document.body.shadowRoot || document.body.attachShadow({ mode: 'open' });
    return root;
  }
  // Back to the site as it was: a lone slot lays the page out exactly like no shadow root at all.
  function plain() {
    unmark();
    for (const l of labels) l.replaceChildren(document.createElement('slot'));
    labels = []; JST.reading.plain();
    root?.replaceChildren(document.createElement('slot'));
    app = over = null; lift();
  }

  /* ---------- which of the site's elements stay visible ---------- */
  const mark = (el, name, v = '') => { el.setAttribute(name, v); marked.push([el, name]); };
  const unmark = () => { for (const [el, name] of marked) el.removeAttribute(name); marked = []; };
  const floats = el => /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName) || el.matches('.modal, #fixed-server-timer, #scroll-page-top, .tooltip, .popover, #contest-info, #announcement, .featherlight, .select2-container, body > svg');

  /* ---------- the site's own dialogs ---------- */
  // They sit deep inside the page, so the layout would cover them. The browser's top layer is above
  // everything and needs no moving: an open dialog becomes a popover, and stops being one when it closes.
  const lift = () => {
    for (const m of document.querySelectorAll('.modal')) {
      const up = !!app && m.style.display === 'block';
      if (up === m.hasAttribute('popover')) continue;
      if (up) { m.setAttribute('popover', 'manual'); m.showPopover(); if (m.contains(document.activeElement) === false) m.focus({ preventScroll: true }); }
      else m.removeAttribute('popover');
    }
  };
  const shown = new MutationObserver(lift), opening = new MutationObserver(() => {
    if (!document.body.classList.contains('modal-open')) return; // a closing one is still being watched
    for (const m of document.querySelectorAll('.modal')) shown.observe(m, { attributes: true, attributeFilter: ['style'] });
    lift();
  });

  function place(keep, drop) {
    unmark();
    const path = new Set(), kept = new Set(keep);
    for (const n of keep) for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) path.add(p);
    for (const p of [document.body, ...path]) {
      if (p !== document.body) mark(p, 'data-jst-path'); // drawn as if it were not there, so only its contents count
      for (const c of p.children) {
        if (path.has(c) || kept.has(c)) { if (p === document.body) mark(c, 'slot', 'main'); }
        else if (!floats(c)) mark(c, 'data-jst-off');
      }
    }
    for (const n of keep) mark(n, 'data-jst-keep');
    for (const n of drop) mark(n, 'data-jst-off');
  }

  /* ---------- pieces ---------- */
  const PATHS = {
    check: 'M3 8.5 6.6 12 13 4.6', arrow: 'M3 8h9.5M8.7 4.2 12.5 8l-3.8 3.8', back: 'M13 8H3.5M7.3 4.2 3.5 8l3.8 3.8', send: 'M13.5 2.5 2.5 7l4.6 1.9L9 13.5z',
    find: 'M7 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM10.4 10.4 14 14', gear: 'M3 4.5h10M3 8h10M3 11.5h10M6 3v3M10.5 6.5v3M5 10v3', copy: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3', code: 'M5.2 4.2 1.8 8l3.4 3.8M10.8 4.2 14.2 8l-3.4 3.8M9.2 3 6.8 13', prompt: 'M2.8 4.2 6.4 8l-3.6 3.8M8.2 12.2h5', close: 'M4 4l8 8M12 4l-8 8', user: 'M8 2.6a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4zM2.8 13.6c.6-2.7 2.7-4 5.2-4s4.6 1.3 5.2 4',
  };
  const icon = (name, s = 16) => h('svg.ico', { viewBox: '0 0 16 16', width: s, height: s, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, h('path', { d: PATHS[name] }));

  // Links copied from the site. One that runs a script is clicked on the site's own copy instead.
  function a(cls, item, ...kids) {
    const scripted = item.el && (/^(#|javascript:|$)/.test(item.href) || item.el.hasAttribute('data-toggle') || item.el.hasAttribute('onclick'));
    return h('a' + cls, {
      href: scripted ? '#' : item.href, 'aria-current': item.on ? 'page' : null, title: item.title, target: item.el?.target || null, rel: item.el?.target ? 'noopener' : null,
      onclick: scripted ? e => { e.preventDefault(); /form_logout/.test(item.href) && document.forms.form_logout ? document.forms.form_logout.submit() : item.el.click(); } : null,
    }, kids.length ? kids : item.t);
  }
  const KAN = '〇一二三四五六七八九';
  const kanji = n => (n < 10 ? KAN[n] : n < 20 ? '十' + (n % 10 ? KAN[n % 10] : '') : KAN[Math.floor(n / 10)] + '十' + (n % 10 ? KAN[n % 10] : ''));
  const DIFF = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  const STATE = { done: 'Solved', tried: 'Tried', wait: 'Judging' };
  const JP = /^(anime|woodblock|manga)$/;

  // The small line that says where this problem sits, worded the way each theme would
  function place_(m, cfg) {
    const n = m.no, of = m.of, jp = cfg.japanese && JP.test(cfg.theme);
    if (m.code) return jp ? '問題' : `${{ arcade: 'STAGE', news: 'No.', race: 'Car', blueprint: 'Sheet' }[cfg.theme] || 'Problem'} ${m.code}`; // a number from the site's whole archive
    if (m.letter) return jp ? m.letter + '問題' : cfg.theme === 'arcade' ? 'STAGE ' + m.letter : 'Problem ' + m.letter;
    if (jp && m.chapter) return `第${kanji(m.chapter)}章`;
    if (jp && n) return `第${kanji(n)}問`;
    if (!n) return '';
    return { arcade: `STAGE ${m.chapter ? m.chapter + '-' : ''}${n}`, news: `No. ${n}`, race: `Grid ${n}`, blueprint: `Sheet ${n}${of ? ' of ' + of : ''}` }[cfg.theme] || (of ? `${n} of ${of}` : `No. ${n}`);
  }

  /* ---------- top bar ---------- */
  function nav(reader, data, cfg, act) {
    const entry = item => (item.menu
      ? h('details.menu', {}, h('summary', {}, item.t), h('div.drop', {}, item.menu.map(x => a('', x))))
      : a('', item));
    return h('header.nav', {},
      h('div.wrap', {},
        h('a.brand', { href: reader.home }, h('i.mark', { 'aria-hidden': 'true' }), h('b', {}, reader.brand)),
        h('nav.links', { 'aria-label': 'Site' }, data.links.map(entry)),
        h('div.tail', {},
          h('button.quick', { type: 'button', onclick: act.palette, title: 'Jump to a problem' }, icon('find', 15), h('span', {}, 'Jump to'), h('kbd', {}, 'Ctrl K')),
          data.user.map(entry),
          h('button.gear', { type: 'button', onclick: act.quick, title: 'Look and layout', 'aria-label': 'Look and layout' }, icon('gear', 17)))));
  }

  /* ---------- the title area ---------- */
  function facts(m) {
    const list = [...(m.facts || [])];
    if (m.diff) list.push(['Level', DIFF[m.diff], m.diff]);
    if (!list.length && !m.asks) return null;
    const items = list.map(([k, v, d]) => h('li', { 'data-k': k.toLowerCase(), 'data-diff': d }, h('b', {}, v), h('span', {}, k)));
    if (m.asks) items.splice(list.findLastIndex(([k]) => /^(Time|Memory)$/.test(k)) + 1, 0, ...m.asks.items); // right after the limits
    return [h('ul.facts', {}, items), m.asks?.row];
  }
  const tabs = m => (m.tabs?.length > 1 ? h('nav.tabs', { 'aria-label': 'Sections' }, m.tabs.map(t => a('', t, h('span', {}, t.t), t.badge && h('em', {}, t.badge)))) : null);

  function hero(m, cfg, act) {
    const where = place_(m, cfg);
    const crumb = m.crumb && m.crumb.t !== m.title ? a('.crumb', m.crumb, icon('back', 13), m.crumb.t) : null;
    return h('section.hero', {},
      h('div.wrap', {},
        m.ghost && h('span.ghost', { 'aria-hidden': 'true', 'data-long': m.ghost.length > 4 }, m.ghost),
        h('div.plate', {},
          (where || m.kicker || crumb) && h('p.kicker', {}, where && h('span.where', { lang: /[一-龠]/.test(where) ? 'ja' : null }, where), (m.kicker || (m.code && cfg.japanese && JP.test(cfg.theme) && '#' + m.code)) && h('span.set', {}, m.kicker || '#' + m.code), m.of && JP.test(cfg.theme) && h('span.pos', {}, `${m.no} / ${m.of}`), !m.kicker && crumb),
          h('h1.title', { lang: m.lang, 'data-long': m.title.length > 46 ? '2' : m.title.length > 24 ? '1' : null }, m.title),
          m.tags?.length ? h('ul.tags', {}, m.tags.map(t => h('li', {}, t.href ? a('', t) : t))) : null,
          facts(m),
          m.tools),
        m.show,
        (m.submit || m.actions?.length || m.text) && h('div.do', {},
          h('div.modes', {}),
          (m.actions || []).map(x => (x.icon ? a('.btn.sq', { ...x, title: x.t }, icon(x.icon, 17), h('span.sr', {}, x.t)) : a('.btn', x))),
          m.editor && h('button.btn.send', { type: 'button', title: 'Send name, limits and samples to cph-ng in VS Code (Alt+Shift+U)', onclick: act.send }, icon('code', 17), icon('check', 17), h('span', {}, 'To cph-ng')),
          m.submit && a('.btn.go', m.submit, icon('send', 15), h('span', {}, 'Submit'))),
        tabs(m)));
  }

  // Text or PDF, which language, copy: drawn again whenever one of them changes, without redrawing the page
  function modes(groups, copy) {
    const box = app?.querySelector('.modes'); if (!box) return;
    const at = root.activeElement?.closest('.modes') && root.activeElement.textContent;
    const done = e => { const b = e.currentTarget; b.dataset.done = ''; setTimeout(() => delete b.dataset.done, 1200); };
    box.replaceChildren(...groups.map(g => h('div.lang', { role: 'group', 'aria-label': g.label }, g.items.map(x => x.href && !x.on ? h('a', { href: x.href, lang: x.lang, title: x.title }, x.t) : h('button', { type: 'button', 'aria-pressed': String(!!x.on), title: x.title, lang: x.lang, onclick: x.go }, x.t)))),
      ...(copy ? [h('button.btn.sq', { type: 'button', title: copy.t, 'aria-label': copy.t, disabled: copy.off, onclick: e => { copy.go(); done(e); } }, icon('copy', 17), icon('check', 17))] : []));
    if (at) [...box.querySelectorAll('button, a')].find(b => b.textContent === at)?.focus();
  }
  // The title in the reader's language, under the site's own
  function alias(t, lang) {
    app?.querySelector('.alias')?.remove();
    if (t) app?.querySelector('.title')?.after(h('p.alias', { lang }, t));
  }
  // A hidden corner that redrawing leaves alone: the PDF converter's frame would start over if it were moved
  function lab() {
    open(); if (!root.querySelector('.lab')) root.append(h('div.lab', { 'aria-hidden': 'true', style: 'position:fixed;left:-99px;top:0;width:10px;height:10px;overflow:hidden;visibility:hidden' }));
    return root.querySelector('.lab');
  }
  // The root for things that also work while the look is off: without a slot in it, the page would vanish
  function open() { attach(); if (!root.firstChild) root.append(document.createElement('slot')); return root; }
  // A short message in the corner
  function say({ ok, head, text }) {
    open().querySelector('.say')?.remove();
    const box = h('div.say', { role: 'status', 'data-ok': ok }, h('style', {}, '.say{position:fixed;right:24px;bottom:24px;z-index:70;display:grid;gap:3px;max-width:min(400px,calc(100vw - 48px));padding:15px 22px;font:15px/1.45 var(--j-font,system-ui,sans-serif);color:var(--j-text,#f1eff6);background:var(--j-solid,#1d1b24);border:1px solid var(--j-line,#4b4757);border-left:5px solid var(--j-bad,#ff8593);border-radius:12px;box-shadow:0 16px 44px rgba(0,0,0,.34)}.say[data-ok]{border-left-color:var(--j-ok,#5fdc9c)}.say b{font-weight:700}.say span{color:var(--j-muted,#bdb7cc);overflow-wrap:anywhere}'), h('b', {}, head), h('span', {}, text));
    root.append(box); setTimeout(() => box.remove(), ok ? 5000 : 9000);
  }

  /* ---------- lists of problems ---------- */
  function tile(p, i, big) {
    const pct = p.solved != null && p.tried ? Math.round(100 * p.solved / p.tried) : null;
    return h('li', { 'data-diff': p.diff, 'data-state': p.state || null, 'data-find': `${p.t} ${p.sub || ''} ${(p.tags || []).join(' ')}`.toLowerCase() },
      h('a.tile' + (big ? '.big' : ''), { href: p.href },
        h('span.n', {}, p.no || i + 1),
        h('span.t', {}, p.t, p.sub && h('small', {}, p.sub)),
        p.tags?.length ? h('span.tags', {}, p.tags.map(t => h('i', {}, t))) : null,
        p.score && signed && h('span.score', {}, h('i'), h('b', {}, '')),
        big ? h('span.lim', {}, [p.time, p.memory].filter(Boolean).join(' · ')) : p.stat ? h('span.s.long', { title: p.statTitle || 'Accepted of all submissions' }, p.stat) : p.solved != null && h('span.s', { title: pct != null ? `${pct}% of those who tried` : null }, p.solved.toLocaleString('en')),
        p.diff && h('span.d', {}, DIFF[p.diff]),
        p.state && h('span.st', {}, p.state === 'done' && icon('check', 14), h('span.sr', {}, STATE[p.state]))));
  }
  const meter = c => { if (!signed) return h('span.meter.count', {}, h('b', {}, c.items.length)); const done = c.items.filter(i => i.state === 'done').length; return h('span.meter', { style: { '--v': done / c.items.length } }, h('i'), h('b', {}, `${done} / ${c.items.length}`)); };

  function board(m) {
    const many = m.chapters.length > 1;
    return h('div.board' + (many ? '' : '.one'), {}, m.chapters.map((c, i) => h('section.pane.chapter', { id: 'c' + i },
      glass(),
      c.name && h('header', {}, h('span.cn', {}, i + 1), h('h2', {}, c.name), meter(c)),
      h('ol.tiles' + (c.items[0].big || c.big ? '.large' : ''), {}, c.items.map((p, k) => tile(p, k, c.big))))));
  }
  function index(m) {
    return h('div.pane.card.index', {}, glass(), h('h2', {}, 'Chapters'), h('ul', {}, m.chapters.map((c, i) => h('li', {}, h('a', { href: '#c' + i, onclick: e => { e.preventDefault(); root.getElementById('c' + i).scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, h('span', {}, c.name), meter(c))))));
  }

  // search, difficulty and "unsolved" for any list
  function tools(m) {
    const all = m.chapters.flatMap(c => c.items), count = d => all.filter(p => p.diff === d).length, signed = all.some(p => p.state);
    if (all.length < 9 && !m.search) return null;
    let want = '', word = '';
    const apply = () => {
      for (const li of app.querySelectorAll('.tiles > li')) li.hidden = !((!want || (want === 'open' ? li.dataset.state !== 'done' : li.dataset.diff === want)) && (!word || li.dataset.find.includes(word)));
      for (const c of app.querySelectorAll('.chapter')) c.hidden = !c.querySelector('.tiles > li:not([hidden])');
      app.querySelector('.none').hidden = !!app.querySelector('.tiles > li:not([hidden])');
    };
    const chips = [['', 'All', all.length], ['easy', 'Easy', count('easy')], ['medium', 'Medium', count('medium')], ['hard', 'Hard', count('hard')], signed && ['open', 'Unsolved', all.filter(p => p.state !== 'done').length]].filter(c => c && c[2]);
    const row = h('div.chips', { role: 'group', 'aria-label': 'Filter' }, chips.map(([v, t, n]) => h('button', { type: 'button', value: v, 'aria-pressed': String(v === ''), onclick: e => { want = v; for (const b of row.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); apply(); } }, t, h('i', {}, n))));
    const list = m.sorts?.length ? h('div.chips', { role: 'group', 'aria-label': 'Sort by' }, h('span.capt', {}, 'Sort'), m.sorts.map(s => a('', s))) : null;
    const extra = m.toggles?.length ? h('div.chips', { role: 'group', 'aria-label': 'Show' }, m.toggles.map(t => h('button', { type: 'button', 'aria-pressed': String(!!t.on), onclick: () => t.el.click() }, t.t))) : null;
    const next = signed && all.find(p => p.state !== 'done');
    return h('div.tools', {},
      h('label.find', {}, icon('find', 15), h('input', { type: 'search', placeholder: 'Find a problem', 'aria-label': 'Find a problem', oninput: e => { word = e.target.value.trim().toLowerCase(); apply(); }, onkeydown: m.search && (e => { if (e.key === 'Enter' && e.target.value.trim()) location.href = m.search(e.target.value.trim()); }) }),
        m.search && h('kbd', { title: 'Search the whole site' }, 'Enter: all')),
      chips.length > 1 && row, list, extra,
      next && a('.btn.go', { href: next.href, t: '' }, h('span', {}, `Next up: ${next.t}`), icon('arrow', 15)));
  }

  /* ---------- side column ---------- */
  const glass = () => h('div.glass', { 'aria-hidden': 'true' }, h('div.frost'));
  const opened = new Map(); // what somebody has unfolded stays so when the page is drawn again
  function card(box) {
    if (box.node) {
      const copy = box.node.cloneNode(true);
      for (const n of [copy, ...copy.querySelectorAll('*')]) { n.removeAttribute('id');
        if (n.matches('.panel-heading, script')) { n.remove(); continue; }
        // the site's class names mean something else in here ("bar" is part of a verdict scene), so only known ones stay, renamed
        const own = [['progressbar', 'score-line'], ['bar', 'score-fill'], ['text', 'score-text'], ['panel-body', 'panel-body']].filter(([c]) => n.classList.contains(c)).map(c => c[1]).join(' ');
        if (own) n.className = own; else n.removeAttribute('class');
      }
      return h('section.pane.card.raw', {}, glass(), h('h2', {}, box.title), copy);
    }
    if (box.about) return h('section.pane.card.about', {}, glass(), h('h2', {}, box.title),
      h('dl', {}, box.about.map(x => {
        if (!x.shut) return [h('dt', {}, x.t), h('dd', {}, x.rows ? h('ul', {}, x.rows.map(([k, v]) => h('li', {}, h('span', {}, k), h('b', {}, v)))) : x.links.length ? x.links.map((l, i) => [i > 0 && ', ', a('', l)]) : x.text)];
        const d = h('details', { ontoggle: () => { opened.set(x.t, d.open); if (d.open && !d.lastChild.textContent) d.lastChild.textContent = x.shut(); } }, h('summary', {}, x.t), h('p'));
        if (opened.get(x.t)) d.open = true;
        return h('dd', {}, d);
      })),
      box.items.length > 0 && h('ul', {}, box.items.map(x => h('li', {}, a('', x, h('span.t', {}, x.t))))));
    const done = box.items.filter(i => i.state === 'done').length, list = box.items.some(i => i.id);
    return h('section.pane.card' + (list ? '.set' : ''), {}, glass(),
      h('h2', {}, h('span', {}, box.title), list && done > 0 && h('small', {}, `${done} / ${box.items.length}`)),
      h('ul', {}, box.items.map((x, i) => h('li', { 'data-state': x.state || null }, a('', x, list && h('span.n', {}, x.no || i + 1), h('span.t', {}, x.t), x.state && h('span.st', {}, x.state === 'done' && icon('check', 13), h('span.sr', {}, STATE[x.state])))))));
  }
  const pager = m => (m.prev || m.next) && h('nav.pager', { 'aria-label': 'Neighbouring problems' },
    m.prev ? a('.prev', { href: m.prev.href, t: '' }, icon('back'), h('span', {}, h('small', {}, 'Previous'), m.prev.t)) : h('span'),
    m.next ? a('.next', { href: m.next.href, t: '' }, h('span', {}, h('small', {}, 'Next'), m.next.t), icon('arrow')) : null);

  function foot(site) {
    const links = $$({ atcoder: 'footer.footer li a', qoj: '.uoj-footer a[href]', dmoj: '#footer-content a' }[site] || 'footer .footer-nav a').map(x => ({ t: txt(x), href: x.getAttribute('href'), el: x })).filter(x => x.t);
    const note = txt(document.querySelector({ atcoder: '#copyright', qoj: '.uoj-footer .list-inline' }[site] || 'footer .copyright-section p'));
    const pick = site === 'dmoj' && document.querySelector('#footer-content select'), said = pick && h('select', { 'aria-label': 'Language', onchange: () => { pick.value = said.value; pick.dispatchEvent(new Event('change', { bubbles: true })); } }, [...pick.options].map(o => h('option', { value: o.value, selected: o.selected }, txt(o))));
    return links.length || note ? h('footer.foot', {}, h('div.wrap', {}, links.map(l => a('', l)), note && h('span', {}, note), said)) : null;
  }

  /* ---------- the page ---------- */
  function draw(reader, site, m, navData, cfg, act) {
    attach();
    const top = root.querySelector('.scene'); // the picture is already up; keep it
    signed = !!reader.me();
    const view = cfg.view;
    place(m.keep, (m.drop || []).filter(n => view !== 'focus' || !m.lift?.includes(n))); // without a side column, what would go there stays on the page
    const cards = view === 'focus' || (view === 'split' && m.form) ? [] : [m.kind === 'list' && m.chapters.length > 1 && index(m), ...(m.side || []).filter(s => s.node || s.about || s.items?.length).map(card)].filter(Boolean);
    if (m.sewn && view !== 'focus') cards.unshift(m.sewn);
    if (m.kind === 'list') m.tools = tools(m);
    const slot = h('slot', { name: 'main' });
    app = h('div.app', { 'data-theme': cfg.theme, 'data-view': view, 'data-kind': m.kind, 'data-site': site, 'data-diff': m.diff, 'data-live': m.live || null, 'data-wide': m.wide || null, 'data-form': m.form ? '' : null, 'data-lead': m.lead ? '' : null },
      nav(reader, navData, cfg, act),
      hero(m, cfg, act),
      h('main.stage.wrap' + (cards.length ? '' : '.solo'), {},
        h('div.main', {},
          m.sewn && view === 'focus' && m.sewn,
          m.kind === 'list' && [board(m), h('p.pane.none', { hidden: true }, glass(), h('span', {}, 'Nothing matches. Clear the search or pick another level.')), m.extra?.length && h('p.extra', {}, m.extra.map(x => a('', x)))],
          m.keep.length ? (m.open ? h('div.open', {}, slot) : h('div.pane.sheet' + (m.away ? '.away' : ''), {}, glass(), h('div.work', {}, slot))) : null,
          m.kind === 'problem' && pager(m),
          view === 'focus' && (m.side || []).filter(s => s.stays).map(card)),
        cards.length ? h('aside.side', {}, cards) : null),
      foot(site));
    over = h('div.over');
    sheet = h('style', {}, cfg.css || '');
    const stay = [top, root.querySelector('.lab'), root.querySelector('.say')];
    for (const c of [...root.children]) if (!stay.includes(c)) c.remove();
    root.prepend(h('style', {}, JST.css), sheet, ...(top ? [] : [h('div.scene')])); root.append(app, h('slot'), over);
    dress(reader, m, act);
    sizes.disconnect(); sizes.observe(app);
    opening.observe(document.body, { attributes: true, attributeFilter: ['class'] }); lift();
    if (m.form) setTimeout(() => dispatchEvent(new Event('resize')), 60); // AtCoder's code editor measures itself on resize
    // keep the current problem in view inside its list, without scrolling the page
    const here = app.querySelector('.card.set [aria-current]'), list = here?.closest('ul');
    if (here) list.scrollTop = here.offsetTop - list.clientHeight / 2;
    return app;
  }

  // Glass that ends between two pixels gets an uneven edge, so each pane's is trimmed to whole ones
  const sizes = new ResizeObserver(() => {
    const q = devicePixelRatio, up = v => Math.ceil(v * q - 0.02) / q - v, down = v => v - Math.floor(v * q + 0.02) / q;
    const all = app ? [...app.querySelectorAll('.glass')].map(g => [g, g.getBoundingClientRect()]) : [];
    for (const [g, r] of all) g.style.setProperty('--trim', [up(r.top + scrollY), down(r.right), down(r.bottom + scrollY), up(r.left)].map(v => Math.max(0, v).toFixed(3) + 'px').join(' '));
  });

  // Marks the samples so CSS can pair them, and gives each a Copy button inside its own label
  function dress(reader, m, act) {
    if (m.kind !== 'problem') return;
    if (m.away) return;
    for (const s of reader.samples(m.rest ? m.body : m.keep[0])) {
      mark(s.pre, 'data-jst-io', s.kind); mark(s.label, 'data-jst-io', s.kind + '-label');
      if (s.part) { mark(s.part, 'data-jst-part', s.kind); if (s.section !== s.part) mark(s.section, 'data-jst-part', s.kind); continue; } // AtCoder has its own Copy buttons
      const sr = s.label.shadowRoot || s.label.attachShadow({ mode: 'open' });
      const b = h('button', { type: 'button', onclick: async () => { await act.copy(s.pre.innerText.replace(/\s+$/, '') + '\n'); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); } }, 'Copy');
      sr.replaceChildren(h('style', {}, ':host{display:flex!important;align-items:center;justify-content:space-between}button{font:600 12px/1 var(--j-font);color:var(--j-muted);background:none;border:1px solid var(--j-line);border-radius:var(--j-pill);padding:5px 11px;cursor:pointer}button:hover{color:var(--j-text);background:var(--j-hover)}button:focus-visible{outline:2px solid var(--j-link);outline-offset:2px}'), h('span', {}, document.createElement('slot')), b);
      labels.push(sr);
    }
  }

  // oj.uz fills the scores in after the page loads, so mirror them
  function followScores(m) {
    const rows = m.chapters?.flatMap(c => c.items).filter(i => i.score) || [];
    if (!rows.length) return;
    const tiles = app.querySelectorAll('.tiles > li');
    const paint = () => rows.forEach((r, i) => {
      const s = txt(r.score).match(/([\d.]+)\s*\/\s*([\d.]+)/), box = tiles[i]?.querySelector('.score');
      if (!s || !box) return;
      box.style.setProperty('--v', +s[2] ? s[1] / s[2] : 0); box.lastChild.textContent = +s[1] ? s[1] : '';
      if (+s[1] >= +s[2] && +s[2]) { tiles[i].dataset.state = 'done'; } else if (+s[1]) tiles[i].dataset.state = 'tried';
    });
    paint();
    const seen = new MutationObserver(paint);
    for (const r of rows) seen.observe(r.score, { childList: true, characterData: true, subtree: true });
  }

  return {
    attach, plain, draw, modes, alias, lab, say, followScores, icon, kanji, glass, a,
    get root() { return root; }, get app() { return app; }, get over() { return over; },
    css(text) { if (sheet) sheet.textContent = text; },
    // While the page is still loading only the scene shows. The page itself is laid out but unseen, so the
    // site's own scripts can already measure it and put the cursor in a form.
    hold() { attach(); if (!root.querySelector('.scene')) root.replaceChildren(h('style', {}, JST.css), h('div.scene'), h('div.wait', {}, h('slot'))); return root.querySelector('.scene'); },
  };
})();
