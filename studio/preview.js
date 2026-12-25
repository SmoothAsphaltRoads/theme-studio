// The Studio's preview: the same layout, themes and moments as on the sites, on a made-up problem.
(() => {
  const names = ['Paper Boats', 'Tide Tables', 'Lantern Walk', 'Night Ferry', 'Salt Roads', 'Bell Tower', 'Snow Fences', 'River Crossing', 'Last Train Home', 'Signal Fires', 'Harvest Moon', 'Map of Ropes'];
  const levels = ['easy', 'easy', 'medium', 'easy', 'medium', 'medium', 'medium', 'hard', 'hard', 'medium', 'hard', 'hard'];
  const items = names.map((t, i) => ({ id: String(i), t, href: '#', diff: levels[i], solved: Math.round(52000 / (i + 1) ** 1.35), tried: Math.round(58000 / (i + 1) ** 1.3), state: ['done', 'done', 'tried', 'done'][i] || '' }));
  const statement = document.getElementById('statement');
  const title = { easy: 'Paper Boats', medium: 'Lantern Walk', hard: 'River Crossing' };
  const reader = { ...JST.readers.cses, me: () => 'you' };
  const nav = { links: [{ t: 'Problem set', href: '#', on: true }, { t: 'Statistics', href: '#' }], user: [{ t: 'you', href: '#' }] };
  const act = { palette() {}, quick() {}, lang() {}, copy: async () => {} };
  let cfg, model;

  function pageOf(page, diff) {
    if (page === 'list') return { kind: 'list', title: 'Problem set', chapters: [{ name: 'River Problems', items }, { name: 'Mountain Problems', items: items.slice(3, 9) }], keep: [], drop: [], tabs: [] };
    const at = names.indexOf(title[diff]);
    return {
      kind: 'problem', id: 'demo', title: title[diff], kicker: 'River Problems', chapter: 3, no: at + 1, of: items.length, diff, tabs: [], keep: [statement], drop: [],
      facts: [['Time', '1.00 s'], ['Memory', '512 MB'], ['Solved by', items[at].solved.toLocaleString('en')], ['Success', Math.round(100 * items[at].solved / items[at].tried) + '%']],
      submit: { t: 'Submit', href: '#' }, side: [{ title: 'River Problems', items: items.map((x, i) => ({ ...x, on: i === at })) }], prev: items[at - 1], next: items[at + 1],
    };
  }
  window.preview = {
    show(settings, mine, page = 'problem', diff = 'medium') {
      cfg = settings; model = pageOf(page, diff);
      JST.look.fonts();
      const pic = JST.look.dress(cfg, 'cses', model, mine);
      const app = JST.shell.draw(reader, 'cses', model, nav, cfg, act);
      app.querySelector('.nav > .wrap').dataset.date = 'Daily edition  ·  ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '  ·  Price: one submission';
      app.querySelector('[data-k=success]')?.style.setProperty('--v', 0.78);
      JST.look.backdrop(cfg, model, pic);
    },
    // what: open, start, judging, AC, FIRST, BACK, PART, WA, TLE, MLE, RE, CE, RANK
    play(what) {
      const base = { problem: model.title, me: 'you' };
      JST.moments.settle();
      if (what === 'open') return JST.moments.open(model, cfg);
      if (what === 'start') return JST.moments.show({ ...base, kind: 'start' }, cfg);
      if (what === 'judging') return JST.moments.judging(cfg, '9 / 14', 9 / 14);
      if (what === 'RANK') return JST.moments.show({ ...base, kind: 'rank', rank: 'Cyan', color: '#00b4b4', rating: 1207 }, cfg);
      const good = { AC: { tries: 2 }, FIRST: { tries: 1, first: true }, BACK: { tries: 5 } }[what];
      return JST.moments.show({ ...base, kind: 'end', verdict: good ? 'AC' : what, tests: good ? '14 / 14' : '', test: good || what === 'CE' ? '' : 'test 7', score: what === 'PART' ? '60 of 100 points' : '', tries: 2, ...good }, cfg);
    },
  };
  document.addEventListener('click', e => { if (e.composedPath().some(n => n.tagName === 'A')) e.preventDefault(); }, true);
  JST.scene.follow(() => cfg && !cfg.still && cfg.theme === 'anime');
})();
