// Opening titles, the wait for the judge, verdicts and rank-ups. Decoration only: it is drawn over the
// page with animations that are cancelled at the end, so the page underneath is always in its normal
// state. Any key, click or scroll skips.
JST.moments = (() => {
  const { h } = JST;
  const OUT = 'cubic-bezier(.16,1,.3,1)', GLIDE = 'cubic-bezier(.76,0,.18,1)', SLAM = 'cubic-bezier(.6,0,.9,.35)';
  let stop = null;

  /* ---------- the stage ---------- */
  function perform(name, ms, build) {
    stop?.();
    const over = JST.shell.over;
    if (!over) return Promise.resolve();
    const box = h('div.moment.' + name, { 'aria-hidden': 'true' }), played = [], events = ['keydown', 'pointerdown', 'wheel']; let tidy;
    const anim = (el, frames, o) => { if (el) played.push(el.animate(frames, { duration: ms, fill: 'both', ...o })); };
    over.append(box);
    return new Promise(done => {
      const end = () => {
        if (stop !== end) return;
        stop = null; clearTimeout(timer);
        events.forEach(e => removeEventListener(e, skip, true));
        played.forEach(a => a.cancel()); box.remove(); tidy?.(); done();
      };
      const skip = () => end(), timer = setTimeout(end, ms);
      events.forEach(e => addEventListener(e, skip, { capture: true, passive: true }));
      stop = end;
      const after = build(box, anim, ms); tidy = typeof after === 'function' ? after : null;
    });
  }

  const pieces = () => {
    const app = JST.shell.app, q = s => app.querySelector(s), scene = JST.scene.el;
    return { app, title: q('.title'), plate: q('.plate'), scene, art: scene.querySelector('.art'), head: [...app.querySelectorAll('.nav, .kicker > *, .facts, .tags, .do, .tabs')], panes: [...app.querySelectorAll('.stage .pane, .pager a')] };
  };
  // Hidden until `a` (0 to 1 of the scene), in place by `b`. Glass only fades: moving it would tear the frost behind it.
  function arrive(anim, els, a, b, { dy = 16, dx = 0, step = 0.025 } = {}) {
    els.forEach((el, i) => {
      const s = Math.min(0.96, a + i * step), e = Math.min(1, b + i * step), away = `${dx}px ${dy}px`;
      anim(el, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: s, easing: OUT }, { opacity: 1, offset: e }, { opacity: 1, offset: 1 }]);
      for (const kid of el.matches('.pane') ? [...el.children].filter(c => !c.matches('.glass')) : [el]) anim(kid, [{ translate: away, offset: 0 }, { translate: away, offset: s, easing: OUT }, { translate: '0px 0px', offset: e }, { translate: '0px 0px', offset: 1 }]);
    });
  }
  // The transform that puts an element's text in the middle of the screen, filling `k` of its width
  function centre(el, k, most = 1.5) {
    const box = el.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(el);
    const t = range.getBoundingClientRect(), s = Math.min(most, innerWidth * k / t.width, innerHeight * 0.42 / t.height);
    return (zoom = 1) => { const z = s * zoom; return `translate(${innerWidth / 2 - box.left - z * (t.left - box.left + t.width / 2)}px, ${innerHeight / 2 - box.top - z * (t.top - box.top + t.height / 2)}px) scale(${z})`; };
  }
  const shake = (anim, el, delay, power = 10) => anim(el, Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? 'none' : `translate(${(i % 2 ? 1 : -1) * power * (1 - i / 8)}px, ${(i % 3 - 1) * power * 0.6 * (1 - i / 8)}px)` })), { duration: 380, delay, fill: 'none' });
  const letters = text => [...text].map(c => h('span', {}, c));

  function sparks(box, colors, shape, n = 120, delay = 0) {
    const c = h('canvas.sparks'), W = c.width = innerWidth, H = c.height = innerHeight, g = c.getContext('2d'), TAU = Math.PI * 2;
    box.append(c);
    const bits = Array.from({ length: n }, () => { const a = Math.random() * TAU, v = 200 + Math.random() * 950; return { x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H / 2, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * 0.85 - 150, s: 2 + Math.random() * 5, c: colors[Math.floor(Math.random() * colors.length)], life: 0.9 + Math.random() * 1.3, r: Math.random() * TAU }; });
    const from = performance.now() + delay; let last = from;
    requestAnimationFrame(function step(t) {
      if (!c.isConnected) return;
      requestAnimationFrame(step);
      if (t < from) { last = t; return; }
      const dt = Math.min(0.04, (t - last) / 1000), age = (t - from) / 1000; last = t; g.clearRect(0, 0, W, H);
      for (const b of bits) {
        if (age > b.life) continue;
        const drag = 1 - 1.9 * dt; b.vx *= drag; b.vy = b.vy * drag + 330 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += 5 * dt;
        g.globalAlpha = 1 - (age / b.life) ** 2; g.fillStyle = g.strokeStyle = b.c;
        if (shape === 'pixel') g.fillRect(Math.round(b.x / 5) * 5, Math.round(b.y / 5) * 5, b.s > 4 ? 10 : 5, b.s > 4 ? 10 : 5);
        else if (shape === 'paper') { g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillRect(-b.s, -b.s * 0.6 * Math.abs(Math.cos(b.r)), b.s * 2.4, b.s * 1.3 * Math.abs(Math.cos(b.r)) + 0.6); g.restore(); }
        else if (shape === 'petal') { g.beginPath(); g.ellipse(b.x, b.y, b.s * 1.5, b.s * 0.8 * Math.abs(Math.cos(b.r)) + 0.5, b.r, 0, TAU); g.fill(); }
        else { g.lineWidth = b.s * 0.5; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.045, b.y - b.vy * 0.045); g.stroke(); }
      }
    });
  }

  /* ==================== opening titles ==================== */
  const OPEN = {
    // A letterboxed slit opens on the picture, the title fills it, then settles into its place on the page
    anime: (m, cfg) => perform('open', m.diff === 'hard' ? 2100 : 1850, (box, anim, ms) => {
      const p = pieces(), hard = m.diff === 'hard', at = centre(p.title, 0.8), where = p.app.querySelector('.where'), end = { transform: 'none', opacity: 1, filter: 'none' };
      const top = h('div.bar'), low = h('div.bar.low');
      for (const [el, d] of [[top, -1], [low, 1]]) anim(el, [{ transform: 'none', easing: OUT }, { transform: `translateY(${d * 62}%)`, offset: 0.2 }, { transform: `translateY(${d * 66}%)`, offset: 0.58, easing: GLIDE }, { transform: `translateY(${d * 101}%)`, offset: 0.92 }, { transform: `translateY(${d * 101}%)` }]);
      anim(p.art, [{ scale: hard ? '1.5' : '1.22', easing: hard ? OUT : 'ease-out' }, { scale: hard ? '1.08' : '1.05', offset: hard ? 0.24 : 0.6 }, { scale: '1' }]);
      p.title.style.transformOrigin = '0 0';
      if (hard) {
        anim(p.title, [{ transform: at(3), opacity: 0, filter: 'blur(14px)', easing: SLAM }, { transform: at(1), opacity: 1, filter: 'none', offset: 0.17 }, { transform: at(1.045), opacity: 1, offset: 0.6, easing: GLIDE }, end]);
        const flash = h('div.flash'), lines = h('div.speed');
        box.append(lines, flash);
        anim(flash, [{ opacity: 0 }, { opacity: 0, offset: 0.16 }, { opacity: 0.85, offset: 0.175 }, { opacity: 0, offset: 0.36 }, { opacity: 0 }]);
        anim(lines, [{ opacity: 0, rotate: '0deg' }, { opacity: 0, offset: 0.16 }, { opacity: 1, offset: 0.18 }, { opacity: 0.6, offset: 0.48 }, { opacity: 0, rotate: '5deg', offset: 0.62 }, { opacity: 0, rotate: '5deg' }]);
        shake(anim, p.scene, ms * 0.17, 16);
      } else anim(p.title, [{ transform: at(1.12), opacity: 0, filter: 'blur(12px)', easing: 'ease-out' }, { transform: at(1.1), opacity: 0, filter: 'blur(12px)', offset: 0.1, easing: OUT }, { transform: at(1.03), opacity: 1, filter: 'blur(0px)', offset: 0.34 }, { transform: at(1), opacity: 1, filter: 'blur(0px)', offset: 0.6, easing: GLIDE }, end]);
      box.append(top, low);
      const tag = h('p.tag', {}, where && h('b', { lang: where.lang || null }, where.textContent), h('span', {}, m.kicker || ''));
      box.append(tag);
      anim(tag, [{ opacity: 0, letterSpacing: '.5em' }, { opacity: 0, letterSpacing: '.5em', offset: 0.2, easing: OUT }, { opacity: 1, letterSpacing: '.12em', offset: 0.44 }, { opacity: 1, letterSpacing: '.12em', offset: 0.56 }, { opacity: 0, letterSpacing: '.12em', offset: 0.66 }, { opacity: 0 }]);
      arrive(anim, p.head, 0.82, 0.98, { dy: 10, step: 0.006 }); arrive(anim, p.panes, 0.76, 0.99, { dy: 46, step: 0.012 });
    }),

    // The print is pulled one colour at a time, the way it was made
    woodblock: () => perform('open', 2100, (box, anim) => {
      const p = pieces(), art = p.art.style.backgroundImage, pos = getComputedStyle(p.art).backgroundPosition;
      const paper = h('div.sheet0'), plate = (cls, ink) => h('div.ink.' + cls, { style: { 'background-image': ink ? `${art}, linear-gradient(${ink}, ${ink})` : art, 'background-position': pos } });
      const plates = [plate('key'), plate('blue', '#1d5592'), plate('earth', '#c9672f')];
      const press = h('div.press', {}, paper, plates); p.scene.append(press);
      plates.forEach((el, i) => { const t = 0.07 + i * 0.13; anim(el, [{ opacity: 0, translate: `${i % 2 ? -9 : 9}px 5px` }, { opacity: 0, translate: `${i % 2 ? -9 : 9}px 5px`, offset: t, easing: OUT }, { opacity: 1, translate: '0px 0px', offset: t + 0.07 }, { opacity: 1, translate: '0px 0px' }]); });
      anim(press, [{ opacity: 1 }, { opacity: 1, offset: 0.48 }, { opacity: 0, offset: 0.62 }, { opacity: 0 }]);
      const where = p.app.querySelector('.where');
      anim(p.plate, [{ clipPath: 'inset(-40px 0 101% 0)' }, { clipPath: 'inset(-40px 0 101% 0)', offset: 0.5, easing: GLIDE }, { clipPath: 'inset(-40px 0 0% 0)', offset: 0.76 }, { clipPath: 'inset(-40px 0 0% 0)' }]);
      anim(where, [{ scale: '1.9', opacity: 0 }, { scale: '1.9', opacity: 0, offset: 0.77, easing: SLAM }, { scale: '1', opacity: 1, offset: 0.84 }, { scale: '1', opacity: 1 }]);
      arrive(anim, p.head.filter(x => x !== where && !p.plate.contains(x)), 0.7, 0.9, { dy: 0 }); arrive(anim, p.panes, 0.62, 0.9, { dy: 60 });
      return () => press.remove();
    }),

    manga: m => perform('open', 1500, (box, anim, ms) => {
      const p = pieces(), hero = p.app.querySelector('.hero > .wrap'), hard = m.diff === 'hard', r = hero.getBoundingClientRect();
      anim(hero, [{ clipPath: 'polygon(0 0,0 0,0 100%,0 100%)', easing: OUT }, { clipPath: 'polygon(0 0,108% 0,100% 100%,0 100%)', offset: 0.24 }, { clipPath: 'polygon(0 0,108% 0,100% 100%,0 100%)' }]);
      anim(p.title, [{ scale: '3', opacity: 0 }, { scale: '3', opacity: 0, offset: 0.2, easing: SLAM }, { scale: '.92', opacity: 1, offset: 0.33 }, { scale: '1.05', opacity: 1, offset: 0.4 }, { scale: '1', opacity: 1, offset: 0.46 }, { scale: '1', opacity: 1 }]);
      shake(anim, hero, ms * 0.33, 12);
      const lines = h('div.focus', { style: { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' } }), sfx = h('div.sfx', { style: { left: r.right - Math.min(430, r.width * 0.36) + 'px', top: r.top + 26 + 'px' } }, letters(hard ? 'ゴゴゴゴ' : 'ドン!!'));
      box.append(lines, sfx);
      anim(lines, [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.33 }, { opacity: 1, offset: 0.6 }, { opacity: 0, offset: 0.72 }, { opacity: 0 }]);
      [...sfx.children].forEach((s, i) => { const t = 0.33 + i * 0.05; anim(s, [{ scale: '2.6', opacity: 0 }, { scale: '2.6', opacity: 0, offset: t, easing: SLAM }, { scale: '1', opacity: 1, offset: t + 0.07 }, { scale: '1', opacity: 1, offset: 0.84 }, { scale: '1.1', opacity: 0, offset: 0.97 }, { opacity: 0 }]); });
      arrive(anim, p.head.filter(x => !hero.contains(x)), 0, 0.1); arrive(anim, p.panes, 0.42, 0.62, { dy: 90 });
    }),

    arcade: m => perform('open', 1750, (box, anim) => {
      const where = JST.shell.app.querySelector('.where'), hole = h('div.iris'), text = h('div.ready', {}, h('b', {}, where?.textContent || 'STAGE'), h('span', {}, m.title), h('i', {}, 'READY?'));
      box.append(hole, text);
      anim(hole, [{ width: '0', height: '0' }, { width: '0', height: '0', offset: 0.62, easing: 'steps(11)' }, { width: '260vmax', height: '260vmax' }]);
      anim(text, [{ opacity: 0 }, { opacity: 0, offset: 0.08 }, { opacity: 1, offset: 0.081 }, { opacity: 1, offset: 0.6 }, { opacity: 0, offset: 0.601 }, { opacity: 0 }]);
      anim(text.lastChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 210, iterations: 6, easing: 'steps(2, jump-none)' });
    }),

    news: () => perform('open', 1350, (box, anim) => {
      const { app, scene } = pieces(), dark = h('div.press0'); scene.append(dark);
      app.style.transformOrigin = '50% 50vh';
      anim(app, [{ transform: 'rotate(-1110deg) scale(.03)', background: '#f0e9d9', boxShadow: '0 0 90px #000' }, { transform: 'rotate(0deg) scale(.94)', background: '#f0e9d9', boxShadow: '0 0 90px #000', offset: 0.72, easing: 'ease-in-out' }, { transform: 'none', background: '#f0e9d9', boxShadow: '0 0 0 #000' }], { easing: 'cubic-bezier(.2,.55,.3,1)' });
      anim(dark, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]);
      return () => dark.remove();
    }),

    race: () => perform('open', 2000, (box, anim, ms) => {
      const p = pieces(), lamps = Array.from({ length: 5 }, () => h('i', {}, h('b'), h('b'))), gantry = h('div.gantry', {}, lamps);
      box.append(gantry);
      anim(gantry, [{ translate: '-50% -130%', easing: OUT }, { translate: '-50% 0', offset: 0.1 }, { translate: '-50% 0', offset: 0.66, easing: SLAM }, { translate: '-50% -140%', offset: 0.8 }, { translate: '-50% -140%' }]);
      lamps.forEach((l, i) => l.querySelectorAll('b').forEach(b => { const on = 0.11 + i * 0.075; anim(b, [{ background: '#2a0709', boxShadow: '0 0 0 #ff2230' }, { background: '#2a0709', boxShadow: '0 0 0 #ff2230', offset: on }, { background: '#ff2230', boxShadow: '0 0 34px #ff2230', offset: on + 0.004 }, { background: '#ff2230', boxShadow: '0 0 34px #ff2230', offset: 0.58 }, { background: '#2a0709', boxShadow: '0 0 0 #ff2230', offset: 0.584 }, { background: '#2a0709', boxShadow: '0 0 0 #ff2230' }]); }));
      anim(p.art, [{ scale: '1.5', filter: 'brightness(.55)' }, { scale: '1.46', filter: 'brightness(.55)', offset: 0.58, easing: OUT }, { scale: '1', filter: 'none' }]);
      const wipe = (el, t) => anim(el, [{ clipPath: 'polygon(0 0,0 0,0 100%,0 100%)' }, { clipPath: 'polygon(0 0,0 0,0 100%,0 100%)', offset: t, easing: OUT }, { clipPath: 'polygon(14px 0,100% 0,calc(100% - 26px) 100%,0 100%)', offset: Math.min(1, t + 0.2) }, { clipPath: 'polygon(14px 0,100% 0,calc(100% - 26px) 100%,0 100%)' }]);
      wipe(p.title, 0.59);
      arrive(anim, p.app.querySelectorAll('.kicker > *').length ? [...p.app.querySelectorAll('.kicker > *, .facts li')] : [], 0.62, 0.76, { dy: 0, dx: -40, step: 0.022 });
      arrive(anim, [...p.app.querySelectorAll('.nav, .do, .tabs')], 0.7, 0.86, { dy: 0 }); arrive(anim, p.panes, 0.64, 0.86, { dy: 40 });
      shake(anim, p.scene, ms * 0.585, 7);
    }),
  };

  /* ==================== waiting for the judge ==================== */
  const WAIT = { anime: ['審判の刻', 'Judging'], woodblock: ['審議中', 'Judging'], manga: ['ゴゴゴゴ', 'Judging'], arcade: ['', 'NOW TESTING'], news: ['', 'At the printers'], race: ['', 'Under review'], blueprint: ['', 'Being checked'], midnight: ['', 'Judging'], daylight: ['', 'Judging'] };
  // k: how much is done, 0 to 1, or null when the site doesn't say. The picture loses its colour and gets it back test by test.
  function judging(cfg, text, k) {
    const over = JST.shell.over, app = JST.shell.app, [jp, en] = WAIT[cfg.theme];
    if (!over) return;
    let bar = over.querySelector('.judge');
    if (!bar) over.append(bar = h('div.judge', { 'data-theme': cfg.theme, role: 'status' }, cfg.japanese && jp ? h('b', { lang: 'ja' }, jp) : null, h('span', {}, en), h('i'), h('em')));
    bar.lastChild.textContent = text || ''; bar.toggleAttribute('data-blind', k == null);
    for (const el of [bar, app, JST.scene.el]) { el.style.setProperty('--judge', k ?? 0.15); el.setAttribute('data-judging', ''); }
  }
  function settle() {
    JST.shell.over?.querySelector('.judge')?.remove();
    for (const el of [JST.shell.app, JST.scene.el]) { el?.removeAttribute('data-judging'); el?.style.removeProperty('--judge'); }
  }

  /* ==================== verdicts ==================== */
  const SAY = {
    anime: { start: 'いざ、勝負', AC: '突破', FIRST: '一撃', BACK: '逆転', PART: 'あと一歩', WA: 'まだだ…', TLE: '遅い', MLE: '抱えすぎ', RE: '崩壊', CE: '詠唱失敗', RANK: '限界突破' },
    woodblock: { start: 'いざ', AC: '天晴', FIRST: '一本', BACK: '逆転', PART: '惜しい', WA: '無念', TLE: '刻限', MLE: '満杯', RE: '難破', CE: '読めぬ', RANK: '昇格' },
    manga: { start: 'いざ!', AC: 'ドン!!', FIRST: '一撃!!', BACK: '逆転!!', PART: 'くっ…!', WA: 'ガーン', TLE: 'シーン…', MLE: 'ドカーン', RE: 'バキッ', CE: 'ハァ?', RANK: '限界突破!!' },
    arcade: { start: 'FIGHT!', AC: 'STAGE CLEAR', FIRST: 'PERFECT!', BACK: 'STAGE CLEAR', PART: 'ALMOST!', WA: 'GAME OVER', TLE: 'TIME UP', MLE: 'MEMORY FULL', RE: 'FATAL ERROR', CE: 'BAD CARTRIDGE', RANK: 'LEVEL UP!' },
    race: { start: 'Lights out', AC: 'Finish', FIRST: 'Pole to flag', BACK: 'Comeback win', PART: 'In the points', WA: 'DNF', TLE: 'Out of time', MLE: 'Overweight', RE: 'Engine failure', CE: 'False start', RANK: 'Promoted' },
    blueprint: { start: '', AC: 'Approved', FIRST: 'Approved', BACK: 'Approved', PART: 'Revise', WA: 'Rejected', TLE: 'Overdue', MLE: 'Oversized', RE: 'Structural failure', CE: 'Illegible', RANK: 'Certified' },
  };
  const PLAIN = { AC: 'Accepted', PART: 'Partly right', WA: 'Wrong answer', TLE: 'Time limit exceeded', MLE: 'Memory limit exceeded', RE: 'Runtime error', CE: 'Compile error' };
  const BIG = { FIRST: 'First try', BACK: 'Comeback', AC: 'Accepted', PART: 'So close', WA: 'Not yet', TLE: 'Too slow', MLE: 'Too much memory', RE: 'It broke', CE: "Didn't compile", start: 'Here we go', RANK: 'New rank' };

  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  // The facts, in words: verdict, which test, how many tries
  function detail(s) {
    const out = [s.score ? `${PLAIN[s.verdict]}: ${s.score}` : PLAIN[s.verdict]];
    if (s.verdict !== 'AC' && s.test) out[0] += ` on ${s.test}`;
    if (s.verdict === 'AC' && s.tries > 1) out[0] += ` on the ${nth(s.tries)} try`;
    if (s.verdict === 'AC' && s.tests) out.push(`all ${s.tests.split(' / ')[1]} tests`);
    if (s.verdict !== 'AC' && s.tries > 1) out.push(`try ${s.tries}`);
    return out.join(', ');
  }
  function headline(s) {
    const p = s.problem || 'Problem';
    return { AC: s.first ? [`${p} solved at first attempt`, 'Judge confirms: every test passed'] : [`${p} falls at last`, s.tries > 1 ? `Success on the ${nth(s.tries)} try` : 'Every test passed'], PART: [`${p} half solved`, s.score ? `Judge awards ${s.score}` : 'More points still on the table'], WA: [`${p} stands firm`, s.test ? `Wrong answer reported on ${s.test}` : 'Wrong answer reported'], TLE: ['Solution still running', `${p} exceeds its time limit`], MLE: ['Memory supplies exhausted', `${p} needs a leaner approach`], RE: ['Program collapses mid-run', `Runtime error halts ${p}`], CE: ['Compiler refuses to print', `${p} submission does not compile`] }[s.verdict];
  }

  const PLAY = {
    // A slit of the picture tears open across the dark page and the word lands in it
    anime(s) {
      return perform('cut', s.kind === 'start' ? 1250 : s.good ? 2900 : 1900, (box, anim, ms) => {
        const p = pieces(), band = h('div.band', {}, h('div.view', { style: { 'background-image': p.art.style.backgroundImage } }), h('div.shade')), rules = [h('div.rule'), h('div.rule.low')];
        const jp = s.word && s.japanese, word = h('div.word' + (jp ? '.ja' : ''), { lang: jp ? 'ja' : null }, jp ? letters(s.word) : s.big), line = h('p.line', {}, jp && h('b', {}, s.big), h('span', {}, s.note)), gap = s.good ? 0 : 21;
        box.append(h('div.dim'), band, ...rules, word, line);
        box.classList.toggle('bad', !s.good);
        anim(box.firstChild, [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }]);
        const shut = 'polygon(0 50%,100% 50%,100% 50%,0 50%)', open = s.good ? 'polygon(0 9%,100% 0,100% 91%,0 100%)' : 'polygon(0 27%,100% 24%,100% 73%,0 76%)';
        anim(band, [{ clipPath: shut, easing: OUT }, { clipPath: open, offset: 0.14 }, { clipPath: open, offset: 0.86, easing: GLIDE }, { clipPath: shut }]);
        anim(band.firstChild, [{ scale: '1.35', easing: 'ease-out' }, { scale: '1.05' }]);
        rules.forEach((r, i) => anim(r, [{ scale: '0 1', translate: `0 ${(i ? -1 : 1) * 22}vh`, easing: OUT }, { scale: '1 1', translate: '0 0', offset: 0.16 }, { scale: '1 1', translate: '0 0', offset: 0.84, easing: GLIDE }, { scale: '0 1', translate: `0 ${(i ? -1 : 1) * 22}vh` }]));
        const parts = jp ? [...word.children] : [word], out = [{ opacity: 1, offset: 0.84 }, { opacity: 0, offset: 0.94 }, { opacity: 0 }];
        parts.forEach((c, i) => { const t = 0.07 + i * Math.min(0.045, 0.16 / parts.length); anim(c, s.good || s.kind === 'start' ? [{ scale: '2.7', opacity: 0, filter: 'blur(10px)' }, { scale: '2.7', opacity: 0, filter: 'blur(10px)', offset: t, easing: SLAM }, { scale: '1', opacity: 1, filter: 'none', offset: t + 0.07 }, ...out] : [{ translate: '0 -24px', opacity: 0 }, { translate: '0 -24px', opacity: 0, offset: t, easing: OUT }, { translate: '0 0', opacity: 1, offset: t + 0.16 }, ...out]); });
        anim(line, [{ opacity: 0, translate: '0 14px' }, { opacity: 0, translate: '0 14px', offset: 0.22, easing: OUT }, { opacity: 1, translate: '0 0', offset: 0.34 }, ...out]);
        if (s.good) { shake(anim, band, ms * 0.13, 12); sparks(box, [getComputedStyle(box).getPropertyValue('--j-accent').trim() || '#fff', '#fff', '#ffe3f1'], 'petal', 130, ms * 0.13); }
        if (s.kind !== 'start') anim(p.scene, [{ filter: `grayscale(${s.good ? 1 : 0.4})`, easing: 'ease-in' }, { filter: s.good ? 'grayscale(0) brightness(1.25)' : 'grayscale(1) brightness(.7)', offset: 0.34 }, { filter: s.good ? 'none' : 'grayscale(1) brightness(.7)', offset: 0.7 }, { filter: 'none' }]);
      });
    },

    // A seal stamped on the page
    woodblock(s) {
      return perform('stamp', s.kind === 'start' ? 1100 : s.good ? 2700 : 1900, (box, anim, ms) => {
        const { app } = pieces(), jp = s.japanese && s.word, seal = h('div.seal' + (jp ? '' : '.latin'), { lang: jp ? 'ja' : null }, jp ? s.word : s.big), strip = h('p.strip', {}, h('b', {}, s.big), h('span', {}, s.note));
        box.classList.toggle('bad', !s.good && s.kind !== 'start');
        box.append(h('div.dim'), h('div.pair', {}, seal, strip));
        anim(box.firstChild, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }]);
        anim(seal, [{ scale: '2.5', rotate: '-14deg', opacity: 0, easing: SLAM }, { scale: '1', rotate: '-4deg', opacity: 1, offset: 0.11 }, { scale: '1', rotate: '-4deg', opacity: 1, offset: 0.86 }, { scale: '1', rotate: '-4deg', opacity: 0 }]);
        anim(strip, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 100% 0 0)', offset: 0.17, easing: OUT }, { clipPath: 'inset(0 0% 0 0)', offset: 0.36 }, { clipPath: 'inset(0 0% 0 0)', opacity: 1, offset: 0.86 }, { clipPath: 'inset(0 0% 0 0)', opacity: 0 }]);
        shake(anim, app, ms * 0.11, s.good ? 9 : 5);
        if (s.good) sparks(box, ['#f7c9d4', '#fbe3e8', '#e79ab0'], 'petal', 90, ms * 0.12);
      });
    },

    manga(s) {
      return perform('page', s.kind === 'start' ? 1000 : s.good ? 2500 : 1800, (box, anim, ms) => {
        const { app } = pieces(), jp = s.japanese && s.word, word = h('div.shout' + (jp ? '.ja' : ''), { lang: jp ? 'ja' : null }, letters(jp ? s.word : s.big + '!')), cap = h('p.cap', {}, h('b', {}, s.big), h('span', {}, s.note));
        box.classList.toggle('bad', !s.good && s.kind !== 'start');
        box.append(h('div.lines'), h('div.star'), word, cap);
        anim(box.children[0], [{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }]);
        anim(box.children[1], [{ scale: '0', rotate: '-20deg', easing: OUT }, { scale: '1', rotate: '0deg', offset: 0.13 }, { scale: '1.03', rotate: '2deg', offset: 0.86, easing: SLAM }, { scale: '0', rotate: '10deg' }]);
        [...word.children].forEach((c, i) => { const t = 0.05 + i * 0.03; anim(c, [{ scale: '3.4', opacity: 0 }, { scale: '3.4', opacity: 0, offset: t, easing: SLAM }, { scale: '.9', opacity: 1, offset: t + 0.055 }, { scale: '1', opacity: 1, offset: t + 0.09 }, { scale: '1', opacity: 1, offset: 0.86 }, { scale: '1.4', opacity: 0, offset: 0.96 }, { opacity: 0 }]); });
        anim(cap, [{ opacity: 0, translate: '-50% 40px' }, { opacity: 0, translate: '-50% 40px', offset: 0.2, easing: OUT }, { opacity: 1, translate: '-50% 0', offset: 0.3 }, { opacity: 1, translate: '-50% 0', offset: 0.88 }, { opacity: 0, translate: '-50% 0' }]);
        shake(anim, app, ms * 0.1, s.good ? 16 : 7);
      });
    },

    arcade(s) {
      return perform('game', s.kind === 'start' ? 1000 : s.good ? 3000 : 2400, (box, anim) => {
        const row = (a, b) => b && h('li', {}, h('span', {}, a), h('b', {}, b));
        const count = h('b', {}, '9'), win = h('div.win', {}, h('h2', {}, s.word || s.big), s.kind !== 'start' && h('ul', {}, row('Stage', s.problem), row('Result', PLAIN[s.verdict] || s.note), row('Tests', s.tests), row(s.good ? 'Tries' : 'Failed at', s.good ? String(s.tries || 1) : s.test)), s.kind !== 'start' && h('p', {}, s.good ? 'PRESS ANY KEY' : ['CONTINUE? ', count]));
        box.classList.toggle('bad', !s.good && s.kind !== 'start');
        box.append(h('div.dim'), win);
        anim(box.firstChild, [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.93 }, { opacity: 0 }], { easing: 'steps(5)' });
        anim(win, [{ clipPath: 'inset(50% -8px)', easing: 'steps(6)' }, { clipPath: 'inset(-8px)', offset: 0.1 }, { clipPath: 'inset(-8px)', offset: 0.92, easing: 'steps(6)' }, { clipPath: 'inset(50% -8px)' }]);
        win.querySelectorAll('li').forEach((li, i) => anim(li, [{ opacity: 0 }, { opacity: 0, offset: 0.16 + i * 0.07 }, { opacity: 1, offset: 0.161 + i * 0.07 }, { opacity: 1 }]));
        if (!s.good) for (let i = 8; i >= 0; i--) setTimeout(() => { count.textContent = i; }, 500 + (8 - i) * 210);
        if (s.good && s.kind !== 'start') sparks(box, ['#ffcf3f', '#6fe7ff', '#ff7fd0', '#62f08d'], 'pixel', 110, 260);
      });
    },

    news(s) {
      if (s.kind === 'start') return Promise.resolve();
      return perform('extra', s.good ? 3400 : 2500, (box, anim) => {
        const [head, sub] = s.kind === 'rank' ? [`${s.me || 'Local coder'} reaches ${s.rank}`, `Rating now ${s.rating}`] : headline(s), brand = JST.shell.app.querySelector('.brand')?.textContent || '';
        const column = n => h('div.col', {}, Array.from({ length: n }, (_, i) => h('i', { style: { width: i === n - 1 ? '62%' : '100%' } })));
        const paper = h('div.front', {}, h('div.top', {}, `The ${brand} Times`), h('div.date', {}, h('span', {}, 'Extra edition'), h('span', {}, new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))), h('h2', {}, head), h('h3', {}, sub), h('div.cols', {}, column(9), h('div.pic', {}, s.good ? h('b', {}, s.first ? '1' : '✓') : h('b', {}, '✗')), column(9)));
        box.append(h('div.dim'), paper);
        anim(box.firstChild, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }]);
        anim(paper, [{ transform: 'rotate(-1090deg) scale(0)', easing: 'cubic-bezier(.2,.6,.3,1)' }, { transform: 'rotate(-5deg) scale(1.04)', offset: 0.3 }, { transform: 'rotate(-4deg) scale(1)', offset: 0.35 }, { transform: 'rotate(-3deg) scale(1)', opacity: 1, offset: 0.9 }, { transform: 'rotate(-3deg) scale(.96)', opacity: 0 }]);
      });
    },

    race(s) {
      return perform('flag', s.kind === 'start' ? 1000 : s.good ? 2900 : 1900, (box, anim) => {
        const cloth = h('div.cloth'), board = h('div.result', {}, h('b', {}, s.word || s.big), h('span', {}, s.note));
        box.classList.toggle('bad', !s.good && s.kind !== 'start');
        box.append(h('div.dim'), ...(s.good && s.kind !== 'start' ? [cloth] : []), board);
        anim(box.firstChild, [{ opacity: 0 }, { opacity: 1, offset: 0.07 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }]);
        anim(cloth, [{ transform: 'translateX(-125%) skewX(-14deg)', easing: 'cubic-bezier(.3,.1,.3,1)' }, { transform: 'translateX(125%) skewX(-14deg)', offset: 0.42 }, { transform: 'translateX(125%) skewX(-14deg)' }]);
        const shut = 'polygon(0 0,0 0,0 100%,0 100%)', open = 'polygon(3% 0,100% 0,97% 100%,0 100%)', gone = 'polygon(100% 0,100% 0,97% 100%,97% 100%)', t = s.good && s.kind !== 'start' ? 0.16 : 0.03;
        anim(board, [{ clipPath: shut }, { clipPath: shut, offset: t, easing: OUT }, { clipPath: open, offset: t + 0.14 }, { clipPath: open, offset: 0.88, easing: SLAM }, { clipPath: gone }]);
        if (s.good && s.kind !== 'start') sparks(box, ['#fff', '#e10b1c', '#ffd93b'], 'paper', 120, 620);
      });
    },

    blueprint(s) {
      if (s.kind === 'start') return Promise.resolve();
      return perform('approve', s.good ? 2300 : 1700, (box, anim, ms) => {
        const mark = h('div.mark0', {}, h('b', {}, s.word || s.big), h('span', {}, s.note));
        box.classList.toggle('bad', !s.good); box.append(mark);
        anim(mark, [{ transform: 'rotate(-16deg) scale(2.4)', opacity: 0, easing: SLAM }, { transform: 'rotate(-7deg) scale(1)', opacity: 1, offset: 0.11 }, { transform: 'rotate(-7deg) scale(1)', opacity: 1, offset: 0.86 }, { transform: 'rotate(-7deg) scale(1)', opacity: 0 }]);
        shake(anim, JST.shell.app, ms * 0.11, 5);
      });
    },

    quiet(s) {
      if (s.kind === 'start') return Promise.resolve();
      return perform('note', 4200, (box, anim) => {
        box.append(h('div.toast' + (s.good ? '' : '.bad'), {}, h('b', {}, s.kind === 'rank' ? s.big : s.problem), h('span', {}, s.note)));
        anim(box.firstChild, [{ opacity: 0, translate: '0 16px', easing: OUT }, { opacity: 1, translate: '0 0', offset: 0.07 }, { opacity: 1, translate: '0 0', offset: 0.94 }, { opacity: 0, translate: '0 0' }]);
      });
    },
  };

  /* ---------- what the rest of the extension calls ---------- */
  const calm = cfg => cfg.still || JST.scene.calm();
  const noise = (cfg, name) => { if (cfg.sound) try { chrome.runtime.sendMessage({ sound: name, theme: cfg.theme, volume: cfg.volume }); } catch { /* extension was reloaded */ } };

  async function open(m, cfg) {
    if (!OPEN[cfg.theme] || calm(cfg)) return;
    // start only once the title's own typeface is there, or it would change halfway
    const app = JST.shell.app, title = app.querySelector('.title'), font = getComputedStyle(title);
    app.style.opacity = 0;
    await Promise.race([document.fonts.load(`${font.fontWeight} 40px ${font.fontFamily}`, m.title), new Promise(r => setTimeout(r, 260))]).catch(() => {});
    app.style.opacity = '';
    if (app !== JST.shell.app) return; // redrawn meanwhile
    noise(cfg, m.diff === 'hard' ? 'openHard' : 'open');
    return OPEN[cfg.theme](m, cfg);
  }
  // s: { kind: 'start' | 'end' | 'rank', verdict, first, tries, test, tests, score, problem, me, rank, rating, color }
  function show(s, cfg) {
    const key = s.kind === 'start' ? 'start' : s.kind === 'rank' ? 'RANK' : s.verdict === 'AC' ? (s.first ? 'FIRST' : s.tries > 2 ? 'BACK' : 'AC') : s.verdict;
    const full = { ...s, good: s.kind === 'rank' || s.verdict === 'AC', word: SAY[cfg.theme]?.[key], big: BIG[key], japanese: cfg.japanese && !!SAY[cfg.theme]?.[key], note: s.kind === 'start' ? s.problem || '' : s.kind === 'rank' ? `${s.rank}, rating ${s.rating}` : detail(s) };
    noise(cfg, s.kind === 'start' ? 'start' : s.kind === 'rank' ? 'rank' : full.good ? 'good' : s.verdict === 'TLE' ? 'late' : 'bad');
    const over = JST.shell.over; // a new rank is shown in its own colour
    if (s.color && over) { over.style.setProperty('--j-accent', s.color); over.dataset.rank = ''; }
    return (calm(cfg) ? PLAY.quiet : PLAY[cfg.theme] || PLAY.quiet)(full).then(() => { if (s.color && over) { over.style.removeProperty('--j-accent'); delete over.dataset.rank; } });
  }

  return { open, show, judging, settle, skip: () => stop?.(), get busy() { return !!stop; }, SAY };
})();
