// Content scripts can't open extension pages or talk to this computer, and a page that has just loaded may not
// be allowed to make sound. All of that happens here.
chrome.runtime.onMessage.addListener((m, from, answer) => {
  if (m?.open === 'studio') chrome.runtime.openOptionsPage();
  if (m?.sound) play(m);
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
chrome.commands?.onCommand.addListener(async (name, tab) => {
  tab ??= (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (name === 'send-problem' && tab) chrome.tabs.sendMessage(tab.id, { send: true }).catch(() => {}); // not a page of ours
});
