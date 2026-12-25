// Every sound is made here from oscillators and noise; there are no audio files.
// JST.play(event, theme, volume 0-100). Events: open, openHard, start, good, bad, late, rank.
var JST = globalThis.JST || {};
JST.play = (() => {
  let ac, out;
  const env = (t, peak, len, attack = 0.004) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(out); return g; };
  const tone = (t, f, len, peak = 0.2, type = 'sine', to = f) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len * 0.8); o.connect(env(t, peak, len)); o.start(t); o.stop(t + len + 0.05); };
  const hiss = (t, len, f, peak = 0.2, q = 0.8, to = f, attack = 0.004) => {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), w = ac.createBiquadFilter(); s.buffer = b; w.type = 'bandpass'; w.Q.value = q; w.frequency.setValueAtTime(f, t); w.frequency.exponentialRampToValueAtTime(to, t + len); s.connect(w).connect(env(t, peak, len, attack)); s.start(t);
  };
  const drum = (t, f = 92, p = 0.7) => { tone(t, f * 1.7, 0.5, p, 'sine', f * 0.55); hiss(t, 0.06, 900, p * 0.5); };
  const bell = (t, f, p = 0.16, len = 1.6) => [[1, 1], [2.01, 0.5], [2.76, 0.32], [5.4, 0.14]].forEach(([k, a]) => tone(t, f * k, len / Math.sqrt(k), p * a));
  const wood = (t, p = 0.5) => { tone(t, 1240, 0.07, p, 'triangle', 1100); tone(t, 2130, 0.045, p * 0.6, 'sine'); hiss(t, 0.02, 3000, p * 0.4); };
  const pluck = (t, f, p = 0.3) => { // a string: noise going round a short loop, losing its edge each time
    const n = Math.round(ac.sampleRate / f), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * 1.6), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = i < n ? Math.random() * 2 - 1 : (d[i - n] + d[i - n + 1 < 0 ? 0 : i - n + 1]) * 0.4975;
    const s = ac.createBufferSource(); s.buffer = b; s.connect(env(t, p, 1.5, 0.002)); s.start(t);
  };
  const chip = (t, notes, step, p = 0.09, type = 'square') => notes.forEach((f, i) => f && tone(t + i * step, f, i === notes.length - 1 ? 0.42 : step * 1.15, p, type));
  const keys = (t, n, gap = 0.055) => { for (let i = 0; i < n; i++) hiss(t + i * gap * (0.8 + Math.random() * 0.5), 0.03, 2300 + Math.random() * 900, 0.35, 2); };
  const seq = (t, notes, step, fn) => notes.forEach((f, i) => fn(t + i * step, f));

  const SCORE = {
    anime: {
      open: t => { hiss(t, 1.1, 300, 0.09, 0.7, 1600, 0.6); bell(t + 0.32, 392, 0.12, 2.2); bell(t + 0.32, 587, 0.07, 2.2); },
      openHard: t => { hiss(t, 0.35, 200, 0.2, 0.7, 2400, 0.3); drum(t + 0.35, 70, 0.9); drum(t + 0.37, 48, 0.9); bell(t + 0.35, 147, 0.2, 2.6); },
      start: t => { drum(t, 86); drum(t + 0.22, 86, 0.5); drum(t + 0.33, 98, 0.8); },
      good: t => { drum(t + 0.2, 80, 0.8); seq(t + 0.22, [523, 659, 784, 1047, 1319], 0.085, (a, f) => bell(a, f, 0.13)); hiss(t + 0.2, 1.3, 6000, 0.05, 0.5); },
      bad: t => { drum(t, 60, 0.5); bell(t + 0.04, 196, 0.14); bell(t + 0.04, 208, 0.1); },
      late: t => { wood(t, 0.25); wood(t + 0.25, 0.25); wood(t + 0.5, 0.25); bell(t + 0.75, 165, 0.16); },
      rank: t => { drum(t, 80); drum(t + 0.3, 80); drum(t + 0.6, 98); seq(t + 0.62, [392, 523, 659, 784, 1047, 1319, 1568], 0.09, (a, f) => bell(a, f, 0.14, 2)); },
    },
    woodblock: { // the clappers that open a play, quickening
      open: t => [0, 0.42, 0.72, 0.92, 1.05, 1.14, 1.21].forEach((d, i) => wood(t + d, 0.28 + i * 0.03)),
      start: t => { wood(t); wood(t + 0.16); }, good: t => { wood(t + 0.24, 0.7); seq(t + 0.4, [294, 330, 392, 440, 587], 0.1, pluck); }, bad: t => { wood(t + 0.18, 0.4); pluck(t + 0.3, 147, 0.4); pluck(t + 0.34, 139, 0.3); },
      late: t => { wood(t); wood(t + 0.5); wood(t + 1); }, rank: t => { wood(t); wood(t + 0.2); seq(t + 0.4, [294, 392, 440, 587, 659, 880], 0.11, pluck); },
    },
    manga: {
      open: t => { drum(t + 0.48, 82, 0.9); hiss(t + 0.48, 0.5, 2500, 0.2, 0.4); }, start: t => { drum(t, 100); hiss(t, 0.3, 3000, 0.15); },
      good: t => { drum(t + 0.12, 75, 1); drum(t + 0.24, 90, 0.7); hiss(t + 0.24, 1.2, 5200, 0.22, 0.4); }, bad: t => { bell(t, 110, 0.3, 2.4); bell(t, 116, 0.22, 2.4); }, late: t => { hiss(t, 1.5, 700, 0.5, 0.6, 260, 0.5); drum(t + 1.2, 52, 0.4); }, rank: t => { seq(t, [0, 0, 0, 0], 0.14, a => drum(a, 88)); hiss(t + 0.56, 1.4, 5200, 0.25, 0.4); },
    },
    arcade: {
      open: t => chip(t + 0.1, [392, 0, 392, 0, 523, 659], 0.11), start: t => chip(t, [523, 784, 1047], 0.07), good: t => chip(t, [523, 659, 784, 1047, 784, 1047, 1319], 0.085),
      bad: t => { chip(t, [494, 466, 440, 415, 311], 0.14, 0.08); chip(t, [247, 233, 220, 208, 156], 0.14, 0.08, 'triangle'); }, late: t => chip(t, [880, 0, 880, 0, 880, 220], 0.12), rank: t => { chip(t, [392, 523, 659, 784, 1047, 1319, 1568], 0.09); chip(t, [196, 262, 330, 392, 523, 659, 784], 0.09, 0.07, 'triangle'); },
    },
    news: {
      open: t => { hiss(t, 0.9, 500, 0.12, 0.8, 1500, 0.5); drum(t + 0.92, 70, 0.4); }, start: t => keys(t, 9), good: t => { keys(t, 12); bell(t + 0.75, 2093, 0.1, 1); bell(t + 0.95, 2093, 0.08, 1); }, bad: t => { keys(t, 8); drum(t + 0.55, 60, 0.6); }, late: t => { keys(t, 4, 0.2); }, rank: t => { keys(t, 14); seq(t + 0.85, [2093, 2637, 3136], 0.16, (a, f) => bell(a, f, 0.09, 1.1)); },
    },
    race: { // one beep per lamp, then away
      open: t => { for (let i = 0; i < 5; i++) tone(t + 0.22 + i * 0.15, 440, 0.11, 0.12, 'square'); tone(t + 1.16, 880, 0.45, 0.12, 'square'); tone(t + 1.16, 70, 0.9, 0.2, 'sawtooth', 240); },
      start: t => tone(t, 90, 0.8, 0.2, 'sawtooth', 320), good: t => { hiss(t + 0.2, 2.2, 1500, 0.16, 0.5, 900, 0.7); seq(t + 0.4, [523, 659, 784, 1047], 0.13, (a, f) => tone(a, f, 0.4, 0.1, 'sawtooth')); }, bad: t => tone(t, 210, 1.1, 0.18, 'sawtooth', 38), late: t => seq(t, [660, 660, 440], 0.2, (a, f) => tone(a, f, 0.16, 0.12, 'square')),
    },
    plain: {
      open: () => {}, start: t => bell(t, 523, 0.07, 0.6), good: t => { bell(t, 659, 0.12, 1); bell(t + 0.11, 988, 0.12, 1.4); }, bad: t => { bell(t, 330, 0.12, 0.9); bell(t + 0.13, 262, 0.12, 1.1); }, late: t => { bell(t, 330, 0.1, 0.6); bell(t + 0.2, 330, 0.1, 0.8); }, rank: t => seq(t, [523, 659, 784, 1047], 0.12, (a, f) => bell(a, f, 0.12, 1.3)),
    },
  };
  // so that no theme is much louder than another, and none overdrives at full volume
  const LEVEL = { anime: 0.9, woodblock: 1.1, manga: 0.75, arcade: 2, news: 1.45, race: 1.9, plain: 1.6 };
  return (event, theme, volume = 60) => {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    out = ac.createDynamicsCompressor(); const master = ac.createGain(); master.gain.value = (volume / 100) ** 1.5 * (LEVEL[theme] || LEVEL.plain); out.connect(master).connect(ac.destination);
    const set = SCORE[theme] || SCORE.plain;
    (set[event] || { openHard: set.open, late: set.bad, rank: set.good }[event] || (() => {}))(ac.currentTime + 0.03);
  };
})();
