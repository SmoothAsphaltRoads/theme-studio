// AtCoder: two buttons beside the limits, Difficulty and Tags. Nothing is asked for or shown before a click.
// The background fetches the lists (src/background.js); this keeps what each button is doing, so drawing the
// page again changes nothing about a request that is on its way or an answer that is open.
JST.lookup = (() => {
  const { h } = JST;
  const RANKS = [['gray', 'Grey'], ['brown', 'Brown'], ['green', 'Green'], ['cyan', 'Cyan'], ['blue', 'Blue'], ['yellow', 'Yellow'], ['orange', 'Orange'], ['red', 'Red']];
  const NAMES = { difficulty: 'Difficulty', tags: 'Tags' }, FROM = { difficulty: 'AtCoder Problems', tags: 'The tag server' };
  const TRIES = 6; // of 25 seconds each: the tag server needs about a minute to wake up
  let id = null, state = {}, els = {}, row = null;

  // AtCoder Problems bends everything below 400 so that no number is negative
  const shown = d => Math.round(d >= 400 ? d : 400 / Math.exp(1 - d / 400));
  const rank = n => RANKS[Math.min(7, Math.floor(n / 400))];

  // The two list items and the line under them, for the problem `problem`
  function parts(problem) {
    if (id !== problem) { id = problem; state = { difficulty: { step: 'new' }, tags: { step: 'new' } }; }
    row = h('div.told', { role: 'status' });
    for (const k in NAMES) els[k] = h('li.ask', { 'data-k': k });
    paint();
    return { items: Object.values(els), row };
  }

  function press(k) {
    const s = state[k];
    s.open = !s.open;
    if (s.open && (s.step === 'new' || s.step === 'fail')) ask(k);
    paint();
  }
  async function ask(k) {
    const s = state[k], at = id;
    s.step = 'wait'; s.slow = false; paint();
    const slow = setTimeout(() => { s.slow = true; paint(); }, 4000);
    let got;
    for (let i = 0; i < TRIES; i++) {
      try { got = await chrome.runtime.sendMessage({ lookup: k, id: at }); } catch { got = { why: 'gone' }; }
      if (got?.why !== 'slow') break;
      s.slow = true; paint();
    }
    clearTimeout(slow);
    Object.assign(s, got?.ok ? { step: 'done', value: got.value } : { step: 'fail', why: got?.why, status: got?.status });
    paint();
  }

  const failed = (k, s) => ({
    slow: `${FROM[k]} still does not answer. It may be down.`, net: `${FROM[k]} could not be reached.`, odd: `${FROM[k]} sent something else than expected.`,
    status: `${FROM[k]} answered with an error (${s.status}).`, denied: `The browser does not let Judge Studio ask ${k === 'tags' ? 'the tag server' : FROM[k]}. Allow it under Permissions in the extension's settings.`, gone: 'Judge Studio was updated. Reload this page.',
  })[s.why] || `${FROM[k]} could not be reached.`;

  // What the button reads, and the line that explains it
  function face(k, s) {
    if (!s.open) return ['Show'];
    if (s.step === 'wait') return [h('i.dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', {}, s.slow ? (k === 'tags' ? 'The tag server sleeps when nobody uses it and is waking up. This can take a minute.' : 'AtCoder Problems is slow to answer. Still waiting.') : `Asking ${k === 'tags' ? 'the tag server' : FROM[k]}`)];
    if (s.step === 'fail') return ['No answer', [h('span', {}, failed(k, s)), s.why !== 'gone' && h('button.again', { type: 'button', onclick: () => ask(k) }, 'Try again')]];
    if (k === 'tags') return s.value?.length ? [String(s.value.length), [h('ul.labels', {}, s.value.map(t => h('li', {}, t))), h('span', {}, 'Written by a language model, so they can be wrong.')]] : ['None yet', h('span', {}, 'Nobody has tagged this problem yet.')];
    if (!s.value) return ['Unknown', h('span', {}, 'AtCoder Problems has no difficulty for this problem.')];
    const n = shown(s.value[0]), [cls, name] = rank(n);
    return [[h('i.ring', { style: { '--fill': n >= 3200 ? 1 : (n % 400) / 400 } }), String(n)], h('span', {}, `${name} on AtCoder's rating scale.${s.value[1] ? ' An estimate: this problem is older than the ratings.' : ''}`), cls];
  }

  function paint() {
    const lines = [];
    for (const k in NAMES) {
      const s = state[k], li = els[k], had = li.getRootNode().activeElement?.parentElement === li;
      const [big, line, cls] = face(k, s);
      li.replaceChildren(h('b', cls ? { 'data-rate': cls } : {}, big), h('span', {}, NAMES[k]), h('button', { type: 'button', 'aria-expanded': String(!!s.open), 'aria-label': `${s.open ? 'Hide' : 'Show'} the ${NAMES[k].toLowerCase()}`, onclick: () => press(k) }));
      li.toggleAttribute('data-open', !!s.open);
      if (had) li.lastChild.focus();
      if (line) lines.push(h('p', { 'data-k': k }, h('b', {}, NAMES[k]), line));
    }
    row.replaceChildren(...lines); row.hidden = !lines.length;
  }
  return { parts, shown };
})();
