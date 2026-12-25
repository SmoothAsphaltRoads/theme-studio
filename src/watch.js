// Follows a submission on the judge's own page: progress, verdict, which test failed, first try or not.
// Also notices when an AtCoder rating crosses into a new rank.
JST.watch = (() => {
  const { $, $$, txt } = JST.readers;
  const NAMES = [[/^(ac|accepted|correct|正解)$/i, 'AC'], [/^(wa|wrong)/i, 'WA'], [/^(tle|time)/i, 'TLE'], [/^(mle|memory)/i, 'MLE'], [/^(re|runtime|execution)/i, 'RE'], [/^(ce|compil\w+ error|컴파일 (에러|오류))/i, 'CE'], [/^(ole|ie|output limit|internal)/i, 'OTHER']];
  const named = t => NAMES.find(([re]) => re.test(t))?.[1];

  // { id, problem, verdict (undefined while judging), done, total, test, score }
  const READ = {
    cses(path) {
      const id = path.match(/\/result\/(\d+)/)?.[1];
      if (!id) return null;
      const rows = $$('.content table tr'), row = k => txt(rows.find(tr => txt(tr.cells[0]).toLowerCase().startsWith(k))?.cells[1]);
      const status = row('status'), result = row('result'), tests = rows.filter(tr => $('.verdict', tr) && /^#\d+/.test(txt(tr.cells[0])));
      const points = result.match(/^\d+$/), bad = tests.find(tr => named(txt($('.verdict', tr))) !== 'AC');
      return { id, problem: txt($('.title-block > h1')), ...count(status), verdict: points ? (+points[0] >= 100 ? 'AC' : 'PART') : named(result) || (/compile error/i.test(status) ? 'CE' : undefined), score: points && `${points[0]} points`, total0: tests.length, test: bad && `test ${txt(bad.cells[0]).slice(1)}` };
    },
    ojuz(path) {
      const id = path.match(/^\/submission\/(\d+)/)?.[1], label = id && $$('.progressbar .text').find(e => !e.id.startsWith('my-score')), t = txt(label);
      if (!t) return null;
      const s = t.match(/^([\d.]+)\s*\/\s*([\d.]+)$/);
      return { id, problem: txt($('#content a[href^="/problem/view/"]')), verdict: s ? (+s[1] >= +s[2] ? 'AC' : +s[1] ? 'PART' : 'WA') : named(t), score: s && +s[1] < +s[2] ? `${s[1]} of ${s[2]} points` : '' };
    },
    atcoder(path) {
      const one = path.match(/\/submissions\/(\d+)$/);
      if (!one && !/\/submissions\/me$/.test(path)) return null;
      const scope = one ? $('#main-container') : $$('#main-container tbody tr').find(tr => $('a[href*="/submissions/"]', tr));
      const label = scope && ($('#judge-status .label', scope) || $('.label', scope));
      if (!label) return null;
      const t = txt(label), bad = one && $$('table tbody tr', scope).find(tr => tr.cells.length > 2 && $('.label', tr.cells[1]) && !/^AC$/.test(txt(tr.cells[1])));
      return { id: one?.[1] || $$('a[href*="/submissions/"]', scope).map(a => a.getAttribute('href').match(/\/submissions\/(\d+)/)?.[1]).find(Boolean), problem: txt($('a[href*="/tasks/"]', scope)).replace(/^\w{1,3} - /, ''), ...count(t), verdict: named(t), test: bad && txt(bad.cells[0]).replace(/\.txt$/, '') };
    },
  };
  const count = t => { const m = t.match(/(\d+)\s*\/\s*(\d+)/); return m ? { done: +m[1], total: +m[2] } : {}; };

  // Other submissions to the same problem that the page itself lists
  function triedBefore(site) {
    if (site === 'cses') return $$('.sidebar a[href*="/result/"]').length > 1;
    if (site !== 'atcoder') return false;
    const tasks = $$('#main-container tbody a[href*="/tasks/"]').map(a => a.getAttribute('href'));
    return tasks.indexOf(tasks[0]) !== tasks.lastIndexOf(tasks[0]);
  }

  /* ---------- one submission ---------- */
  // now(): { cfg, live, on } as they are at that moment, since settings can change while the judge works
  async function submission(site, me, now) {
    const read = () => READ[site]?.(location.pathname), JUST = 'jst-submitted', PENDING = 'jst-pending';
    document.addEventListener('submit', e => { if (/submit/.test(e.target.action) || $('[name="sourceCode"], input[type="file"], [name="code"]', e.target)) sessionStorage.setItem(JUST, Date.now()); }, true);
    const first = read();
    if (!first) return;
    // judges may reload the page when they finish, so remember what was still pending
    const waited = sessionStorage.getItem(PENDING) === first.id, fresh = waited || Date.now() - (sessionStorage.getItem(JUST) || 0) < 90000;
    if (first.verdict && !fresh) return; // an old submission: nothing to announce
    sessionStorage.removeItem(JUST);
    if (!first.verdict) sessionStorage.setItem(PENDING, first.id);
    const key = `${site}:${first.problem}`, { attempts = {} } = await chrome.storage.local.get('attempts'), past = attempts[key] || { n: 0 }; // { n: tries, ac: solved }

    const playing = () => { const { cfg, live, on } = now(); return on && cfg.moments && (!live || cfg.momentsInContest); };
    let opening = Promise.resolve(), timer, over = false, tests; // the count is gone from the page once there is a verdict
    if (!first.verdict && !waited && !past.ac && playing()) opening = JST.moments.show({ kind: 'start', problem: first.problem }, now().cfg);
    const check = () => {
      const s = read();
      if (over || !s || s.id !== first.id) return;
      tests = s.total || tests;
      if (!s.verdict && playing()) JST.moments.judging(now().cfg, s.total ? `${s.done} / ${s.total}` : '', s.total ? s.done / s.total : null);
      clearTimeout(timer);
      if (s.verdict) timer = setTimeout(() => finish(s), site === 'ojuz' ? 2500 : 60); // oj.uz shows partial scores while judging: wait until they stop changing
    };
    const finish = async s => {
      over = true; seen.disconnect(); JST.moments.settle(); sessionStorage.removeItem(PENDING);
      attempts[key] = { n: past.n + 1, ac: past.ac || s.verdict === 'AC' }; chrome.storage.local.set({ attempts });
      await opening;
      const total = s.total || tests || s.total0;
      if (s.verdict !== 'OTHER' && playing()) JST.moments.show({ kind: 'end', ...s, tests: s.verdict === 'AC' && total ? `${total} / ${total}` : '', tries: past.n + 1, first: s.verdict === 'AC' && !past.n && !triedBefore(site), me: me() }, now().cfg);
    };
    const seen = new MutationObserver(check);
    seen.observe(document.body, { childList: true, subtree: true, characterData: true });
    check();
  }

  /* ---------- AtCoder ranks ---------- */
  const RANKS = [[0, 'Gray', '#8a8a8a'], [400, 'Brown', '#a0642d'], [800, 'Green', '#1f9a1f'], [1200, 'Cyan', '#00b4b4'], [1600, 'Blue', '#4060ff'], [2000, 'Yellow', '#c0c000'], [2400, 'Orange', '#ff8000'], [2800, 'Red', '#ff2a2a']];
  async function rank(user, now) {
    const { cfg, live, on } = now();
    if (!user || !on || !cfg.rankUp || live) return;
    const { rank: old } = await chrome.storage.local.get('rank');
    if (old?.user === user && Date.now() - old.at < 6 * 3600e3) return; // four times a day is plenty
    const res = await fetch(`/users/${user}/history/json`, { credentials: 'same-origin' }).catch(() => null);
    if (!res?.ok) return;
    const last = (await res.json()).filter(c => c.IsRated).pop();
    if (!last) return;
    const tier = RANKS.findLastIndex(r => last.NewRating >= r[0]);
    await chrome.storage.local.set({ rank: { user, tier, at: Date.now() } });
    if (old?.user === user && tier > old.tier) JST.moments.show({ kind: 'rank', rank: RANKS[tier][1], color: RANKS[tier][2], rating: last.NewRating, me: user }, cfg);
  }
  return { submission, rank, RANKS };
})();
