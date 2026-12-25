// Machine translation of public problem text, through the same free Google service the browser's own
// translate box uses. Formulas, code, names in code and pictures are swapped for numbered marks first and put
// back afterwards, so they can never be translated or changed.
JST.translate = (() => {
  const { h } = JST, { $$ } = JST.readers;
  const LANGS = { en: 'English', es: 'Español', 'pt-BR': 'Português', fr: 'Français', de: 'Deutsch', it: 'Italiano', pl: 'Polski', cs: 'Čeština', hr: 'Hrvatski', ro: 'Română', hu: 'Magyar', nl: 'Nederlands', fi: 'Suomi', sv: 'Svenska', tr: 'Türkçe', az: 'Azərbaycan', uz: 'Oʻzbek', kk: 'Қазақша', ru: 'Русский', uk: 'Українська', bg: 'Български', sr: 'Српски', el: 'Ελληνικά', ka: 'ქართული', hy: 'Հայերեն', fa: 'فارسی', ar: 'العربية', iw: 'עברית', hi: 'हिन्दी', bn: 'বাংলা', vi: 'Tiếng Việt', id: 'Bahasa Indonesia', th: 'ไทย', 'zh-CN': '简体中文', 'zh-TW': '繁體中文', ja: '日本語', ko: '한국어' };
  // Headings that almost every statement has, worded as the sites' own English pages do
  const HEADS = { 题目描述: 'Problem Statement', 问题描述: 'Problem Statement', 题目背景: 'Background', 输入格式: 'Input Format', 输出格式: 'Output Format', 输入: 'Input', 输出: 'Output', 样例输入: 'Sample Input', 样例输出: 'Sample Output', 输入样例: 'Sample Input', 输出样例: 'Sample Output', 样例: 'Sample', 样例一: 'Sample 1', 样例二: 'Sample 2', 样例三: 'Sample 3', 样例解释: 'Explanation', 数据范围: 'Constraints', 限制与约定: 'Constraints', 数据范围与提示: 'Constraints and Hints', 提示: 'Hint', 子任务: 'Subtasks', 说明: 'Notes', 問題文: 'Problem Statement', 問題: 'Problem', 制約: 'Constraints', 部分点: 'Partial Score', 入力: 'Input', 出力: 'Output', 入力形式: 'Input Format', 出力形式: 'Output Format', 入力例: 'Sample Input', 出力例: 'Sample Output', 配点: 'Score', 注意: 'Note', 注意点: 'Notes', 注釈: 'Notes', ヒント: 'Hint', 解説: 'Editorial', 解法: 'Solution', 解答例: 'Sample Solution', 実装例: 'Sample Implementation', 実装: 'Implementation', 考察: 'Observations', 計算量: 'Complexity', 別解: 'Another Solution', 証明: 'Proof', 補足: 'Notes', 前提知識: 'Prerequisites', 入出力例: 'Samples', 入出力: 'Input and Output', 課題: 'Task', 小課題: 'Subtasks', 入力データ: 'Input', 出力データ: 'Output', 実装の詳細: 'Implementation Details', 採点基準: 'Scoring', 採点プログラムのサンプル: 'Sample Grader',
    문제: 'Problem', 문제설명: 'Problem Statement', 입력: 'Input', 출력: 'Output', 입력형식: 'Input Format', 출력형식: 'Output Format', 입출력형식: 'Input and Output Format', 표준입력: 'Standard Input', 표준출력: 'Standard Output', 제한: 'Constraints', 제약: 'Constraints', 제한조건: 'Constraints', 제약조건: 'Constraints', 제한사항: 'Constraints', 예제: 'Examples', 예: 'Example', 예시: 'Example', 입출력예: 'Samples', 입출력예제: 'Samples', 입출력예시: 'Samples', 입력예제: 'Sample Input', 예제입력: 'Sample Input', 입력예: 'Sample Input', 입력예시: 'Sample Input', 출력예제: 'Sample Output', 예제출력: 'Sample Output', 출력예: 'Sample Output', 출력예시: 'Sample Output', 부분문제: 'Subtasks', 서브태스크: 'Subtasks', 섭태스크: 'Subtasks', 부분점수: 'Subtasks', 배점: 'Scoring', 채점: 'Scoring', 채점방식: 'Scoring', 구현: 'Implementation', 구현명세: 'Implementation Details', 구현상세: 'Implementation Details', 구현세부사항: 'Implementation Details', 샘플그레이더: 'Sample Grader', 힌트: 'Hint', 참고: 'Note', 참고사항: 'Notes', 주의사항: 'Notes', 유의사항: 'Notes', 설명: 'Explanation', 예제설명: 'Explanation' };

  // What a text is written in, going by its letters. Text that names no language is taken for English.
  function detect(text) {
    const n = r => (text.match(r) || []).length, all = n(/\p{L}/gu) || 1, kana = n(/[\u3040-\u30ff]/g), hangul = n(/[\uac00-\ud7a3]/g), han = n(/[\u4e00-\u9fff]/g), cyr = n(/[\u0400-\u04ff]/g);
    if (all < 12) return null;
    return kana / all > 0.04 ? 'ja' : hangul / all > 0.12 ? 'ko' : han / all > 0.25 ? 'zh-CN' : cyr / all > 0.4 ? (/[іїєґ]/i.test(text) ? 'uk' : 'ru') : 'en';
  }
  const OWN = { ja: /[\u3040-\u30ff\u4e00-\u9fff]/, ko: /[\uac00-\ud7a3]/, 'zh-CN': /[\u4e00-\u9fff]/, ru: /[\u0400-\u04ff]{2}/, uk: /[\u0400-\u04ff]{2}/, en: /[a-z]{2}/i };

  /* ---------- text with marks in place of everything that must not change ---------- */
  const BLOCK = 'p,div,section,article,ul,ol,li,table,thead,tbody,tr,td,th,pre,h1,h2,h3,h4,h5,h6,blockquote,details,summary,figure,header,hr,br,dl,dt,dd,.code,.katex-display,.by,.io', SOLID = '.katex,.mj,var,code,kbd,samp,img,svg,math,.m,.frac,button,sub,sup,mjx-container';
  const TEX = /\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/g, MARK = /⟦\s*(\d+)\s*⟧/g;

  function encode(nodes) {
    const parts = [], token = p => `⟦${parts.push(p) - 1}⟧`;
    const walk = n => {
      if (n.nodeType === 3) return n.data.replace(TEX, t => token({ solid: [document.createTextNode(t)] })).replace(/\s+/g, ' ');
      if (n.nodeType !== 1) return '';
      if (n.matches(SOLID)) return token({ solid: [n] });
      const at = parts.length, a = token({ open: n }), inner = [...n.childNodes].map(walk).join('');
      if (!/\p{L}/u.test(inner.replace(MARK, ''))) { parts.length = at; return token({ solid: [n] }); }
      return a + inner + token({ close: at });
    };
    const text = nodes.map(walk).join('').trim();
    return { text, parts };
  }
  // The other way round. Null when a formula got lost or came back twice.
  function decode(text, parts, to) {
    const tokens = [...text.matchAll(MARK)].map(m => +m[1]), once = i => tokens.filter(t => t === i).length === 1;
    if (parts.some((p, i) => p.solid && !once(i)) || tokens.some(t => !parts[t])) return null;
    const spaced = !/^(ja|zh|th)/.test(to), out = h('span.dst', { lang: to }), stack = [out], keep = new Set(), open = [];
    for (const t of tokens) { const p = parts[t]; if (p.open && once(t)) open.push(t); else if (p.close != null && open[open.length - 1] === p.close && once(t)) { keep.add(open.pop()); keep.add(t); } } // bold and links whose two ends still match
    let at = 0;
    const put = s => { if (s) stack[stack.length - 1].append(s); };
    for (const m of text.matchAll(MARK)) {
      const p = parts[+m[1]], end = m.index + m[0].length; let before = text.slice(at, m.index);
      const solid = !!p.solid, left = before.slice(-1) || (at ? text[at - 1] : ''), rest = text.slice(end);
      if (spaced && solid && /[\p{L}\p{N},;:)]/u.test(left)) before += ' ';
      put(before); at = end;
      if (solid) { for (const n of p.solid) stack[stack.length - 1].append(n.cloneNode(true)); if (spaced && /^[\p{L}\p{N}(]/u.test(rest) && !/^(st|nd|rd|th|s)\b/.test(rest)) put(' '); }
      else if (keep.has(+m[1])) { if (p.open) { const el = p.open.cloneNode(false); stack[stack.length - 1].append(el); stack.push(el); } else stack.pop(); }
    }
    put(text.slice(at));
    return out;
  }

  // Every stretch of running text becomes one unit: { src, dst } spans side by side
  function units(root, from) {
    const out = [], own = OWN[from] || /\p{L}{2}/u;
    (function visit(el) {
      let run = [];
      const flush = () => {
        const nodes = run; run = [];
        while (nodes.length && nodes[0].nodeType === 3 && !nodes[0].data.trim()) nodes.shift();
        while (nodes.length && nodes[nodes.length - 1].nodeType === 3 && !nodes[nodes.length - 1].data.trim()) nodes.pop();
        if (!nodes.length) return;
        const code = encode(nodes); if (!own.test(code.text.replace(MARK, ''))) return;
        const src = h('span.src'); nodes[0].before(src); src.append(...nodes);
        out.push({ src, head: /^(H\d|SUMMARY)$/.test(el.tagName), cell: /^T[HD]$/.test(el.tagName) || !!el.closest('th,td'), ...code });
      };
      for (const c of [...el.childNodes]) {
        if (c.nodeType === 1 && (c.matches(BLOCK) || c.querySelector(BLOCK))) { flush(); if (!c.matches('pre,.code,br,hr,.katex-display,.by')) visit(c); }
        else if (c.nodeType === 1 || c.nodeType === 3) run.push(c);
      }
      flush();
    })(root);
    return out;
  }

  /* ---------- the service ---------- */
  async function ask(text, from, to) {
    let res;
    try { res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=${from}&tl=${to}`, { method: 'POST', body: new URLSearchParams({ q: text }), credentials: 'omit', referrerPolicy: 'no-referrer' }); }
    catch { throw new Error('Google Translate could not be reached.'); }
    if (res.status === 429) throw new Error('Google Translate asks for a pause after too many requests. Try again in a few minutes.');
    if (!res.ok) throw new Error(`Google Translate answered with an error (${res.status}).`);
    return ((await res.json())[0] || []).map(s => s[0] || '').join('');
  }
  const heading = (t, to) => { if (to !== 'en') return null; const m = t.trim().match(/^[【\[(<■●]*(.*?)[】\])>:：]*\s*([\d０-９]*)$/), name = m && HEADS[m[1].replace(/\s+/g, '')]; return name ? `${name} ${m[2]}`.trim() : null; };
  // Japanese and Korean have no capital letters, so short lines come back without any
  const capital = (s, src) => s.replace(/^([a-z])([a-z]{2,})/, (w, a, b) => (src.includes(w) ? w : a.toUpperCase() + b));

  // Fills every unit of root with its translation and answers with how many there are, and the title's. What
  // was translated once comes from the shelf.
  async function fill(root, from, to, id, title) {
    const named = title && OWN[from]?.test(title) ? { text: title, parts: [], head: true } : null, all = [...(named ? [named] : []), ...(root.units ||= units(root, from))], key = `${id}|${to}`, known = (await JST.shelf.get('tr', key)) || {}, todo = [];
    const show = (u, text) => { if ((u.head || u.cell) && /^(ja|ko|zh)/.test(from)) text = capital(text, u.text); if (u === named) { u.out = text; return !!text.trim(); } const el = decode(text, u.parts, to); if (!el) return false; u.src.after(el); u.src.classList.add('ok'); return true; };
    for (const u of all) { if (u.src?.classList.contains('ok')) continue; const ready = known[u.text] ?? (u.head ? heading(u.text, to) : null); if (!(ready && show(u, ready))) todo.push(u); }
    const done = () => ({ n: all.length, title: named?.out }); if (!todo.length) return done();
    const batches = []; let size = 1e9;
    for (const u of todo) { if (size + u.text.length > 1700 || batches[batches.length - 1].length >= 40) { batches.push([]); size = 0; } batches[batches.length - 1].push(u); size += u.text.length + 1; }
    const fresh = {}, one = async u => {
      const t = (await ask(u.text, from, to)).replace(/\n/g, ' ');
      if (show(u, t)) { fresh[u.text] = t; return; }
      // a mark went missing: translate around the marks instead, so no formula is ever dropped
      const pieces = u.text.split(/(⟦\d+⟧)/); let s = '';
      for (const p of pieces) s += /^⟦|^\s*$/.test(p) || !/\p{L}/u.test(p) ? p : ` ${(await ask(p, from, to)).trim()} `;
      if (show(u, s)) fresh[u.text] = s;
    };
    const lanes = [0, 1].map(async () => {
      for (let b; (b = batches.shift());) {
        const got = (await ask(b.map(u => u.text).join('\n'), from, to)).split('\n');
        for (const [i, u] of b.entries()) { if (got.length === b.length && show(u, got[i].trim())) fresh[u.text] = got[i].trim(); else await one(u); }
      }
    });
    try { await Promise.all(lanes); } finally { if (Object.keys(fresh).length) JST.shelf.put('tr', key, { ...known, ...fresh }); }
    return done();
  }
  return { LANGS, detect, fill, name: c => LANGS[c] || c, english: c => new Intl.DisplayNames('en', { type: 'language' }).of(c.split('-')[0]) };
})();
