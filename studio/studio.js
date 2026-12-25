const { h } = JST, $ = s => document.querySelector(s), frame = $('iframe'), store = chrome.storage.local;
const SLOTS = { home: ['Home', 'Lists and other pages'], easy: ['Easy', 'Easy problems'], medium: ['Medium', 'Medium problems'], hard: ['Hard', 'Hard problems'] };
const SITES = { cses: 'CSES', ojuz: 'oj.uz', atcoder: 'AtCoder', qoj: 'QOJ', dmoj: 'DMOJ' };
const PLAYS = [['open', 'Opening'], ['start', 'Submit'], ['judging', 'Judging'], ['FIRST', 'First try'], ['AC', 'Accepted'], ['BACK', 'Comeback'], ['PART', 'Partial'], ['WA', 'Wrong answer'], ['TLE', 'Too slow'], ['MLE', 'Memory'], ['RE', 'Crash'], ['CE', 'Compile error'], ['RANK', 'New rank']];
let cfg, mine = {}, tab = 'Theme', page = 'problem', diff = 'medium', kind = 'scenes', slot = 'medium', sure = 0;

/* ---------- saving and showing ---------- */
const change = o => { cfg = { ...cfg, ...o }; JST.save(cfg); draw(); show(); };
const quietly = o => { cfg = { ...cfg, ...o }; JST.save(cfg); show(); }; // for sliders: redrawing would drop the handle
const loaded = new Promise(r => { if (frame.contentDocument?.readyState === 'complete' && frame.contentWindow.preview) r(); else frame.addEventListener('load', r, { once: true }); });
const show = () => loaded.then(() => frame.contentWindow.preview.show(cfg, mine, page, diff));
const play = what => { if (page !== 'problem') { page = 'problem'; draw(); show(); } loaded.then(() => frame.contentWindow.preview.play(what)); };
function fit() { // as large as the room between the two rows of buttons allows
  const main = $('#show'), room = main.clientHeight - $('#bar').offsetHeight - $('#plays').offsetHeight - 76, k = Math.min($('#frame').clientWidth / 1360, room / 850);
  $('#frame').style.height = 850 * k + 'px'; frame.style.transform = `scale(${k}) translateX(-50%)`;
}

/* ---------- parts ---------- */
const toggle = (key, name, note) => h('label.row', {}, h('span', {}, h('b', {}, name), note && h('small', {}, note)), h('span.switch', {}, h('input', { type: 'checkbox', 'data-key': key, checked: cfg[key], onchange: e => change({ [key]: e.target.checked }) }), h('i')));
const slider = (key, name, note, min, max, unit, off) => { const out = h('output', {}, cfg[key] + unit); return h('label.row' + (off ? '.dim' : ''), {}, h('span', {}, h('b', {}, name), note && h('small', {}, note)), h('input', { type: 'range', 'data-key': key, min, max, value: cfg[key], disabled: off, oninput: e => { out.textContent = e.target.value + unit; quietly({ [key]: +e.target.value }); } }), out); };
const seg = (label, all, now, pick) => h('div.seg', { role: 'group', 'aria-label': label }, Object.entries(all).map(([id, t]) => h('button', { type: 'button', 'data-key': label + id, 'aria-pressed': String(now === id), onclick: () => pick(id) }, t)));
const bank = () => (kind === 'prints' ? JST.PRINTS : JST.SCENES);
const thumb = id => (/^mine:/.test(id) ? mine[id.slice(5)]?.thumb : bank()[id] && `../assets/${kind}/thumb/${id}.webp`);

