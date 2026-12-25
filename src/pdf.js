// oj.uz keeps most statements as PDF files, and QOJ many. This gets one as text: the file goes to a hidden frame of the
// extension (pdf/frame.js), which answers with headings, paragraphs, tables, samples and pictures.
JST.pdf = (() => {
  const { h } = JST, VERSION = 2; // raise it when the converter gets better, so old results are read again

  // oj.uz: a viewer that gets the file's address in its own address. QOJ: a frame with the file itself.
  function source(viewer) {
    try { const at = new URL(viewer.getAttribute('src'), location), file = at.searchParams.get('file'), url = viewer.id === 'statements-pdf' ? at : file && new URL(file, location); return url && /(^|\.)oj\.uz$|^(www\.)?qoj\.ac$/.test(url.hostname) ? url.href : null; } catch { return null; }
  }

  // One problem on QOJ can have a file per language, and another one inside a contest
  const key = (m, url) => (m.frame?.id === 'statements-pdf' ? ['qoj', m.id, ...[...new URL(url).searchParams].filter(([k]) => !/^(type|id)$/.test(k)).map(([, v]) => v)].join('-') : m.id);

  function convert(pdf, title, place) {
    return new Promise((done, fail) => {
      const home = chrome.runtime.getURL(''), frame = h('iframe', { src: home + 'pdf/frame.html', tabindex: '-1', 'aria-hidden': 'true', title: '', style: { width: '10px', height: '10px', border: '0' } });
      const end = (f, v) => { clearTimeout(timer); frame.remove(); f(v); }, timer = setTimeout(() => end(fail, new Error('The PDF took too long to read')), 45000);
      frame.addEventListener('load', () => {
        const line = new MessageChannel();
        line.port1.onmessage = e => end(done, e.data);
        frame.contentWindow.postMessage({ pdf, title }, home.replace(/\/$/, ''), [line.port2, pdf]);
      }, { once: true });
      place.append(frame);
    });
  }

  // Answers { ok, blocks, pics } or { ok: false, why }. What was read once is kept, so it opens at once next time.
  async function get(id, url, title, place) {
    const was = await JST.shelf.get('pdf', id);
    if (was?.v === VERSION && was.url === url) return was.data;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`The PDF did not load (${res.status})`);
    const data = await convert(await res.arrayBuffer(), `${title} (${id})`, place);
    if (data.why === 'error') throw new Error(data.note);
    JST.shelf.put('pdf', id, { v: VERSION, url, data }).catch(() => {});
    return data;
  }
  const busy = new Map(); // the page and the cph-ng button may ask for the same file at once
  const read = (id, ...rest) => { if (!busy.has(id)) busy.set(id, get(id, ...rest).finally(() => busy.delete(id))); return busy.get(id); };
  return { source, key, read };
})();
