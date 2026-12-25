// Turns the site's page into plain data for the shell to draw. This file only reads.
//
// A page is { kind, title, no, kicker, facts, tabs, actions, chapters, side, keep, drop, ... }.
// `keep` lists the site's own elements that stay on screen (statements, forms, tables);
// `drop` lists parts inside them that the shell shows in its own way.
JST.readers = (() => {
  const $ = (s, r = document) => (r ? r.querySelector(s) : null), $$ = (s, r = document) => (r ? [...r.querySelectorAll(s)] : []);
  const txt = n => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
  // an entry remembers the original element, so links that run a script still work when clicked
  const link = (a, extra) => ({ t: txt(a), href: a.getAttribute('href') || '', el: a, ...extra });
  const num = s => { const m = String(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
  const own = n => [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim();

  // The language a submission was sent in: a labelled row, or a column, of one of the page's tables
  const language = root => { for (const t of $$('table', root)) for (const r of t.rows) for (const c of r.cells) if (/^(language|言語|언어)\s*:?$/i.test(txt(c))) return txt(c.closest('thead') ? t.tBodies[0]?.rows[0]?.cells[c.cellIndex] : c.nextElementSibling); return ''; };

  // Whether a part of the page still has something to read once the shell has taken some of its elements over
  const more = (root, taken) => { const w = document.createTreeWalker(root, 4); for (let n; (n = w.nextNode());) if (n.data.trim() && !n.parentElement.closest('script, style, noscript, template') && !taken.some(t => t.contains(n))) return true; return !!$$('form, img, iframe', root).find(e => !taken.some(t => t.contains(e))); };

  // No site here publishes a rating for every problem, so these are estimates.
  const level = (n, easy, medium) => (n == null ? null : n >= easy ? 'easy' : n >= medium ? 'medium' : 'hard');
  const stateOf = n => (!n ? '' : /\bfull\b/.test(n.className) ? 'done' : /\b(zero|partial|compile-err)\b/.test(n.className) ? 'tried' : /\bpending\b/.test(n.className) ? 'wait' : '');

  /* ==================== CSES ==================== */
  const cses = {
    brand: 'CSES', home: '/',
    ready: () => $('.skeleton .content'),
    diff: n => level(n, 10000, 2000),
    nav(path) {
      const at = r => r.test(path);
      return {
        links: [
          { t: 'Problem set', href: '/problemset/', on: at(/^\/problemset(\/(?!stats\/?$)|$)/) },
          { t: 'Statistics', href: '/problemset/stats/', on: at(/^\/problemset\/stats\/?$/) },
          { t: 'Courses and contests', href: '/', on: path === '/' },
        ],
        user: $$('.header .controls a').filter(a => !/darkmode/.test(a.getAttribute('href') || '')).map(a => link(a)),
      };
    },
    me: () => { const a = $('.header .controls a.account[href^="/user/"]'); return a ? txt(a) : null; },
    chapters(doc = document) {
      const out = [];
      for (const ul of $$('.content > .task-list', doc)) {
        const head = ul.previousElementSibling, items = $$(':scope > li.task', ul).map(li => {
          const a = $('a', li), id = a?.getAttribute('href').match(/\/task\/(\d+)/)?.[1], d = txt($('.detail', li)).match(/(\d+)\s*\/\s*(\d+)/);
          return id && { id, t: txt(a), href: a.getAttribute('href'), solved: d ? +d[1] : null, tried: d ? +d[2] : null, diff: d ? cses.diff(+d[1]) : null, state: stateOf($('.task-score', li)) };
        }).filter(Boolean);
        if (items.length) out.push({ name: txt(head), items });
      }
      return out;
    },
    page(path, memo) {
      const [, section, kind, id] = path.match(/^\/([^/]+)(?:\/([a-z]+))?(?:\/(\d+))?/) || [];
      const content = $('.skeleton .content'), title = txt($('.title-block h1')) || 'CSES', set = section === 'problemset';
      const tabs = $$('.title-block ul.nav a').map(a => link(a, { on: a.classList.contains('current') }));
      const base = { title, tabs, crumb: $('.title-block h3 a') && link($('.title-block h3 a')), keep: [content], drop: [], live: !!section && !/^(problemset|user|login|register|logout|settings)$/.test(section) };
      const clock = $$('.navigation .contest-time li').map(li => [txt($('b', li)).replace(/:$/, ''), txt($('span', li))]).filter(f => f[0] && f[1] && f[1] !== 'N/A');
      if (clock.length) base.facts = clock;

      if (path === '/') return { ...base, kind: 'sheet', title: 'CSES', kicker: 'Code submission evaluation system', keep: [content] };
      const chapters = set && (kind === 'list' || !kind) ? this.chapters() : [];
      if (chapters.length) {
        const extra = $$('.content > .task-list > li:not(.task) a').map(a => link(a));
        return { ...base, kind: 'list', title: 'Problem set', chapters, extra, keep: [], store: { cses: { at: Date.now(), me: this.me(), chapters } } };
      }

      // the sidebar: a heading, then links, once or twice over
      const side = []; let box = null;
      for (const n of $('.skeleton .sidebar.nav')?.children || []) {
        if (n.tagName === 'H4') side.push(box = { title: txt(n), items: [] });
        else if (n.tagName === 'A' && box) box.items.push({ ...link(n), t: own(n) || txt(n), id: n.getAttribute('href')?.match(/\/task\/(\d+)/)?.[1], state: stateOf($('.task-score', n)), on: n.classList.contains('current') });
      }
      const known = set ? memo.cses?.chapters || [] : [];
      const ci = known.findIndex(c => c.items.some(i => i.id === id)), chapter = known[ci], i = chapter?.items.findIndex(x => x.id === id) ?? -1;
      const task = chapter?.items[i];
      const rest = side.filter(s => s.items.length);
      if (chapter && rest[0]?.items.some(x => x.id)) {
        const fresh = Object.fromEntries(rest[0].items.map(x => [x.id, x.state])); // the page knows newer results than the saved list
        rest[0] = { title: chapter.name, items: chapter.items.map(x => ({ ...x, state: fresh[x.id] || x.state, on: x.id === id })) };
      }
      const flat = known.flatMap(c => c.items), at = flat.findIndex(x => x.id === id);
      const list = rest[0]?.items.filter(x => x.id) || [], li = list.findIndex(x => x.on);
      const model = {
        ...base, side: rest, id: task ? id : list[li]?.id,
        kicker: chapter?.name || (list.length ? rest[0].title : ''), chapter: ci + 1, no: i >= 0 ? i + 1 : li >= 0 && li + 1, of: chapter?.items.length,
        diff: this.diff(task?.solved), prev: flat[at - 1] || list[li - 1], next: (at >= 0 && flat[at + 1]) || list[li + 1],
      };
      const md = $(':scope > .md', content);
      if (kind === 'task' && md) {
        const facts = $$('.task-constraints li', content).map(li => { const b = txt($('b', li)); return [b.replace(/ limit:?$/i, '').replace(/:$/, ''), txt(li).slice(b.length).trim()]; });
        if (task?.solved) facts.push(['Solved by', task.solved.toLocaleString('en')], ['Success', Math.round(100 * task.solved / task.tried) + '%']);
        const submit = tabs.find(t => /\/submit\//.test(t.href));
        return { ...model, kind: 'problem', facts, keep: [md], text: md, submit, wantsList: set && !chapter };
      }
      return { ...model, kind: 'sheet', wide: /stats|scores|view/.test(kind || ''), codes: $$('pre.prettyprint, pre.linenums', content), language: language(content) };
    },
    // samples come as "Input:" + block + "Output:" + block
    samples(root) {
      return $$(':scope > pre', root).flatMap(pre => {
        const label = pre.previousElementSibling, kind = label?.tagName === 'P' && txt(label).match(/^(input|output):?$/i)?.[1].toLowerCase();
        return kind ? [{ kind: kind === 'input' ? 'in' : 'out', label, pre }] : [];
      });
    },
  };

  /* ==================== oj.uz ==================== */
  const ojuz = {
    brand: 'oj.uz', home: '/',
    ready: () => $('#content'),
    diff: n => level(n, 500, 120),
    nav(path) {
      const links = $$('.navbar-top .navbar-nav:not(.navbar-right) > li > a, .navbar-top .navbar-nav > li > a').filter((a, i, all) => all.findIndex(b => b.href === a.href) === i && !a.closest('.search-side'));
      return {
        links: links.map(a => { const h = a.getAttribute('href') || ''; return link(a, { on: h !== '/' && (path.startsWith(h) || (h === '/problems' && path.startsWith('/problem/'))) }); }),
        user: [...$$('.search-side .dropdown-menu a'), ...$$('.login-bar a')].filter(a => txt(a)).map(a => link(a)),
      };
    },
    me: () => { const a = $('.login-bar a[href*="/profile/"]'); return a ? txt(a) : null; },
    page(path, memo) {
      const box = $('#content > .container') || $('#content') || $('.error-page') || document.body.lastElementChild, banner = txt($('.page-banner-title'));
      const strip = $(':scope > ul.nav-tabs', box) || $('.col-lg-9 > ul.nav-tabs', box);
      const tabs = strip ? $$(':scope > li > a', strip).map(a => link(a, { on: a.parentElement.classList.contains('active') })) : [];
      const base = { title: banner || txt($('.error-page h3')).replace(/^\d+ /, '') || document.title.split(' :: ')[0], tabs, keep: [box], drop: strip ? [strip] : [], live: /^\/contest/.test(path) };

      const id = path.match(/^\/problem\/view\/([^/]+)/)?.[1], col = $('.col-lg-9', box), h1 = $('.problem-title h1', box), body = $('#statement', box);
      if (id && h1 && body) {
        const table = $$('.table-responsive > table', col).find(t => !t.closest('.modal') && $$('thead th', t).length === 6);
        const v = table ? $$('tbody td', table).map(txt) : [];
        const facts = v.length === 6 ? [['Time', v[0]], ['Memory', v[1]], ['Solved by', v[4]], ['Success', Math.round(num(v[5])) + '%']] : [];
        const compile = $('.problem-title button', col), modal = compile && $(compile.getAttribute('data-target') || '#none');
        const side = $$('.col-lg-3 .panel', box).map(p => ({ title: txt($('.panel-heading', p)), node: p }));
        const source = side.find(s => $('a[href*="/problems/source/"]', s.node)), src = source && $('a[href*="/problems/source/"]', source.node), contest = txt(src).replace(/(\s+(Problem|문제))?\s+[A-Z\d]+$/, '');
        return {
          ...base, kind: 'problem', id: decodeURIComponent(id), title: own(h1), kicker: contest, contest, no: +(txt(src).match(/(\d+)$/)?.[1] || 0) || false,
          tags: $$('.problem-title .label', col).map(txt), editor: true, facts, diff: this.diff(num(v[4])), side, keep: [body], text: body, modal,
          submit: tabs.find(t => /\/submit\//.test(t.href)), actions: compile ? [{ t: txt(compile), el: compile, href: '#', icon: 'prompt' }] : [], body, frame: $('iframe.problem-pdf-web-viewer', body), pdf: !!$('iframe.problem-pdf-web-viewer', body),
        };
      }
      const rows = /^\/problems(\/|$)/.test(path) ? $$('table tbody tr', box).map(tr => {
        const a = $('a[href^="/problem/view/"]', tr), td = [...tr.cells];
        const solved = td.length >= 3 ? num(txt(td[td.length - 1])) : null;
        return a && td.length >= 3 && { id: a.getAttribute('href').split('/').pop(), t: txt(a), href: a.getAttribute('href'), sub: txt(td[0]), tags: $$('.label', tr).map(txt), solved, diff: ojuz.diff(solved), score: $('.progressbar .text', tr) };
      }).filter(Boolean) : [];
      if (rows.length > 1) {
        const holder = $('table', box).closest('.table-responsive') || $('table', box);
        // every list page adds its problems to the ones Ctrl K can jump to
        const known = new Map([...(memo?.ojuz?.items || []), ...rows.map(({ id, t, href, sub }) => ({ id, t, href, sub }))].map(p => [p.id, p]));
        return { ...base, kind: 'list', chapters: [{ name: '', items: rows }], drop: [...base.drop, holder], store: { ojuz: { items: [...known.values()].slice(-5000) } } };
      }
      const problem = $('a[href^="/problem/view/"]', box);
      return { ...base, kind: 'sheet', title: h1 ? own(h1) : base.title, drop: [...base.drop, h1?.parentElement].filter(Boolean), crumb: h1 || !problem ? null : link(problem), wide: /submissions|statistics|ranks?|contest/.test(path), codes: /^\/submission\//.test(path) ? $$('pre', box).filter(x => x.textContent.split('\n').length > 3 || $$('li', x).length > 3).slice(0, 1) : [], language: language(box) };
    },
    // the label is a heading or a line before the block; a picture may stand between them, and what a grader reads ("Input format:") is no sample
    samples: root => $$('pre', root).flatMap(pre => {
      let label = pre.previousElementSibling; if (label && !txt(label) && $('img', label)) label = label.previousElementSibling;
      const t = label && /^(H\d|P)$/.test(label.tagName) ? txt(label) : '', m = !/format|형식/i.test(t) && t.match(/^(?:(?:sample|example|예제|예시)\s*)?(?:(input|입력)|output|출력)(?![\p{L}]).{0,12}$/iu) || t.match(/^(?:(for the (?:following )?input data)|the correct (?:result|output|answer) is)\s*:$/i);
      return m ? [{ kind: m[1] ? 'in' : 'out', label, pre }] : [];
    }),
  };

  /* ==================== AtCoder ==================== */
  // AtCoder links every time to timeanddate.com with a fixed Tokyo timestamp
  const tokyo = a => { const m = a?.getAttribute('href')?.match(/iso=(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/); return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4] - 9, m[5]) : NaN; };
  // "Sponsor's Contest 2023 (AtCoder Beginner Contest 300)": the part people know goes first
  const known = name => { const m = String(name || '').match(/^(.+?)\s*[(（]\s*(AtCoder (?:Beginner|Regular|Grand|Heuristic) Contest \d+)\s*[)）]\s*$/); return m ? { short: m[2], full: m[1] } : { short: name || '', full: '' }; };
  const atcoder = {
    brand: 'AtCoder', home: '/home',
    ready: () => $('#main-container'),
    tokyo,
    diff(contest, letter) {
      const kind = contest?.match(/^(abc|arc|agc)\d+$/)?.[1], i = /^ex$/i.test(letter) ? 7 : String(letter || '').toLowerCase().charCodeAt(0) - 97;
      if (!kind || !(i >= 0)) return null;
      return kind === 'abc' ? (i < 3 ? 'easy' : i < 5 ? 'medium' : 'hard') : kind === 'arc' && i < 2 ? 'medium' : 'hard';
    },
    nav(path) {
      if ($('#header .header-nav')) return this.navJa(path);
      const left = $$('.navbar-nav:not(.navbar-right) > li > a').filter(a => !a.classList.contains('contest-title') && txt(a) && !a.classList.contains('dropdown-toggle'));
      const at = h => (h === '/home' || h === '/' ? /^\/(home)?$/.test(path) : path.startsWith(h.replace(/\/$/, '')));
      const links = left.length ? left.map(a => link(a, { on: at(a.getAttribute('href') || '#') }))
        : [{ t: 'Home', href: '/home' }, { t: 'Contest', href: '/contests/', on: /^\/contests/.test(path) }, { t: 'Ranking', href: '/ranking', on: /^\/ranking/.test(path) }];
      const user = [];
      for (const li of $$('.navbar-right > li')) {
        const top = $(':scope > a', li), menu = $$('.dropdown-menu a', li).filter(a => txt(a));
        if (!top) continue;
        if (menu.length) user.push({ t: txt(top), menu: menu.map(a => link(a)) }); else user.push(link(top));
      }
      return { links, user };
    },
    // the Japanese pages outside contests have a header of their own
    navJa(path) {
      const at = a => new URL(a.href).pathname.replace(/\/$/, '') || '/', here = path.replace(/\/$/, '') || '/';
      const on = a => here === at(a) || (at(a) === '/home' && here === '/') || (/^\/(contests|ranking)$/.test(at(a)) && here.startsWith(at(a) + '/'));
      // the three that the English pages have as well, then everything else in a menu
      const all = [...$$('#header .header-sub_page a'), ...$$('#header .header-page a')].filter((a, i, l) => l.findIndex(b => b.href === a.href) === i), main = all.filter(a => /^\/(home|contests|ranking)$/.test(at(a))), rest = all.filter(a => !main.includes(a) && at(a) !== '/');
      const links = [...main.map(a => link(a, { on: on(a) })), ...(rest.length ? [{ t: 'その他', menu: rest.map(a => link(a)) }] : [])];
      const lang = $$('#header .header-lang a'), now = $('#header .header-lang .is-active a') || lang[0], names = { JP: '日本語', EN: 'English' }, mine = $('#header .header-mypage');
      return {
        links,
        user: [
          now && { t: names[txt(now)] || txt(now), menu: lang.map(a => link(a, { t: names[txt(a)] || txt(a) })) },
          ...$$('#header .header-link a').map(a => link(a)),
          mine && { t: txt($('.header-mypage_btn', mine)) || this.me() || 'You', menu: $$('a:not(.header-mypage_btn)', mine).filter(a => txt(a)).map(a => link(a)) },
        ].filter(Boolean),
      };
    },
    me: () => $$('.navbar-right a[href^="/users/"], .header-mypage a[href^="/users/"]').map(a => a.getAttribute('href').match(/^\/users\/(\w+)$/)?.[1]).find(Boolean) || null,
    contest() {
      const [start, end] = $$('.contest-duration a').map(tokyo);
      return Number.isFinite(start) && Number.isFinite(end) ? { start, end } : null;
    },
    tasks: (doc = document) => $$('#main-container table tbody tr', doc).map(tr => {
      const a = $$('a[href*="/tasks/"]', tr), td = [...tr.cells];
      return a.length > 1 && { id: a[0].getAttribute('href').split('/').pop(), no: txt(a[0]), t: txt(a[1]), href: a[0].getAttribute('href'), time: txt(td[2]), memory: txt(td[3]), submit: a.concat($$('a', tr)).find(x => /submit/.test(x.getAttribute('href')))?.getAttribute('href') };
    }).filter(Boolean),
    page(path, memo) {
      const main = $('#main-container'), c = path.match(/^\/contests\/([^/]+)/)?.[1], inside = !!$('#contest-nav-tabs');
      const span = inside && this.contest(), whole = txt($('.contest-title')) || c, { short: name, full } = known(whole);
      const strip = $('#contest-nav-tabs ul.nav-tabs') || $('#user-nav-tabs');
      const tabs = strip ? $$(':scope > li:not(.pull-right)', strip).flatMap(li => {
        const menu = $$('.dropdown-menu a', li), a = $(':scope > a', li), on = li.classList.contains('active');
        const clean = x => { const badge = $('.badge', x); return link(x, { t: txt(x).replace(txt(badge), '').trim(), badge: txt(badge) }); };
        return menu.length ? menu.map(x => ({ ...clean(x), on: x.getAttribute('href') === path })) : a ? [{ ...clean(a), on }] : [];
      }) : [];
      const heading = $$('span.h2, h2', main).find(h => !h.closest('#task-statement, .panel, table'));
      // practice contests stay open for years, so they do not count as live
      const live = !!span && span.end - span.start < 60 * 864e5 && span.start <= Date.now() && Date.now() <= span.end;
      const base = {
        tabs, span, live, contest: inside ? c : null, contestName: name, keep: [main],
        drop: [$('#contest-nav-tabs'), $('#user-nav-tabs'), ...$$(':scope > hr, :scope > br, :scope > .a2a_kit', main), ...$$('.a2a_kit', main)].filter(Boolean),
      };
      const saved = memo.atcoder?.[c], letter = path.match(/_([a-z0-9]+)$/i)?.[1];

      const statement = $('#task-statement', main);
      if (statement && heading) {
        const full = own(heading), [, no, title] = full.match(/^([A-Za-z0-9]{1,3})\s*-\s*(.+)$/) || [, '', full];
        const limits = $$('p', main).find(p => !statement.contains(p) && /time limit|実行時間制限/i.test(p.textContent)), lt = txt(limits);
        const facts = [['Time', lt.match(/([\d.]+)\s*(m?sec)/)?.slice(1).join(' ')], ['Memory', lt.match(/([\d.]+)\s*(Mi?B|Gi?B|Ki?B)/)?.slice(1).join(' ')]].filter(f => f[1]);
        // KaTeX writes every number three times over, so take the source it keeps
        const score = $$('p', statement).find(p => /^\s*(Score|配点)/.test(p.textContent)), points = score && (txt($('annotation', score)) || txt(score).match(/\d+/)?.[0]);
        if (points) facts.push(['Points', points]);
        const tasks = saved?.tasks || [], i = tasks.findIndex(t => t.id === path.split('/').pop());
        const form = $('form.form-code-submit, form[action$="/submit"]', main), editorial = $('a[href*="editorial"]', heading);
        return {
          ...base, kind: 'problem', id: path.split('/').pop(), title, letter: no, no: no || false, kicker: name, facts, diff: this.diff(c, no || letter), keep: [statement, form].filter(Boolean), text: statement, form,
          langs: ($$(':scope > .lang > span', statement).length > 1 ? $$('#task-lang-btn [data-lang]') : []).map(el => ({ t: el.dataset.lang === 'ja' ? '日本語' : 'English', lang: el.dataset.lang, el })),
          submit: form ? null : { t: 'Submit', href: `/contests/${c}/submit?taskScreenName=${path.split('/').pop()}` }, actions: editorial ? [link(editorial)] : [],
          side: tasks.length ? [{ title: 'Tasks', items: tasks.map(t => ({ ...t, on: t.id === path.split('/').pop() })) }] : [], wantsList: !tasks.length, prev: tasks[i - 1], next: i >= 0 && tasks[i + 1],
        };
      }
      if (inside && /\/tasks\/?$/.test(path)) {
        const items = this.tasks().map(t => ({ ...t, diff: this.diff(c, t.no) }));
        const drop = [...base.drop, heading, $$('table', main)[0]?.closest('.panel, .table-responsive') || $$('table', main)[0], ...$$('.col-sm-12 > hr', main)].filter(Boolean), print = $$('a[href*="tasks_print"]', main), only = !more(main, [...drop, ...print]);
        if (items.length) return { ...base, kind: 'list', title: name, kicker: full, chapters: [{ name: '', items, big: true }], drop, extra: only ? print.map(a => link(a)) : [], keep: only ? [] : [main], store: { atcoder: { ...trim(memo.atcoder), [c]: { at: Date.now(), tasks: items } } } };
      }
      if (/^\/(home)?$/.test(path)) return { ...base, kind: 'home', title: 'AtCoder', upcoming: this.upcoming() };
      const top = inside && new RegExp(`^/contests/${c}/?$`).test(path);
      const face = $('.username', main), who = path.match(/^\/users\/(\w+)/)?.[1];
      // an editorial is the box after its heading; news and contest pages have a box of their own
      const editorial = heading && /\/editorial\/\d+$/.test(path) ? $('hr', heading.parentElement)?.nextElementSibling : null;
      // its heading holds the problem, the author and a link for printing; "Official" stands above it
      const about = editorial && $(':scope > a:not(.btn)', heading), by = editorial && $('.username', heading), sort = editorial ? $$(':scope > .label', heading.parentElement) : [];
      const tags = editorial ? [[...sort.map(txt), 'editorial'].join(' ').replace(/^e/, 'E'), by && link(by, { t: 'by ' + txt(by) })].filter(Boolean) : null;
      const actions = editorial ? [about && link(about, { t: 'Problem' }), ...$$('a.btn', heading).map(a => link(a))].filter(Boolean) : [];
      const post = /^\/posts\/[\w-]+/.test(path) ? $('.blog-post', main) : null;
      const text = editorial?.matches('div') ? editorial : top ? $('#contest-statement', main) : post;
      return {
        ...base, kind: 'sheet', tags, actions, title: top ? name : about ? txt(about) : who || (heading && txt(heading) !== whole ? (editorial && own(heading)) || txt(heading) : '') || document.title.replace(/ - AtCoder.*/, ''), kicker: top ? full : inside ? name : '',
        crumb: inside && !top ? { t: name, href: `/contests/${c}` } : null, drop: [...base.drop, top || !who ? heading : null, ...sort, editorial && $('hr', heading.parentElement), [heading, heading?.parentElement].map(e => e?.nextElementSibling).find(e => e?.tagName === 'HR'), top && $('.insert-participant-box h1, h1', main), post && $('.post-heading', post.parentElement)].filter(Boolean), wide: /standings|submissions|users|ranking|results|history/.test(path), top, text, codey: !!text && text === editorial && !!$('pre', text), codes: $$('pre#submission-code', main), language: language(main),
      };
    },
    upcoming: () => $$('#contest-table-upcoming tbody tr').map(tr => ({ at: tokyo($('a[href*="iso="]', tr)), a: $('a[href^="/contests/"]', tr) })).filter(x => x.a && x.at > Date.now()).sort((a, b) => a.at - b.at).map(x => ({ at: x.at, t: txt(x.a), href: x.a.getAttribute('href') })),
    samples: root => $$('.part > section, .io-style .part > section, section', root).flatMap(sec => {
      const label = $(':scope > h3', sec), pre = $(':scope > pre', sec), m = label && pre && txt(label).match(/^(?:Sample (Input|Output)|(入力)例|(出力)例)/);
      return m ? [{ kind: m[1] === 'Input' || m[2] ? 'in' : 'out', label, pre, part: sec.parentElement.classList.contains('part') ? sec.parentElement : sec, section: sec }] : [];
    }),
  };
  // task lists of the last few contests are enough
  const trim = all => Object.fromEntries(Object.entries(all || {}).sort((a, b) => b[1].at - a[1].at).slice(0, 11));

  /* ==================== QOJ ==================== */
  // The site runs on UOJ: Bootstrap 4, sections of a problem as tabs on one page, everything inside .uoj-content.
  // Links often start with "//qoj.ac/", so every address goes through here first.
  const local = a => { try { const u = new URL(a.getAttribute('href') || '', location.href); return u.host === location.host ? u.pathname + u.search + u.hash : u.href; } catch { return a.getAttribute('href') || ''; } };
  const near = (a, extra) => link(a, { href: /^(#|javascript:|$)/.test(a.getAttribute('href') || '') ? a.getAttribute('href') || '#' : local(a), ...extra });
  const tongues = { zh: 'zh-CN', 'zh-cn': 'zh-CN', 'zh-hans': 'zh-CN', 'zh-tw': 'zh-TW', 'zh-hant': 'zh-TW', 'pt-br': 'pt-BR' };
  const tongueOf = s => { const l = s.toLowerCase().replace(/_/g, '-'); return tongues[l] || l; };
  const chinese = s => (/[\u4e00-\u9fff]/.test(s) && !/[\u3040-\u30ff\uac00-\ud7a3]/.test(s) ? 'zh' : null);
  const qoj = {
    brand: 'QOJ', home: '/',
    ready: () => $('.uoj-content'),
    diff: () => null,
    me: () => { const a = $('.nav-pills .uoj-username') || $('.nav-pills a[href*="/user/profile/"]'); return a ? own(a) || txt(a) : null; },
    nav(path) {
      const at = h => { const p = h.split(/[?#]/)[0]; return p.length > 1 && (path === p || path.startsWith(p + '/') || (p === '/problems' && path.startsWith('/problem/')) || (p === '/contests' && path.startsWith('/contest/')) || (p === '/submissions' && path.startsWith('/submission/'))); };
      const entries = list => $$(':scope > li', list).map(li => {
        const top = $(':scope > a', li), menu = $$('.dropdown-menu a', li).filter(a => txt(a));
        return !top || !txt(top) ? null : menu.length ? { t: txt(top), menu: menu.map(a => near(a)) } : near(top, { on: at(local(top)) });
      }).filter(Boolean);
      const main = $('.navbar .navbar-nav'), account = $$('ul.nav-pills').find(u => !u.closest('.uoj-content'));
      return { links: main ? entries(main) : [{ t: 'Contests', href: '/contests' }, { t: 'Problems', href: '/problems' }, { t: 'Submissions', href: '/submissions' }], user: account ? entries(account) : [] };
    },
    page(path, memo) {
      const box = $('.uoj-content'), [, contest, id, said] = path.match(/^(?:\/contest\/(\d+))?\/problem\/([^/]+)(?:\/statement\/([\w-]+))?\/?$/) || [];
      const strip = $$('ul.nav-tabs', box).find(u => !u.closest('.tab-content, .card, .modal')), pills = $$('ul.nav-pills', box).find(u => !u.closest('.tab-content, .card, .modal'));
      const row = strip || pills, tabs = row ? $$('a.nav-link, li > a', row).filter((a, i, all) => txt(a) && all.indexOf(a) === i).map(a => near(a, { on: a.classList.contains('active') || a.parentElement.classList.contains('active') })) : [];
      const back = contest || path.match(/^\/contest\/(\d+)/)?.[1], seen = back && memo.qojc?.[back];
      const clock = $('#contest-countdown', box), live = !!txt(clock);
      const named = back && ($$('.page-header small', box).map(txt).find(Boolean) || $$(`a[href$="/contest/${back}"]`, box).map(a => txt(a)).find(t => t && !/back to|返回/i.test(t)) || seen?.name);
      const base = { tabs, keep: [box], drop: row ? [row] : [], live, crumb: back && named && path !== `/contest/${back}` ? { t: named, href: `/contest/${back}` } : null };

      const head = $$('h1.page-header, .page-header h1', box).filter(h => txt(h) && !($('small', h) && !own(h)))[0], strips = strip && $('.tab-content', box);
      if (id && head && strips) {
        const [, mark, title] = txt(head).match(/^(#?[\w-]{1,8})\s*[.．]\s*(.+)$/) || [, '', txt(head)];
        const pane = $(':scope > .tab-pane.active', strips) || $('#tab-statement', box), sheet = $('#tab-statement', box), here = !!sheet && pane === sheet;
        const frame = $('iframe#statements-pdf', sheet), article = $('article.uoj-article, article', sheet), body = frame ? frame.closest('article') || frame.parentElement : article;
        const badges = $$('.badge', box).filter(b => !strips.contains(b) && !row.contains(b) && b.compareDocumentPosition(row) & 4), facts = [], read = [], other = [];
        for (const b of badges) {
          const m = txt(b).match(/^(.{2,24}?)\s*[:：]\s*(.+)$/); if (!m) { other.push(b); continue; }
          facts.push([/time|时间|時間/i.test(m[1]) ? 'Time' : /memory|空间|空間|内存/i.test(m[1]) ? 'Memory' : /points|分/i.test(m[1]) ? 'Points' : m[1], m[2]]); read.push(b);
        }
        const versions = $$('a[href*="/statement/"]', box).map(a => { const l = local(a).match(/\/statement\/([\w-]+)$/)?.[1]; return l && { t: txt(a), lang: tongueOf(l), href: local(a), on: l === said }; }).filter(Boolean);
        const menu = versions.length ? $$('a[href*="/statement/"]', box)[0].closest('.dropdown, .btn-group') : null;
        const used = $$('.alert', box).find(a => $('ul.uoj-list a[href*="/contest/"]', a)), extra = $$('a.btn', box).filter(a => !strips.contains(a) && a.compareDocumentPosition(row) & 4);
        const tasks = seen?.tasks || [], i = tasks.findIndex(t => t.id === id), letter = !mark.startsWith('#') && /^[A-Z]\d*$/i.test(mark) ? mark : '';
        return {
          ...base, kind: 'problem', id, title, lang: chinese(title), code: letter ? '' : id, ghost: letter || id, letter, kicker: contest ? named || '' : '', contest: contest ? named || '' : '', facts, tags: other.map(txt), editor: true, label: '#' + id,
          tabs, frame, body, text: here ? body : null, pdf: here && !!frame, rest: true, versions: here ? versions : [], away: !here,
          send: { name: `#${id}. ${title}`, group: ['QOJ', contest && named].filter(Boolean).join(' - '), url: `https://qoj.ac${contest ? `/contest/${contest}` : ''}/problem/${id}` },
          submit: here ? tabs.find(t => /#tab-submit/.test(t.href)) : null, actions: extra.map(a => near(a)),
          side: [tasks.length && contest && { title: 'Problems', items: tasks.map(t => ({ ...t, on: t.id === id })) }, used && { title: 'Used in', items: $$('ul.uoj-list a', used).map(a => near(a)) }].filter(Boolean), lift: used ? [used] : [],
          prev: contest && tasks[i - 1], next: contest && i >= 0 && tasks[i + 1],
          drop: [...base.drop, head.closest('.page-header') === head || !clock || !live ? head.closest('.page-header') : head, ...$$('.page-header h1', box), ...(other.length ? [] : badges.map(b => b.parentElement).filter((p, k, all) => all.indexOf(p) === k && !more(p, badges))), ...read, ...extra, menu, used].filter(Boolean),
        };
      }

      if (/^\/problems(\/|$)/.test(path)) {
        const table = $$('table', box).find(t => $$('tbody a[href*="/problem/"]', t).length > 1);
        const rows = table ? $$('tbody tr', table).map(tr => {
          const a = $$('a[href*="/problem/"]', tr).find(x => /\/problem\/[^/]+$/.test(local(x)) && !/^#?\d+$/.test(txt(x))), pid = a && local(a).split('/').pop();
          if (!a) return null;
          const count = $$('a[href*="problem_id="]', tr).map(x => num(txt(x))), rate = txt($('.progress-bar', tr));
          return { id: pid, no: pid, t: txt(a), href: local(a), tags: $$('.uoj-problem-tag', tr).map(txt), solved: count.length ? count[0] : null, stat: count.length > 1 ? `${count[0].toLocaleString('en')} of ${count[1].toLocaleString('en')}${rate ? ` · ${rate}` : ''}` : '', diff: null, state: $('td.table-success', tr) ? 'done' : '' };
        }).filter(Boolean) : [];
        if (rows.length) {
          const boxes = $$('input[type="checkbox"]', box).filter(c => !table.contains(c)), pages = $$('ul.pagination', box), last = pages[pages.length - 1];
          const holder = table.closest('.table-responsive') || table, checks = boxes.map(c => c.closest('.checkbox') || c.closest('label') || c);
          const drop = [...base.drop, holder, ...checks, ...pages.slice(0, -1)], only = !more(box, [...drop, ...pages]);
          const known = new Map([...(memo?.qoj?.items || []), ...rows.map(({ id: k, t, href }) => ({ id: k, t, href, sub: '#' + k }))].map(p => [p.id, p]));
          return {
            ...base, kind: 'list', title: txt($('h1, h2', box)) || 'Problems', kicker: new URLSearchParams(location.search).get('search') ? `Search: ${new URLSearchParams(location.search).get('search')}` : '', chapters: [{ name: '', items: rows }],
            search: q => `/problems?search=${encodeURIComponent(q)}`, sorts: $$('thead a[href]', table).map(a => near(a)), toggles: boxes.map(c => ({ t: txt(c.closest('label')) || txt($(`label[for="${c.id}"]`, box)) || 'Show more', on: c.checked, el: c })),
            drop, keep: only ? (last ? [last] : []) : [box], open: only, store: { qoj: { items: [...known.values()].slice(-5000) } },
          };
        }
      }

      const top = back && path === `/contest/${back}`, big = $$('h1, h2, h3', box).find(h => txt(h) && !h.closest('article, .card, .tab-content, table, .list-group, .modal')), word = document.title.replace(/\s+-\s+QOJ(\.ac)?$/i, '');
      const front = big && !$$('table, article, .card, form, .list-group', box).some(e => e.compareDocumentPosition(big) & 4); // a heading further down belongs to its own section
      const title = path === '/' ? 'QOJ' : front ? txt(big) : word.replace(/\s+-\s+(Contest|Problem)s?$/i, '') || 'QOJ', store = {};
      if (top) { // a contest's own page is the one place that lists its problems
        const tasks = new Map();
        for (const a of $$(`a[href*="/contest/${back}/problem/"]`, box)) { const h = local(a), k = h.match(/\/problem\/([^/?#]+)$/)?.[1], t = txt(a), no = txt(a.closest('tr')?.cells[0]); if (k && t.length > 1 && !tasks.has(k)) tasks.set(k, { id: k, t: t.replace(/^[A-Z]\d*\.\s*/, ''), no: /^[A-Z]\d*$/.test(no) ? no : t.match(/^([A-Z]\d*)\.\s/)?.[1] || '', href: h }); }
        if (tasks.size) store.qojc = { ...trim(memo.qojc), [back]: { at: Date.now(), name: title, tasks: [...tasks.values()] } };
      }
      const articles = $$('article', box), text = articles.length === 1 && !$('form, iframe', articles[0]) && txt(articles[0]) ? articles[0] : null;
      return {
        ...base, kind: 'sheet', title, lang: chinese(title), crumb: top ? null : base.crumb, text, codey: !!text && !!$('pre', text), wide: /submission|standings|contest|ranklist|problems|statistics|hacks|^\/$/.test(path) || $$('thead th', box).length > 6,
        drop: [...base.drop, front && big].filter(Boolean), codes: /^\/submission\//.test(path) ? $$('pre', box).filter(x => $('code', x) || x.textContent.split('\n').length > 8).slice(0, 1) : [], language: txt(box).match(/(?:Language|语言)\s*[:：]\s*(\S+)/)?.[1] || language(box), store: Object.keys(store).length ? store : null,
      };
    },
    // A heading right before the block. UOJ writes "input" and "output" under "样例一"; others write "Sample Input 1".
    // "输入格式" and "Input Format" describe the input and are no samples.
    samples: root => $$('pre', root).flatMap(pre => {
      const label = pre.previousElementSibling, t = label && /^(H\d|P|STRONG|B)$/.test(label.tagName) ? txt(label).replace(/[【】\[\]]/g, '') : '';
      const m = /格式|format/i.test(t) ? null : t.match(/^(?:(?:sample|example|standard|[样樣]例|示例|例子)\s*[#＃]?\s*[\d一二三四五六七八九十]*\s*)?(?:(input|stdin|[输輸]入)|output|stdout|[输輸]出)\s*(?:sample|example|data|[样樣]例|示例|例子|数据|數據)?\s*[#＃]?\s*[\d一二三四五六七八九十]*\s*[:：]?$/i);
      return m ? [{ kind: m[1] ? 'in' : 'out', label, pre }] : [];
    }),
  };

  /* ==================== DMOJ ==================== */
  const dmoj = {
    brand: 'DMOJ', home: '/',
    ready: () => $('#navigation') && $('main#content'), // the admin pages and bare statements have only one of them
    // DMOJ gives every problem points for its difficulty, from 1 to about 50. In a contest they mean something else.
    diff: p => (p == null || $('#contest-info') ? null : p <= 5 ? 'easy' : p <= 12 ? 'medium' : 'hard'),
    me: () => { const a = $('#user-links > ul > li > a'); return a ? txt($('b', a)) || txt(a) : null; },
    nav(path) {
      const on = a => { const p = (a.getAttribute('href') || '').split(/[?#]/)[0]; return a.classList.contains('active') || (p.length > 1 && path.startsWith(p)); };
      const name = a => own(a) || txt(a), links = $$('#nav-list > li:not(.home-nav-element)').map(li => {
        const a = $(':scope > a', li); if (!a || !name(a)) return null;
        const under = $$(':scope > ul a', li).filter(name); // menus inside menus become one list
        return under.length ? { t: name(a), menu: [a, ...under].map(x => ({ ...link(x), t: name(x), on: on(x) })) } : { ...link(a), t: name(a), on: li.matches('.home-menu-item') ? path === '/' : on(a) };
      }).filter(Boolean);
      const mine = $('#user-links > ul > li');
      const user = mine ? [{ t: dmoj.me(), menu: [{ ...link($(':scope > a', mine)), t: 'Profile' }, ...$$(':scope > ul a', mine).map(a => link(a)), ...$$(':scope > ul button', mine).map(b => ({ t: txt(b), href: '#', el: b }))] }] : $$('#user-links a').map(a => link(a));
      return { links, user };
    },
    page(path, memo) {
      const box = $('main#content'), strip = $$(':scope .tabs', box).find(t => t.id !== 'mobile' && !t.closest('#content-body')) || null, head = $('.problem-title', box) || strip || $(':scope > h2', box);
      const title = txt($('h2', head) || (head?.matches('h2') ? head : null)) || document.title.replace(/ - DMOJ.*$/, ''), clock = $('#contest-time-remaining');
      const tabs = $$('ul > li.tab', strip).filter(li => txt(li)).map(li => { const a = $('a', li); return a ? link(a, { on: li.classList.contains('active') }) : { t: txt(li), href: '#', el: li, on: li.classList.contains('active') }; });
      const forms = $$('form', strip).map(f => { const b = $('input[type="submit"], button', f); return b && !b.disabled ? { t: b.value || txt(b), href: '#', el: b } : null; }).filter(Boolean); // join, leave, spectate
      const rule = $(':scope > hr', box), base = { title, lang: chinese(title), tabs, actions: forms, live: !!clock, keep: [box], drop: [head, rule].filter(Boolean) };

      const [, id] = path.match(/^\/problem\/([^/]+)\/?$/) || [], sheet = $('#content-left > .content-description', box), info = $('#content-right .info-float', box);
      if (id && sheet && info) {
        const entries = $$('.problem-info-entry', info), said = e => txt($('.pi-value', e)), called = e => txt($('.pi-name', e)).replace(/\s*[:：]$/, '');
        const extra = e => $$('.lang-limit', e.nextElementSibling?.matches('.problem-lang-limits') ? e.nextElementSibling : null).map(l => [txt($('.lang-name', l)), txt(l.lastElementChild)]);
        const [worth, time, memory] = entries, points = num(said(worth || info)), facts = entries.slice(0, 3).map((e, i) => [['Points', 'Time', 'Memory'][i], said(e)]);
        const submit = $('a.button', info), links = $$('a[href]', info).filter(a => a !== submit && !a.closest('.problem-info-entry, #allowed-langs, #problem-types, #available-judges') && txt(a));
        const is = (a, r) => r.test(a.getAttribute('href')), section = links.filter(a => is(a, /\/(submissions|rank|editorial)\b/));
        const solved = $('a .title-state', head), left = $('.submissions-left', info);
        const about = [
          ...entries.slice(3).map(e => ({ t: called(e), links: $$('a', e).map(a => link(a)), text: said(e) })),
          ...[[time, 'Time by language'], [memory, 'Memory by language']].map(([e, t]) => ({ t, rows: e ? extra(e) : [] })).filter(x => x.rows.length),
          // the types give away how to solve it, so they stay out of sight, and out of this copy, until somebody asks
          ...['#problem-types', '#allowed-langs', '#available-judges'].map(s => $(s, info)).filter(Boolean).map(e => ({ t: txt($('.toggle, .pi-name', e)).replace(/\s*[:：]$/, ''), shut: () => txt($('.toggled, .pi-value', e)) })),
        ];
        const pdf = $('a.view-pdf', head);
        return {
          ...base, kind: 'problem', id, facts, diff: dmoj.diff(points), ghost: points ? String(points) : '', state: solved ? (solved.matches('.solved-problem-color') ? 'done' : 'tried') : '',
          tags: [solved && { ...link(solved.closest('a')), t: solved.matches('.solved-problem-color') ? 'Solved' : 'Attempted' }, left && txt(left), ...$$('.organization-tag a', head).map(a => link(a))].filter(Boolean),
          tabs: [{ t: 'Statement', href: path, on: true }, ...section.map(a => link(a))], submit: submit?.hasAttribute('href') ? link(submit) : null,
          actions: pdf ? [{ ...link(pdf), t: 'PDF', title: txt(pdf) }] : [], rest: true, body: sheet,
          side: [{ title: 'About', about, items: links.filter(a => !section.includes(a)).map(a => link(a)), stays: true }],
          drop: [...base.drop, $('#content-right', box)],
        };
      }

      const table = $('#problem-table', box);
      if (table && /^\/problems\/?/.test(path)) {
        const cell = (tr, k) => { const i = $$('thead th', table).findIndex(t => t.classList.contains(k)); return i < 0 ? null : tr.cells[i]; };
        const rows = $$('tbody tr', table).map(tr => {
          const a = $('td.problem a', tr); if (!a) return null;
          const worth = txt($('td.p', tr)), rate = txt($('td.ac-rate', tr)), people = txt($('td.users', tr)), mark = $('td[solved]', tr)?.getAttribute('solved'), note = $('a[href$="/editorial"]', tr);
          return { id: a.getAttribute('href').split('/')[2], no: worth, t: txt(a), href: a.getAttribute('href'), sub: txt(cell(tr, 'category')), tags: [...$$('.type-tag', tr).map(txt), note && 'Editorial'].filter(Boolean), stat: [people && `${people} solved`, rate].filter(Boolean).join(' · '), statTitle: 'People who solved it, and the accepted share of all submissions', diff: dmoj.diff(num(worth)), state: { 1: 'done', 0: 'tried' }[mark] || '' };
        }).filter(Boolean);
        if (rows.length) {
          const filter = $('#filter-form', box), panel = filter?.closest('.sidebox') || filter, hot = $$('.hot-problem-link', box), pages = $$('ul.pagination', box), last = pages[pages.length - 1];
          const holder = table.closest('.h-scrollable-table') || table, known = new Map([...(memo?.dmoj?.items || []), ...rows.map(({ id: k, t, href, sub }) => ({ id: k, t, href, sub }))].map(p => [p.id, p]));
          const said = { solved: 'Solved', editorial: 'Editorial' }, asked = new URLSearchParams(location.search).get('search');
          return {
            ...base, kind: 'list', kicker: asked ? `Search: ${asked}` : '', chapters: [{ name: '', items: rows }],
            search: q => `/problems/?search=${encodeURIComponent(q)}`, sorts: $$('thead a[href]', table).map(a => { const k = a.closest('th').className, arrow = txt(a).match(/[▴▾▲▼↑↓]/)?.[0]; return link(a, { t: said[k] ? said[k] + (arrow ? ' ' + arrow : '') : txt(a), on: !!arrow }); }),
            side: [hot.length && { title: 'Hot problems', items: hot.map(a => link(a)) }].filter(Boolean),
            keep: [panel, last].filter(Boolean), open: true, lead: !!panel, drop: [...base.drop, holder, ...pages.slice(0, -1)],
            store: { dmoj: { items: [...known.values()].slice(-5000) } },
          };
        }
      }

      const sub = $('.submission-info', box), source = $('.source-code', box);
      return {
        ...base, kind: 'sheet', kicker: sub ? [...($('.submission-date', sub) || sub).childNodes].map(n => n.textContent.trim()).filter(Boolean).join(' · ') : '', wide: path === '/' || /^\/(submissions?|src|contests?|users|user|posts|runtimes|status|stats|organizations?|tickets?|problem\/[^/]+\/(rank|submissions))\b/.test(path) || $$('thead th', box).length > 6,
        drop: [...base.drop, sub].filter(Boolean), codes: /^\/src\//.test(path) && source ? $$('pre', source).slice(0, 1) : [], language: txt($('.submission-date > span', sub)),
      };
    },
    // An h4 before the block, with the site's own Copy button in between
    samples: root => $$('pre', root).flatMap(pre => {
      let label = pre.previousElementSibling; if (label?.matches('.copy-clipboard')) label = label.previousElementSibling;
      const m = label && /^H\d$/.test(label.tagName) && !/format|spec/i.test(txt(label)) ? txt(label).match(/^(?:sample|example|exemple)?s?\s*(?:(output|sortie)|(input|entrée))\b/i) : null;
      return m ? [{ kind: m[1] ? 'out' : 'in', label, pre }] : [];
    }),
  };

  const host = { 'cses.fi': 'cses', 'www.cses.fi': 'cses', 'oj.uz': 'ojuz', 'atcoder.jp': 'atcoder', 'qoj.ac': 'qoj', 'www.qoj.ac': 'qoj', 'dmoj.ca': 'dmoj', 'www.dmoj.ca': 'dmoj' };
  return { cses, ojuz, atcoder, qoj, dmoj, $, $$, txt, num, of: h => host[h] };
})();
