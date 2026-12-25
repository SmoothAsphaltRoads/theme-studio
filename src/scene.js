// The picture behind the page, and what drifts in front of it. Everything stops when the tab is
// hidden, after a minute without input, and for people who ask their system for less motion.
JST.scene = (() => {
  const { h } = JST;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  let box, canvas, ctx, kind = '', bits = [], raf = 0, last = 0, touched = Date.now(), still = false, freeze = false, blurred = false, W = 0, H = 0;

  /* ---------- the picture ---------- */
  function set(el, { theme, art, soft, pos, motes, quiet, plain }) {
    box = el; still = quiet; kind = motes || ''; solid = !!plain; lighter();
    box.dataset.theme = theme;
    box.style.setProperty('--pos', pos || '50% 50%');
    let layers = box.querySelector('.art');
    if (!layers) { box.replaceChildren(h('div.art'), h('div.soft'), canvas = h('canvas'), h('div.veil')); layers = box.firstChild; ctx = canvas.getContext('2d'); }
    if (layers.dataset.src !== (art || '')) {
      layers.dataset.src = art || '';
      layers.style.backgroundImage = art ? `url("${art}")` : 'none';
      if (art && !still && !calm()) layers.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    }
    layers.nextSibling.style.backgroundImage = soft ? `url("${soft}")` : 'none'; blurred = !!soft;
    size(); fill(); depth(); wake();
  }
  function size() { if (!canvas) return; W = canvas.width = innerWidth; H = canvas.height = innerHeight; }

  /* ---------- drifting bits ---------- */
  const COUNT = { petals: 26, leaves: 20, rain: 130, snow: 70, embers: 42, fireflies: 24, stars: 46, dust: 26, pixels: 40 };
  const glow = {}; // soft round lights, drawn once
  function light(color, r) {
    const key = color + r;
    if (glow[key]) return glow[key];
    const c = glow[key] = document.createElement('canvas'); c.width = c.height = r * 2;
    const g = c.getContext('2d'), f = g.createRadialGradient(r, r, 0, r, r, r);
    f.addColorStop(0, `rgba(${color},1)`); f.addColorStop(0.18, `rgba(${color},.75)`); f.addColorStop(0.5, `rgba(${color},.16)`); f.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = f; g.fillRect(0, 0, r * 2, r * 2);
    return c;
  }
  const born = (first) => {
    const z = rnd(0.35, 1), b = { x: rnd(0, W), y: first ? rnd(0, H) : -20, z, t: rnd(0, 99) };
    if (kind === 'petals' || kind === 'leaves') Object.assign(b, { vx: rnd(-34, -12) * z, vy: rnd(24, 46) * z, s: (kind === 'leaves' ? 11 : 7) * z + 3, a: rnd(0, TAU), spin: rnd(-1.6, 1.6), x: rnd(0, W * 1.25) });
    else if (kind === 'rain') Object.assign(b, { vx: -90 * z, vy: rnd(820, 1150) * z, s: 24 * z, x: rnd(0, W * 1.15) });
    else if (kind === 'snow') Object.assign(b, { vx: rnd(-14, 6), vy: rnd(22, 58) * z, s: 3.4 * z });
    else if (kind === 'embers') Object.assign(b, { vx: rnd(-6, 26), vy: rnd(-62, -20) * z, s: rnd(3, 9) * z, y: first ? rnd(0, H) : H + 12 });
    else if (kind === 'fireflies') Object.assign(b, { vx: 0, vy: 0, s: rnd(8, 20) * z, y: rnd(H * 0.35, H) });
    else if (kind === 'stars') Object.assign(b, { vx: 0, vy: 0, s: rnd(3, 8) * z, y: rnd(0, H * 0.5) });
    else if (kind === 'pixels') Object.assign(b, { vx: 0, vy: 0, s: 4, x: Math.round(rnd(0, W) / 4) * 4, y: Math.round(rnd(0, H * 0.45) / 4) * 4 });
    else Object.assign(b, { vx: rnd(-7, 7), vy: rnd(-9, -2), s: rnd(3, 9) * z, y: first ? rnd(0, H) : H + 10 });
    return b;
  };
  function fill() { bits = kind && !still && !simple && !calm() ? Array.from({ length: Math.round(COUNT[kind] * Math.min(1.3, W * H / 1.6e6)) }, () => born(true)) : []; if (ctx) ctx.clearRect(0, 0, W, H); }

  const PAINT = {
    petals(b) { ctx.globalAlpha = 0.85 * b.z; ctx.fillStyle = '#ffd3e4'; ctx.beginPath(); ctx.ellipse(0, 0, b.s, b.s * 0.55 * Math.abs(Math.cos(b.t * 1.3)) + 0.6, 0, 0, TAU); ctx.fill(); },
    leaves(b) { ctx.globalAlpha = 0.9 * b.z; ctx.fillStyle = b.z > 0.7 ? '#f0793a' : '#c9472a'; ctx.beginPath(); const w = Math.abs(Math.cos(b.t * 1.1)) * 0.8 + 0.2; for (let i = 0; i < 10; i++) { const r = i % 2 ? b.s * 0.42 : b.s, a = i * TAU / 10; ctx.lineTo(Math.cos(a) * r * w, Math.sin(a) * r); } ctx.fill(); },
  };
  let meteor = null;
  function step(now) {
    raf = 0;
    if (document.hidden || !bits.length || !box?.isConnected || Date.now() - touched > 60000) return;
    raf = requestAnimationFrame(step); timed(true);
    if (now - last < 32) return; // 30 frames a second is plenty for a backdrop
    const dt = Math.min(0.06, (now - last) / 1000) * (freeze ? 0 : 1); last = now;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > H + 24 || b.y < -30 || b.x < -40) { bits[i] = born(false); continue; }
      if (PAINT[kind]) { b.x += Math.sin(b.t * 1.4) * 14 * dt; b.a += b.spin * dt; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); PAINT[kind](b); ctx.restore(); continue; }
      if (kind === 'rain') { ctx.globalAlpha = 0.3 * b.z; ctx.strokeStyle = '#d5e6ff'; ctx.lineWidth = 1.1 * b.z; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + b.vx * 0.022, b.y + b.s); ctx.stroke(); continue; }
      if (kind === 'pixels') { ctx.globalAlpha = Math.sin(b.t * 2 + i) > 0.2 ? 0.95 : 0.3; ctx.fillStyle = i % 5 ? '#fff' : '#ffd98a'; ctx.fillRect(b.x, b.y, b.s, b.s); continue; }
      let a = 0.7 * b.z, r = b.s, c = '255,255,255';
      if (kind === 'fireflies') { b.x += Math.cos(b.t * 0.7 + i) * 15 * dt; b.y += Math.sin(b.t * 0.9 + i * 2) * 12 * dt; a = (0.5 + 0.5 * Math.sin(b.t * 1.7 + i)) ** 2; c = '205,255,130'; r = b.s * 1.5; }
      else if (kind === 'embers') { b.x += Math.sin(b.t * 2.1) * 20 * dt; a = 0.55 + 0.4 * Math.sin(b.t * 9 + i); c = '255,146,66'; r = b.s * 1.6; }
      else if (kind === 'stars') a = 0.35 + 0.6 * Math.abs(Math.sin(b.t * 0.9 + i));
      else if (kind === 'dust') { a = 0.35 * b.z; c = '255,240,205'; r = b.s * 1.6; }
      else if (kind === 'snow') { b.x += Math.sin(b.t) * 9 * dt; r = b.s * 1.5; a = 0.9 * b.z; }
      ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.drawImage(light(c, 24), b.x - r, b.y - r, r * 2, r * 2);
    }
    if (kind === 'stars') { // now and then, a shooting star
      if (!meteor && Math.random() < 0.004) meteor = { x: rnd(W * 0.35, W), y: rnd(0, H * 0.22), t: 0 };
      if (meteor) {
        meteor.t += dt; const u = meteor.t / 0.9, x = meteor.x - u * 420, y = meteor.y + u * 190, g = ctx.createLinearGradient(x, y, x + 170, y - 77);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = Math.max(0, Math.sin(Math.min(1, u) * Math.PI)); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 170, y - 77); ctx.stroke();
        if (u >= 1) meteor = null;
      }
    }
    ctx.globalAlpha = 1;
  }
  function wake() { touched = Date.now(); if (!raf && bits.length && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); } }

  /* ---------- slow drawing ---------- */
  // Glass and drifting petals are nothing to a graphics card, but without one they can take half a second a
  // frame. So the drifting and the first scroll are timed, and where either crawls, panels turn solid and the
  // picture stands still.
  const SLOW = 70, KEY = 'jst-light'; // ms a frame; remembered for twelve hours
  let simple = false, solid = false, gaps = [], prev = 0, pace = 0, scrolled = 0, resting = 0; // resting: 1 while the drifting is timed, 2 after
  try { simple = Date.now() - localStorage.getItem(KEY) < 432e5; } catch { /* storage is off */ }
  const lighter = () => { for (const el of [box, JST.shell.app]) el?.toggleAttribute('data-light', simple || solid); };
  function time(now) {
    if (prev) gaps.push(now - prev);
    prev = now;
    if (gaps.length >= 9 || (gaps.length >= 4 && gaps.reduce((a, b) => a + b) > 1200)) {
      const slow = gaps.sort((a, b) => a - b)[gaps.length >> 1] > SLOW; pace = 0;
      gaps = slow || resting !== 1 ? null : []; if (resting === 1) resting = 2; // quick at rest says nothing about scrolling
      if (slow) { simple = true; try { localStorage.setItem(KEY, Date.now()); } catch { /* only this page, then */ } lighter(); fill(); }
    } else pace = resting === 1 || now - scrolled < 700 ? requestAnimationFrame(time) : 0;
  }
  function timed(rest) {
    if (simple || !gaps || document.readyState !== 'complete' || performance.now() < 2500) return; // a page still loading is no measure
    if (!rest) scrolled = performance.now(); else if (resting || pace) return; else resting = 1;
    if (!pace) { prev = 0; pace = requestAnimationFrame(time); }
  }

  /* ---------- following the reader ---------- */
  let px = 0, py = 0, tx = 0, ty = 0, moving = 0;
  function glide() {
    px += (tx - px) * 0.09; py += (ty - py) * 0.09;
    for (const el of [box, JST.shell.app]) if (el) { el.style.setProperty('--px', px.toFixed(2) + 'px'); el.style.setProperty('--py', py.toFixed(2) + 'px'); }
    moving = Math.abs(tx - px) + Math.abs(ty - py) > 0.15 ? requestAnimationFrame(glide) : 0;
  }
  // The picture goes out of focus as the reader moves down into the statement
  function depth() {
    JST.shell.app?.toggleAttribute('data-scrolled', scrollY > 12);
    if (!box) return;
    const read = Math.min(1, Math.max(0, (scrollY - 40) / (innerHeight * 0.45))).toFixed(2), shows = +read === 0 || !blurred ? 'sharp' : +read === 1 ? 'soft' : 'both';
    if (box.style.getPropertyValue('--read') !== read) box.style.setProperty('--read', read);
    if (box.dataset.shows !== shows) box.dataset.shows = shows; // the layer nobody sees is not drawn at all
  }
  function follow(on) {
    addEventListener('pointermove', e => {
      wake();
      if (!on() || simple || calm()) return;
      tx = (0.5 - e.clientX / innerWidth) * 20; ty = (0.5 - e.clientY / innerHeight) * 12;
      if (!moving) moving = requestAnimationFrame(glide);
    }, { passive: true });
    addEventListener('scroll', () => { wake(); depth(); timed(); }, { passive: true });
    addEventListener('keydown', wake, { passive: true });
    addEventListener('resize', () => { if (box?.isConnected) { size(); fill(); wake(); } });
    document.addEventListener('visibilitychange', () => { prev = 0; if (!document.hidden) wake(); });
  }

  return { set, follow, wake, calm, depth, stop(on) { freeze = on; }, get el() { return box; } };
})();
