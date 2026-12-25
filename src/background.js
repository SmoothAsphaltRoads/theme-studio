// Content scripts can't open extension pages or talk to this computer, and a page that has just loaded may not
// be allowed to make sound. All of that happens here.
chrome.runtime.onMessage.addListener((m, from, answer) => {
  if (m?.open === 'studio') chrome.runtime.openOptionsPage();
  if (m?.sound) play(m);
  if (m?.lookup) { lookup(m.lookup, String(m.id)).then(answer); return true; }
  if (m?.task) { post(m.task, m.port).then(answer); return true; }
});
async function play(m) {
  if (self.JST?.play) return JST.play(m.sound, m.theme, m.volume); // Firefox: the background is a page and can play
  if (!(await chrome.offscreen.hasDocument())) await chrome.offscreen.createDocument({ url: 'src/sound.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Short sounds for openings and verdicts' });
  chrome.runtime.sendMessage({ play: m });
}

// A problem for the editor, sent the way Competitive Companion does. Status 0: nobody is listening.
async function post(task, port) {
  if (!(Number.isInteger(port) && port > 0 && port < 65536)) return { ok: false, status: 0 };
  try {
    const res = await fetch(`http://localhost:${port}/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(task), signal: AbortSignal.timeout(5000) });
    return { ok: res.ok, status: res.status };
  } catch { return { ok: false, status: 0 }; }
}

/* ---------- AtCoder: difficulty and tags ---------- */
// Two public lists, each fetched when it is first asked for and then kept for a week. Tabs that ask at the same
// time share one request. Neither service is told anything: no cookies, no referrer, no problem name, and no Origin
// either, which would hold this copy's own ID (and which the tag server refuses from AtCoder's pages).
const DAY = 864e5, LISTS = {
  difficulty: {
    url: 'https://kenkoooo.com/atcoder/resources/problem-models.json',
    // { id: [difficulty, 1 for an estimate] }
    read: d => Object.fromEntries(Object.entries(d).filter(([, m]) => Number.isFinite(m?.difficulty)).map(([id, m]) => [id, [m.difficulty, m.is_experimental ? 1 : 0]])),
  },
  tags: {
    url: 'https://atcoder-tagged-backend.onrender.com/problems/all',
    read: d => Object.fromEntries(d.message.items.map(p => [p.id, String(p.tags || '').split(',').map(t => t.trim()).filter(Boolean)]).filter(([id, t]) => typeof id === 'string' && t.length)),
  },
};
const noOrigin = () => chrome.declarativeNetRequest.updateSessionRules({
  removeRuleIds: [1],
  addRules: [{ id: 1, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'origin', operation: 'remove' }] }, condition: { requestDomains: Object.values(LISTS).map(l => new URL(l.url).hostname), tabIds: [-1] } }], // -1: not from a tab, so only from here
});
const pulls = {};
const pull = kind => (pulls[kind] ||= (async () => {
  await noOrigin();
  const stop = AbortSignal.timeout(25000); // Chrome ends a background script whose request takes 30 seconds
  let res, items;
  try { res = await fetch(LISTS[kind].url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop }); }
  catch { throw { why: stop.aborted ? 'slow' : (await chrome.permissions.contains({ origins: [new URL(LISTS[kind].url).origin + '/*'] })) ? 'net' : 'denied' }; }
  if (!res.ok) throw { why: 'status', status: res.status };
  try { items = LISTS[kind].read(await res.json()); } catch { throw { why: stop.aborted ? 'slow' : 'odd' }; }
  if (!Object.keys(items).length) throw { why: 'odd' };
  await chrome.storage.local.set({ ['list:' + kind]: { at: Date.now(), items } }).catch(() => {});
  return items;
})().finally(() => { delete pulls[kind]; }));

async function lookup(kind, id) {
  if (!Object.hasOwn(LISTS, kind)) return { ok: false, why: 'odd' };
  const saved = (await chrome.storage.local.get('list:' + kind))['list:' + kind], age = saved ? Date.now() - saved.at : Infinity;
  const known = !!saved && Object.hasOwn(saved.items, id);
  // a problem the list did not have may have been added since, so for those a day is enough
  if (age < (known ? 7 : 1) * DAY) return { ok: true, value: known ? saved.items[id] : null };
  try { const items = await pull(kind); return { ok: true, value: Object.hasOwn(items, id) ? items[id] : null }; }
  catch (e) { return known ? { ok: true, value: saved.items[id] } : { ok: false, why: e?.why || 'net', status: e?.status }; }
}

chrome.commands?.onCommand.addListener(async (name, tab) => {
  tab ??= (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (name === 'send-problem' && tab) chrome.tabs.sendMessage(tab.id, { send: true }).catch(() => {}); // not a page of ours
});
