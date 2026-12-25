const { h } = JST, app = document.getElementById('app');
let cfg, tab, problem; // the oj.uz or QOJ problem in the tab the popup was opened on
const save = change => { cfg = { ...cfg, ...change }; JST.save(cfg); draw(); };
const SITES = { cses: 'CSES', ojuz: 'oj.uz', atcoder: 'AtCoder', qoj: 'QOJ', dmoj: 'DMOJ' };

function draw() {
  const at = document.activeElement?.dataset?.key; // keep the keyboard where it was
  app.className = cfg.enabled ? '' : 'off';
  app.replaceChildren(
    h('header', {}, h('img', { src: '../assets/icons/48.png', width: 32, height: 32, alt: '' }), h('h1', {}, 'Judge Studio'),
      h('span.switch', {}, h('input', { type: 'checkbox', 'data-key': 'on', checked: cfg.enabled, 'aria-label': 'Judge Studio on', onchange: e => save({ enabled: e.target.checked }) }), h('i'))),
    problem && h('button.btn.main', { type: 'button', 'data-key': 'send', title: 'Name, limits and samples, to VS Code', onclick: () => { chrome.tabs.sendMessage(tab.id, { send: true }); setTimeout(() => window.close(), 80); } }, `Send ${problem} to cph-ng`) || '',
    h('div.themes', {}, Object.entries(JST.THEMES).map(([id, t]) => h('button.theme', { type: 'button', 'data-key': id, title: t.note, 'aria-pressed': String(cfg.theme === id), onclick: () => save({ theme: id }) }, h('img', { src: `../assets/themes/${id}.webp`, alt: '' }), h('b', {}, t.name)))),
    h('div.seg', { role: 'group', 'aria-label': 'Layout' }, Object.entries(JST.VIEWS).map(([id, v]) => h('button', { type: 'button', 'data-key': id, title: v.note, 'aria-pressed': String(cfg.view === id), onclick: () => save({ view: id }) }, v.name))),
    h('div.sites', {}, Object.entries(SITES).map(([id, name]) => h('label', {}, h('input', { type: 'checkbox', 'data-key': id, checked: cfg.sites[id], onchange: e => save({ sites: { ...cfg.sites, [id]: e.target.checked } }) }), name))),
    h('button.btn' + (problem ? '' : '.main'), { type: 'button', 'data-key': 'studio', onclick: () => { chrome.runtime.openOptionsPage(); window.close(); } }, 'Open the Studio'));
  if (at) app.querySelector(`[data-key="${at}"]`)?.focus();
}
JST.load().then(async s => {
  cfg = s; draw();
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  problem = tab && await chrome.tabs.sendMessage(tab.id, { ask: 'problem' }).catch(() => null); // null on every other page
  if (problem) draw();
});