const TABS = {
  Theme: () => [
    h('section', {}, h('div.themes', {}, Object.entries(JST.THEMES).map(([id, t]) => h('button.theme', { type: 'button', 'data-key': id, 'aria-pressed': String(cfg.theme === id), onclick: () => { if (t.art === 'scenes' || t.art === 'prints') kind = t.art; change({ theme: id }); } }, h('img', { src: `../assets/themes/${id}.webp`, alt: '' }), h('b', {}, t.name), h('small', {}, t.note))))),
    h('section', {}, h('h2', {}, 'Layout'), h('div.views', {}, Object.entries(JST.VIEWS).map(([id, v]) => h('button.view', { type: 'button', 'data-key': id, 'aria-pressed': String(cfg.view === id), onclick: () => change({ view: id }) }, h('span.plan.' + id, {}, h('i'), h('i'), id !== 'focus' && h('i')), h('b', {}, v.name), h('small', {}, v.note))))),
  ],
  Pictures: () => {
    const used = Object.entries(JST.THEMES).filter(([, t]) => t.art === kind).map(([, t]) => t.name).join(' and '), here = JST.THEMES[cfg.theme].art === kind;
    const put = id => { page = slot === 'home' ? 'list' : 'problem'; if (slot !== 'home') diff = slot; change({ [kind]: { ...cfg[kind], [slot]: id } }); };
    const card = (id, name, note) => h('button.pic', { type: 'button', 'data-key': id, 'aria-pressed': String(cfg[kind][slot] === id), onclick: () => put(id) }, h('img', { src: thumb(id), alt: '', loading: 'lazy' }), h('b', {}, name), note && h('small', {}, note));
    const drop = h('label.add', { ondragover: e => { e.preventDefault(); drop.classList.add('over'); }, ondragleave: () => drop.classList.remove('over'), ondrop: e => { e.preventDefault(); add(e.dataTransfer.files); } }, 'Add your own', h('span', {}, 'or drop it here'), h('input', { type: 'file', accept: 'image/*', multiple: true, 'data-key': 'add', onchange: e => add(e.target.files) }));
    return [
      h('section', {}, seg('Gallery', { scenes: 'Painted scenes', prints: 'Woodblock prints' }, kind, k => { kind = k; draw(); }), h('p', {}, `Used by ${used}.${here ? '' : ` You are on ${JST.THEMES[cfg.theme].name}, so the preview won't change.`}`)),
      h('section', {}, h('h2', {}, 'Where it shows'), h('div.slots', {}, Object.entries(SLOTS).map(([id, [name, title]]) => h('button.pic', { type: 'button', title, 'data-key': 'slot' + id, 'aria-pressed': String(slot === id), onclick: () => { slot = id; page = id === 'home' ? 'list' : 'problem'; if (id !== 'home') diff = id; draw(); show(); } }, h('img', { src: thumb(cfg[kind][id]) || `../assets/${kind}/thumb/${Object.keys(bank())[0]}.webp`, alt: '' }), h('b', {}, name))))),
      h('section', {}, h('h2', {}, `Picture for ${SLOTS[slot][1].toLowerCase()}`), h('div.gallery', {},
        Object.entries(bank()).map(([id, p]) => card(id, p.name, p.note)),
        Object.entries(mine).map(([id, p]) => h('div.holder', {}, card('mine:' + id, p.name, 'Yours'), h('button.drop', { type: 'button', title: 'Remove this picture', 'aria-label': `Remove ${p.name}`, onclick: () => remove(id) }, '×'))),
        drop)),
    ];
  },
  Reading: () => [
    h('section', {}, slider('size', 'Text size', 'For statements', 14, 22, ' px'), slider('solid', 'Glass', cfg.theme === 'anime' ? 'Clear to solid. Text stays readable either way; solid is the lightest to draw' : 'Only the Anime theme has glass', 0, 100, '%', cfg.theme !== 'anime')),
    h('section', {}, h('h2', {}, 'Translation'), seg('Translation', { auto: 'Automatic', ask: 'When I ask', never: 'Off' }, cfg.translate, id => change({ translate: id })),
      h('label.row' + (cfg.translate === 'never' ? '.dim' : ''), {}, h('span', {}, h('b', {}, 'Translate into')), h('select', { 'data-key': 'lang', disabled: cfg.translate === 'never', onchange: e => change({ lang: e.target.value }) }, Object.entries(JST.translate.LANGS).map(([id, t]) => h('option', { value: id, selected: cfg.lang === id }, t)))),
      h('p', {}, 'Automatic translates pages that are not in English and have no version in your language. Only the problem text is sent, to Google Translate, without cookies or the address of the page.')),
    h('section', {}, h('h2', {}, 'Statements'), toggle('pdfText', 'Show PDF statements as text', 'oj.uz and QOJ. Read on your computer; the PDF stays one click away'), toggle('darkPdf', 'Darken PDFs', 'In dark themes, when you do open one'), toggle('code', 'Code viewer', 'Colours, folding and full screen in editorials and submissions'), toggle('siteFont', "Keep the site's own font in statements")),
    h('section', {}, toggle('motes', 'Petals, rain and fireflies', 'They stop when you stop, and in live contests'), toggle('still', 'Keep everything still', 'No motion at all, verdicts become a small note'), toggle('countdown', 'Countdown to the next contest', "On AtCoder's front page")),
  ],
  Moments: () => [
    h('section', {}, h('h2', {}, 'Opening title'), seg('Opening title', { first: 'First visit', every: 'Every visit', never: 'Never' }, cfg.intro, id => change({ intro: id })), h('p', {}, 'Any key, click or scroll skips it. It never plays during a contest.')),
    h('section', {}, h('h2', {}, 'Verdicts'), toggle('moments', 'Scenes for submissions', 'While the judge works, and when it decides'), toggle('momentsInContest', 'Also during live contests'), toggle('rankUp', 'Celebrate a new AtCoder rank'), toggle('japanese', 'Japanese words', 'In Anime, Woodblock and Manga')),
    h('section', {}, h('h2', {}, 'Sound'), toggle('sound', 'Play sounds'), slider('volume', 'Volume', '', 0, 100, '%', !cfg.sound)),
  ],
  Sites: () => [
    h('section', {}, Object.entries(SITES).map(([id, name]) => h('label.row', {}, h('span', {}, h('b', {}, name)), h('span.switch', {}, h('input', { type: 'checkbox', 'data-key': id, checked: cfg.sites[id], onchange: e => change({ sites: { ...cfg.sites, [id]: e.target.checked } }) }), h('i'))))),
    h('section', {}, h('h2', {}, 'Editor'), h('p', {}, 'Problems on oj.uz and QOJ have a button that sends the name, limits and samples to cph-ng in VS Code. Alt+Shift+U does the same. Competitive Companion covers CSES, AtCoder and DMOJ.'),
      h('label.row', {}, h('span', {}, h('b', {}, 'Port'), h('small', {}, 'The one in the settings of cph-ng, usually 27121')), h('input', { type: 'number', 'data-key': 'port', min: 1, max: 65535, value: cfg.port, onchange: e => { const n = +e.target.value; if (Number.isInteger(n) && n > 0 && n < 65536) quietly({ port: n }); else e.target.value = cfg.port; } }))),
    h('section', {}, h('h2', {}, 'Your own CSS'), h('p', {}, 'Applies to the layout. Colours are variables such as --j-accent and --j-text.'), h('textarea', { spellcheck: 'false', 'data-key': 'css', 'aria-label': 'Your own CSS', placeholder: '.title { font-style: italic }', oninput: e => quietly({ css: e.target.value }) }, cfg.css)),
    h('section', {}, h('h2', {}, 'Settings file'), h('div.acts', {},
      h('button.btn', { type: 'button', onclick: () => { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' })), download: 'judge-studio.json' }); a.click(); } }, 'Save a copy'),
      h('label.btn', {}, 'Load a copy', h('input', { type: 'file', accept: '.json', hidden: true, onchange: async e => { try { cfg = JST.merge(JSON.parse(await e.target.files[0].text())); change({}); } catch { say('That file is not a Judge Studio settings file.'); } } })),
      h('button.btn', { type: 'button', 'data-key': 'reset', onclick: () => { if (Date.now() - sure < 4000) { sure = 0; cfg = JST.merge(); change({}); say('Back to the original settings. Your own pictures are still here.'); } else { sure = Date.now(); say('Press Reset again to go back to the original settings.'); } } }, 'Reset'))),
  ],
};

/* ---------- own pictures: details in "mine", the pictures themselves each under their own key ---------- */
async function add(files) {
  for (const f of files) {
    if (!/^image\//.test(f.type)) { say(`${f.name} is not a picture.`); continue; }
    try {
      say(`Preparing ${f.name}…`);
      const { id, meta, data } = await JST.own(f);
      await store.set({ ['pic:' + id]: data });
      mine[id] = meta; await saveMine(); mine[id] = { ...meta, ...data };
      page = slot === 'home' ? 'list' : 'problem'; if (slot !== 'home') diff = slot;
      change({ [kind]: { ...cfg[kind], [slot]: 'mine:' + id } }); say(`${meta.name} added.`);
    } catch { say(`${f.name} could not be read as a picture.`); }
  }
}
const saveMine = () => store.set({ mine: Object.fromEntries(Object.entries(mine).map(([id, { art, soft, ...meta }]) => [id, meta])) });
async function remove(id) {
  delete mine[id]; await saveMine(); await store.remove('pic:' + id);
  const clean = k => Object.fromEntries(Object.entries(cfg[k]).map(([s, v]) => [s, v === 'mine:' + id ? JST.DEFAULTS[k][s] : v]));
  change({ scenes: clean('scenes'), prints: clean('prints') });
}

/* ---------- the page ---------- */
let note = '', timer;
function say(text) { note = text; clearTimeout(timer); timer = setTimeout(() => { note = ''; drawBar(); }, 6000); drawBar(); }
function drawBar() {
  $('#bar').replaceChildren(
    seg('Page', { problem: 'Problem', list: 'Problem list' }, page, id => { page = id; drawBar(); show(); }),
    page === 'problem' ? seg('Difficulty', { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, diff, id => { diff = id; drawBar(); show(); }) : '',
    h('p', { role: 'status' }, note));
}
function draw() {
  const at = document.activeElement?.dataset?.key, scroll = $('.panel')?.scrollTop;
  $('#side').replaceChildren(
    h('header', {}, h('img', { src: '../assets/icons/128.png', width: 40, height: 40, alt: '' }), h('h1', {}, 'Judge Studio'), h('span.switch', {}, h('input', { type: 'checkbox', 'data-key': 'enabled', checked: cfg.enabled, 'aria-label': 'Judge Studio on', onchange: e => change({ enabled: e.target.checked }) }), h('i'))),
    h('nav.tabs', { role: 'tablist' }, Object.keys(TABS).map(t => h('button', { type: 'button', role: 'tab', 'data-key': 'tab' + t, 'aria-selected': String(tab === t), onclick: () => { tab = t; draw(); $('.panel').scrollTop = 0; } }, t))),
    h('div.panel', { role: 'tabpanel' }, TABS[tab]()));
  if (scroll) $('.panel').scrollTop = scroll;
  if (at) $(`#side [data-key="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
  drawBar();
  $('#plays').replaceChildren(h('h2', {}, 'Play'), ...PLAYS.map(([id, t]) => h('button.btn', { type: 'button', onclick: () => play(id) }, t)));
}

(async () => {
  cfg = await JST.load(); mine = (await store.get('mine')).mine || {};
  if (Object.keys(mine).length) { const pics = await store.get(Object.keys(mine).map(id => 'pic:' + id)); for (const id in mine) Object.assign(mine[id], pics['pic:' + id]); }
  const art = JST.THEMES[cfg.theme].art; if (art === 'prints') kind = art;
  draw(); show(); fit(); addEventListener('resize', fit); new ResizeObserver(fit).observe($('#show'));
  // changes made in the popup or on a site show up here too
  chrome.storage.onChanged.addListener(c => { if (c.settings && JSON.stringify(JST.merge(c.settings.newValue)) !== JSON.stringify(cfg)) { cfg = JST.merge(c.settings.newValue); draw(); show(); } });
})();
