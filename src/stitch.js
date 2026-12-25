// oj.uz: the best result in every subtask over all of the reader's submissions, added up the way the IOI does.
// The site has no page for that, so this reads the list of submissions and then each submission, one page at a
// time with a pause between them. A finished submission is stored and never read again. Whatever a page says is
// checked first: whose submission it is, which problem it belongs to, and which subtasks it was judged with.
JST.stitch = (() => {
  const { h } = JST, { $, $$, txt } = JST.readers;
  const PAUSE = 350, FRESH = 10 * 60e3, PAGES = 60; // FRESH: a result this new may still change
  const sleep = ms => new Promise(r => setTimeout(r, ms)), byNew = (a, b) => b - a;
  let now = null, box = null; // the problem on this page and the card that shows it

  const handle = doc => { const a = $('.login-bar a[href*="/profile/"]', doc); try { return a && decodeURIComponent(a.getAttribute('href').split(/[?#]/)[0].replace(/\/$/, '').split('/').pop()); } catch { return null; } };
  const problemOf = a => { try { return decodeURIComponent(a.getAttribute('href').match(/^\/problem\/view\/([^/?#]+)/)[1]); } catch { return null; } };

  /* ---------- reading ---------- */
  let last = 0;
  async function page(url, me) {
    const wait = last + PAUSE - Date.now(); if (wait > 0) await sleep(wait);
    let res; try { res = await fetch(url, { credentials: 'same-origin' }); } catch { throw { why: 'net' }; } finally { last = Date.now(); }
    if ([403, 429, 503].includes(res.status)) throw { why: 'check' };
    if (!res.ok) throw { why: 'status', status: res.status };
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    last = Date.now();
    if (!$('#content', doc)) throw { why: 'odd' };
    if (handle(doc) !== me) throw { why: 'out' };
    return doc;
  }

  // One page of the list: every row's number, and for the rows that count when it was sent
  function rowsOf(doc, me, problem) {
    return $$('table.table tbody tr', doc).map(tr => {
      const a = $('a[href^="/submission/"]', tr), id = +(a?.getAttribute('href').match(/^\/submission\/(\d+)/)?.[1] || 0), p = $('a[href^="/problem/view/"]', tr);
      if (!id) return null;
      const who = $$('a[href*="/profile/"]', tr).map(x => decodeURIComponent(x.getAttribute('href').split(/[?#]/)[0].replace(/\/$/, '').split('/').pop()));
      const ours = !!p && problemOf(p) === problem;
      if (ours && !who.length) throw { why: 'odd' }; // nothing says whose it is, so it can't be counted
      return { id, ours: ours && who.includes(me), at: Date.parse($('span[data-timestamp-iso]', tr)?.getAttribute('data-timestamp-iso')) || 0, ce: /compil\w*\s+error|컴파일 (에러|오류)/i.test(txt(tr)) };
    }).filter(Boolean);
  }

  // One submission: { s: [[subtask, points, maximum]] }, { skip } for a compile error, { wait } while it is judged, or null
  function runOf(doc, problem) {
    const p = $$('#content a[href^="/problem/view/"]', doc); if (p.length && !p.some(a => problemOf(a) === problem)) return null;
    const label = txt($$('#content .progressbar .text', doc).find(e => !e.id.startsWith('my-score')));
    if (/^(ce\b|compil|컴파일)/i.test(label)) return { skip: 1 };
    const wait = !!label && !/^[\d.]+\s*\/\s*[\d.]+$/.test(label), s = [];
    for (const d of $$('div[id^="subtask_results_div_"]', doc)) {
      const no = d.id.match(/^subtask_results_div_(\d+)$/), m = txt($('span.subtask-score', d)).match(/^([\d.]+)\s*\/\s*([\d.]+)$/);
      if (no && m) s.push([+no[1], +m[1], +m[2]]); else if (no && !wait) return null;
    }
    return s.length ? { s, wait } : wait ? { wait } : null;
  }

  /* ---------- the sum ---------- */
  // The newest submission says which subtasks there are. Older ones judged with other maximum points don't count.
  function sum(runs) {
    const all = Object.keys(runs).map(Number).sort(byNew).filter(id => runs[id].s), key = r => r.s.map(([n, , max]) => n + ':' + max).sort().join();
    if (!all.length) return null;
    const ref = key(runs[all[0]]), used = all.filter(id => key(runs[id]) === ref), shift = runs[all[0]].s.some(([n, , max]) => n === 0 && max > 0) ? 1 : 0;
    const subs = runs[all[0]].s.filter(x => x[2] > 0).sort((a, b) => a[0] - b[0]).map(([n, , max]) => {
      let best = 0, from = null;
      for (const id of used) { const got = runs[id].s.find(x => x[0] === n)[1]; if (got > best) { best = got; from = id; } }
      return { n: n + shift, max, best, from };
    });
    const add = k => +subs.reduce((t, x) => t + x[k], 0).toFixed(2);
    return { subs, got: add('best'), of: add('max'), used: used.length, old: all.length - used.length, full: subs.length > 0 && subs.every(x => x.best >= x.max) };
  }

  /* ---------- the walk ---------- */
  // cover: the part of the list already gone through, from its newest number down to its oldest; end: nothing older exists
  async function walk(q) {
    const { me, problem } = q, saved = await JST.shelf.get('sub', q.key).catch(() => null);
    if (!q.runs) { q.runs = {}; q.todo = []; q.cover = null; if (saved?.v === 1) { Object.assign(q.runs, saved.runs); q.todo = saved.todo; q.cover = saved.cover; } }
    const save = () => JST.shelf.put('sub', q.key, { v: 1, runs: Object.fromEntries(Object.entries(q.runs).filter(([, r]) => !r.open)), todo: q.todo, cover: q.cover }).catch(() => {});
    const done = () => sum(q.runs)?.full, off = () => { if (!q.on()) throw { why: 'off' }; };
    q.sum = sum(q.runs); q.read = 0; q.odd = 0; q.more = false; paint();

    const take = async ([id, at]) => {
      if (q.runs[id] && !q.runs[id].open) return;
      off();
      const run = runOf(await page('/submission/' + id, me), problem);
      q.todo = q.todo.filter(t => t[0] !== id); delete q.runs[id];
      if (!run) q.odd++;
      else {
        const open = !!run.wait || !at || Date.now() - at < FRESH;
        if (open) q.todo.push([id, at]);
        if (run.s || run.skip) q.runs[id] = { ...(run.s ? { s: run.s } : { skip: 1 }), ...(open ? { open } : {}) };
      }
      q.read++; q.sum = sum(q.runs); paint(); await save();
    };
    if (done() && !q.todo.length) return;
    for (const t of [...q.todo].sort((a, b) => b[0] - a[0])) await take(t);

    let filter = `&problem=${encodeURIComponent(problem)}`, pages = 0;
    const list = async before => { off(); pages++; return page(`/submissions?handle=${encodeURIComponent(me)}${filter}${before ? `&direction=down&id=${before}` : ''}`, me); };
    // goes down the list from `before` (null: the newest) until it meets `until`; answers { top, low, end, whole }
    const down = async (before, until) => {
      let top = 0, low = before || Infinity;
      for (let first = !before; ; first = false) {
        if (pages >= PAGES) { q.more = true; return { top, low, end: false, whole: false }; }
        let doc = await list(low === Infinity ? null : low), rows = rowsOf(doc, me, problem);
        if (first && !$('table.table', doc)) throw { why: 'odd' };
        if (first && !rows.some(r => r.ours)) { // nothing here: true, or did the site not understand the filter?
          const was = filter; filter = ''; const all = await list(null), more = rowsOf(all, me, problem);
          if (more.some(r => r.ours)) rows = more; else filter = was;
        }
        const next = rows.filter(r => r.id < low).sort((a, b) => b.id - a.id);
        if (!next.length) return { top, low, end: true, whole: true };
        for (const r of next) {
          if (r.id <= until) return { top, low, end: false, whole: true };
          if (r.ours && !r.ce) await take([r.id, r.at]);
          top ||= r.id; low = r.id;
          if (done()) return { top, low, end: false, whole: false };
        }
      }
    };
    if (!done()) {
      const had = q.cover, a = await down(null, had?.top || 0);
      if (!had) { if (a.top) q.cover = { top: a.top, low: a.low, end: a.end }; }
      else if (a.whole) had.top = Math.max(had.top, a.top);
      await save();
      if (had && a.whole && !had.end && !done()) { const b = await down(had.low, 0); had.low = b.low; had.end = b.end; await save(); }
    }
  }

  function run(q) {
    if (q.job) return;
    q.step = 'load'; q.why = null; paint();
    q.job = walk(q).then(() => { q.step = 'done'; }, e => { if (e instanceof Error) console.error('[Judge Studio]', e); q.step = e?.why === 'off' ? 'new' : 'fail'; q.why = e?.why || 'odd'; q.status = e?.status; }).finally(() => { q.job = null; paint(); });
  }

  /* ---------- the card ---------- */
  const WHY = {
    check: 'oj.uz wants to check your browser first. Open your submissions, wait until they show, then come back and try again.', net: 'oj.uz could not be reached.', out: 'oj.uz says you are signed out. Sign in and try again.',
    odd: 'The pages of your submissions look different than expected, so they could not be read.',
  };
  const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
  function paint() {
    if (!box || !now) return;
    const q = now, s = q.sum, busy = q.step === 'load', url = `/submissions?handle=${encodeURIComponent(q.me)}&problem=${encodeURIComponent(q.problem)}`;
    const again = (t, fresh) => h('button.again', { type: 'button', onclick: () => { if (fresh) q.runs = null; (fresh ? JST.shelf.put('sub', q.key, null).catch(() => {}) : Promise.resolve()).then(() => run(q)); } }, t);
    const had = box.getRootNode().activeElement, held = had && box.contains(had) && had.textContent;
    const line = busy ? [h('span', {}, q.read ? `Reading your submissions, ${q.read} so far` : 'Looking through your submissions')]
      : q.step === 'fail' ? [h('span', {}, WHY[q.why] || `oj.uz answered with an error (${q.status}).`), h('span.acts', {}, again('Try again'), q.why === 'check' && h('a', { href: url, target: '_blank', rel: 'noopener' }, 'Open my submissions'))]
      : q.step === 'done' ? [h('span', {}, !s ? (Object.keys(q.runs).length || q.todo?.length ? 'None of your submissions here was judged yet.' : 'You have not sent a solution to this problem yet.') : s.full ? 'Every subtask is solved.' : `From ${n(s.used, 'submission')}.`), h('span.acts', {}, q.more ? again('Look further back') : again('Read again', true), s && h('a', { href: url }, 'My submissions'))] : [];
    const notes = [s?.old && `${n(s.old, 'older submission')} left out: the subtasks had other maximum points then.`, q.step !== 'load' && q.todo?.length && 'The newest result may still change.', q.odd && `${n(q.odd, 'submission')} could not be read.`, q.more && !busy && 'Older submissions were not looked at yet.'].filter(Boolean);
    box.replaceChildren(
      s ? h('div.total', {}, h('b', {}, s.got), h('span', {}, `of ${s.of}`)) : h('div.total', {}, h('b', {}, '–')),
      s && h('div.parts', { 'aria-hidden': 'true' }, s.subs.map(x => h('i', { style: { flex: x.max, '--v': x.best / x.max }, 'data-full': x.best >= x.max }))) || '',
      s && h('ol.subs', {}, s.subs.map(x => { const kids = [h('span.no', {}, `Subtask ${x.n}`), h('span.pts', {}, h('b', {}, x.best), ` / ${x.max}`), h('span.src', {}, x.from ? `#${x.from}` : 'no points yet')]; return h('li', { 'data-full': x.best >= x.max, 'data-none': !x.from }, x.from ? h('a', { href: `/submission/${x.from}`, title: `Submission ${x.from}` }, kids) : h('div', {}, kids)); })) || '',
      h('div.state', { role: 'status', 'data-busy': busy }, line, notes.map(t => h('span', {}, t))));
    if (held) [...box.querySelectorAll('button, a')].find(b => b.textContent === held)?.focus();
  }

  // The card for this problem, or null for someone who is signed out. Drawing it again never starts a second walk.
  function card(problem, on) {
    const me = handle(document); if (!me) return null;
    if (now?.problem !== problem || now.me !== me) now = { problem, me, key: `${me}/${problem}`, step: 'new', on };
    box = h('div.stitch'); now.on = on; paint();
    if (now.step === 'new') run(now);
    return h('section.pane.card.sewn', {}, JST.shell.glass(), h('h2', {}, 'Best of each subtask'), box);
  }
  return { card, sum, runOf, rowsOf };
})();
