// oj.uz and QOJ problems for the editor. Competitive Companion has no parser for them, so this puts together the
// message it would send: name, limits and samples, with the samples taken from the text of the PDF. The
// background posts it to cph-ng on this computer (src/background.js).
JST.task = (() => {
  const WHY = { scan: 'The letters in this PDF are pictures or drawn shapes, so there are no samples to read.', garbled: "The letters in this PDF can't be read, so there are no samples.", long: 'The PDF is a whole booklet, so its samples were not read.' };
  const TIME = { ms: 1, s: 1000, sec: 1000 }, SPACE = { kib: 1 / 1024, kb: 1 / 1024, mib: 1, mb: 1, gib: 1024, gb: 1024 };

  const fact = (m, name) => m.facts?.find(f => f[0] === name)?.[1];
  const amount = (s, units, other) => { const m = /([\d.]+)\s*([a-z]+)/i.exec(String(s || '').replace(/,/g, '')), k = m && units[m[2].toLowerCase()]; return k ? Math.max(1, Math.round(m[1] * k)) : other; };
  // nothing at the end of a line, one line break at the end of the text
  const tidy = s => { const t = s.replace(/\r/g, '').replace(/[^\S\n]+$/gm, '').trimEnd(); return t && t + '\n'; };

  // a dialogue is shown as a table and brings its two sides along in "send"
  const pairsOf = bs => bs.flatMap(b => (b.t === 'io' ? b.pairs : b.t === 'list' ? b.items.flatMap(i => pairsOf(i.b)) : b.send || []));

  async function samples(m) {
    if (!m.frame) {
      const all = (m.body ? JST.readers[JST.readers.of(location.hostname)].samples(m.body) : []), text = s => JST.text.codeOf(s.pre);
      return { pairs: all.flatMap((s, i) => (s.kind === 'in' && all[i + 1]?.kind === 'out' ? [{ in: text(s), out: text(all[i + 1]) }] : [])) };
    }
    const url = JST.pdf.source(m.frame);
    if (!url) throw new Error('The address of the PDF is missing.');
    const data = await JST.pdf.read(JST.pdf.key(m, url), url, m.title, JST.shell.lab());
    return data.ok ? { pairs: pairsOf(data.blocks) } : { pairs: [], why: WHY[data.why] };
  }

  // On oj.uz the ID is the name: many problems there share a title or have a Korean one, and editors name the file after it
  async function of(m) {
    const { pairs, why } = await samples(m), words = m.id.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('');
    return {
      why,
      task: {
        ...(m.send || { name: m.id, group: ['oj.uz', m.contest].filter(Boolean).join(' - '), url: `https://oj.uz/problem/view/${encodeURIComponent(m.id)}` }),
        interactive: (m.tags || []).some(t => /interactive|communication/i.test(t)) || (!!m.send && /this is an interactive (problem|task)|这是一道交互题|本题(是|为)交互题/i.test(m.body?.textContent || '')),
        memoryLimit: amount(fact(m, 'Memory'), SPACE, 1024), timeLimit: amount(fact(m, 'Time'), TIME, 1000),
        tests: pairs.map(p => ({ input: tidy(p.in), output: tidy(p.out) })), testType: 'single',
        input: { type: 'stdin' }, output: { type: 'stdout' },
        languages: { java: { mainClass: 'Main', taskClass: /^[A-Za-z]/.test(words) ? words : 'Task' + words } },
        batch: { id: crypto.randomUUID(), size: 1 },
      },
    };
  }

  // Answers what to tell the reader: { ok, head, text }
  async function send(m, port) {
    let made, got;
    try { made = await of(m); } catch (e) { return { ok: false, head: 'Not sent', text: `${e.message.replace(/\.$/, "")}. Try again.` }; }
    const { task, why } = made, n = task.tests.length;
    try { got = await chrome.runtime.sendMessage({ task, port }); } catch { return { ok: false, head: 'Not sent', text: 'Judge Studio was updated. Reload this page and try again.' }; }
    if (!got?.ok) return { ok: false, head: 'cph-ng did not answer', text: got?.status ? `Another program is listening on port ${port} (it answered ${got.status}).` : `Nothing is listening on port ${port}. Open VS Code and try again.` };
    const limits = `${task.timeLimit / 1000} s, ${task.memoryLimit} MB`;
    return n ? { ok: true, head: 'Sent to cph-ng', text: `${task.name}: ${n} sample${n > 1 ? 's' : ''}, ${limits}` } : { ok: true, head: 'Sent to cph-ng without samples', text: why || `No sample input and output found in the statement. ${limits}.` };
  }
  return { of, send };
})();
