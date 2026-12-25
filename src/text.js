// Statements drawn by the extension itself: a PDF turned into text, or a copy of the site's own statement
// that can be translated. Both end up as plain elements under one .prose root, styled here, inside a
// shadow root, so the site's HTML stays exactly as it was sent.
JST.text = (() => {
  const { h } = JST, { $, $$, txt } = JST.readers;
  const MATHS = 'KaTeX_Main,"Latin Modern Math","Cambria Math","STIX Two Math",serif';

  const css = `
:host{display:block}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
.behind{height:0;overflow:hidden;visibility:hidden}
.prose{display:flow-root;font:400 var(--j-size)/1.75 var(--j-read);color:var(--j-text);overflow-wrap:break-word}
.prose[data-sitefont]{font-family:inherit}
.prose>:first-child{margin-top:0!important}
.prose :is(h1,h2,h3,h4,h5,h6){font:700 1.16em/1.35 var(--j-head);margin:1.35em 0 .45em;color:var(--j-text)}
.prose h2{font-size:1.28em}
.prose :is(p,table,blockquote,dl){margin:0 0 1em}
.prose :is(ul,ol){margin:0 0 1em;padding-left:1.5em}
.prose li{margin:0 0 .25em}.prose li::marker{color:var(--j-link)}
.prose li>:is(p,ul,ol){margin-bottom:.35em}.prose li>:last-child{margin-bottom:0}
.prose a{color:var(--j-link);text-underline-offset:3px}.prose a:hover{color:var(--j-text)}
.prose hr{border:0;border-top:1px solid var(--j-line);margin:1.4em 0}
.prose blockquote{padding:.2em 0 .2em 1.1em;border-left:3px solid var(--j-line)}.prose blockquote>:last-child{margin-bottom:0}
.prose :is(code,samp,kbd){font:.9em var(--j-mono);background:var(--j-raised);border-radius:4px;padding:1px 5px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.prose pre{margin:0 0 1em;padding:14px 18px;font:.9em/1.6 var(--j-mono);background:var(--j-code);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.6);overflow-x:auto;tab-size:4}
.prose pre code{background:none;padding:0;font-size:1em}
.prose .t{overflow-x:auto;margin:0 0 1em}.prose .t>table{margin:0}
.prose table{border-collapse:collapse}
.prose :is(td,th){padding:7px 16px 7px 0;text-align:left;vertical-align:top;font-weight:inherit;border-bottom:1px solid color-mix(in srgb,var(--j-line) 70%,transparent)}
.prose :is(td,th):not(:last-child){padding-right:26px}.prose :is(td,th)>:last-child{margin-bottom:0}
.prose tr.head>*{color:var(--j-muted);font:650 14px/1.6 var(--j-font);border-bottom-color:var(--j-line)}.prose tr.head>* :is(p,b){font:inherit;color:inherit}
.prose table.plain :is(td,th){border:0;padding-block:3px}
.prose details{margin:0 0 1em;padding:10px 16px;border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.6)}.prose summary{cursor:pointer;font-weight:650}.prose details[open]>summary{margin-bottom:.6em}
.prose img{max-width:100%;height:auto}
.prose .katex{font-size:1.08em}.prose .katex-display{margin:.7em 0 1em;overflow-x:auto;overflow-y:hidden;padding:2px 0}
.prose .katex-mathml{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.c{text-align:center}.mj{white-space:nowrap}.mj svg{max-width:none;fill:currentColor}
${Array.from({ length: 24 }, (_, i) => `[data-jst-hue="${i * 15}"]{color:oklch(var(--tone) ${i * 15})!important}`).join('')}
.m{font-family:${MATHS};font-size:1.12em;line-height:1}.m i{font-family:KaTeX_Math,${MATHS};font-style:italic}.m .k{font-family:KaTeX_Caligraphic,${MATHS};font-style:normal}
.m.short{white-space:nowrap}
.prose :is(sup,sub){font-size:.72em;line-height:0}.prose code :is(sup,sub){font-size:.8em}
.frac{display:inline-flex;flex-direction:column;vertical-align:middle;margin:0 .14em;font-size:.8em;line-height:1.25;text-align:center;white-space:nowrap}.frac>:first-child{border-bottom:1px solid;padding:0 .2em}
.root{border-top:1px solid;padding-top:.05em}
.ink{display:inline-block;max-width:none!important}
figure{width:var(--w);max-width:100%;margin:.4em auto 1.2em}figure img{display:block;width:100%}
figure.l{float:left;max-width:46%;margin:.4em 1.6em .8em 0}figure.r{float:right;max-width:46%;margin:.4em 0 .8em 1.6em}
.figs{display:flex;flex-wrap:wrap;justify-content:space-evenly;align-items:flex-end;gap:12px 28px;margin:.4em 0 1.2em}.figs figure{margin:0}
.art{filter:var(--j-flip,none)}.photo{padding:6px;background:#fff;border-radius:6px}
.io{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 18px;margin:1.2em 0 1.4em}
.io header{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:30px;margin-bottom:.45em;font:650 14px/1.4 var(--j-font);color:var(--j-muted)}
.prose .io header :is(h1,h2,h3,h4,p){margin:0;font:inherit;color:inherit}
.io>div{display:flex;flex-direction:column;min-width:0}.io pre{flex:1;margin:0}
.io .note{grid-column:1/-1;display:block;margin-top:.9em}.io .note>:last-child{margin-bottom:0}
.chip{flex:none;font:600 12px/1 var(--j-font);color:var(--j-muted);background:none;border:1px solid var(--j-line);border-radius:var(--j-pill);padding:5px 11px;cursor:pointer}.chip:hover{color:var(--j-text);background:var(--j-hover)}
:is(.chip,a,summary):focus-visible{outline:2px solid var(--j-link);outline-offset:2px}
.by{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 1.2em;font:500 13px/1.5 var(--j-font);color:var(--j-muted)}
.prose[data-show=new] .src.ok,.prose[data-show=own] .dst{display:none}
.prose[data-show=both] .dst{display:block;margin-top:.15em}.prose[data-show=both] :is(h1,h2,h3,h4,h5,h6,header) .dst{display:inline;margin-left:.6em}
.prose[data-show=both] .src.ok{color:var(--j-muted)}
.load{padding:4px 0 30px}.load p{margin:0 0 1.2em;font:600 15px/1.5 var(--j-font);color:var(--j-muted)}
.load i{display:block;height:.72em;margin:0 0 1em;border-radius:4px;background:linear-gradient(90deg,var(--j-raised) 30%,var(--j-hover) 50%,var(--j-raised) 70%) 0 0/300% 100%;animation:jst-load 1.6s linear infinite}
@keyframes jst-load{from{background-position:100% 0}to{background-position:0 0}}
.prose[data-still] .load i,.load[data-still] i{animation:none}@media(prefers-reduced-motion:reduce){.load i{animation:none}}
.prose[data-theme=news]:not([data-show=both])>.cap{display:flow-root}
.prose[data-theme=news]:not([data-show=both])>.cap::first-letter{float:left;font:900 3.55em/.8 var(--j-head);padding:.07em .09em 0 0}
.prose[data-theme=manga] pre,.prose[data-theme=manga] .t{border-width:2px}
@media(max-width:759px){.io{grid-template-columns:minmax(0,1fr);gap:14px}figure:is(.l,.r){float:none;max-width:100%;margin:0 0 1em}}
@media print{.by,.chip{display:none}}
`;

  const wait = (text, still) => h('div.load', { 'data-still': !!still, role: 'status' }, h('p', {}, text), [94, 88, 97, 62].map(w => h('i', { style: { width: w + '%' } })));
  const copier = (get, act) => { const b = h('button.chip', { type: 'button', onclick: async () => { await act.copy(get()); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1200); } }, 'Copy'); return b; };

  /* ---------- samples ---------- */
  const sample = (kids, act) => h('div.io', {}, kids.map(k => (k.note ? h('div.note', {}, k.note) : h('div', {}, h('header', {}, k.label, copier(() => k.text.replace(/\s+$/, '') + '\n', act)), h('pre', {}, k.text)))));

  /* ---------- a converted PDF ---------- */
  function inline(x, pics) {
    const out = []; let run = null, deep = 0;
    // inside brackets a formula keeps together: (c, 1) never ends one line and starts the next
    const tight = t => [...t].map(c => { if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) deep = Math.max(0, deep - 1); return deep && c === ' ' ? '\u00a0' : deep && c === '\u2009' ? '\u202f' : c; }).join('');
    const wrap = (el, tag) => { const w = h(tag); w.append(el); return w; };
    for (const [t, s, a, b] of x) {
      if (t === '\n') { out.push(h('br')); run = null; continue; }
      let el; const kind = /[mk]/.test(s) || b ? 'span.m' : /c/.test(s) ? 'code' : '';
      if (s === 'p') { const p = pics[a?.pic]; if (!p) continue; el = h('img.ink' + (p.art ? '.art' : ''), { src: p.src, alt: '', style: { height: a.h.toFixed(2) + 'em', 'vertical-align': (-a.down).toFixed(2) + 'em' } }); }
      else if (b) el = h('span.frac', {}, h('span', {}, inline(a, pics)), h('span', {}, inline(b, pics)));
      else {
        if (kind !== 'span.m' || run?.kind !== kind) deep = 0;
        el = document.createTextNode(kind === 'span.m' ? tight(t) : t);
        if (/k/.test(s)) el = wrap(el, 'span.k'); else if (/i/.test(s)) el = wrap(el, 'i');
        if (/r/.test(s)) el = wrap(el, 'span.root');
        if (/_/.test(s)) el = wrap(el, 'sub'); if (/\^/.test(s)) el = wrap(el, 'sup');
        if (/b/.test(s)) el = wrap(el, 'b');
      }
      // a formula or a piece of code stays one element, also where part of it is bold or lowered
      if (!kind) { run = null; out.push(el); continue; }
      if (run?.kind !== kind) { run = h(kind); run.kind = kind; out.push(run); }
      run.append(el);
    }
    // spaces at either end of a formula belong to the sentence around it
    const edge = (m, last) => { let n = m; while (n?.nodeType === 1) n = last ? n.lastChild : n.firstChild; const r = last ? /[ \u00a0]+$/ : /^[ \u00a0]+/; if (!n || !r.test(n.data)) return null; n.data = n.data.replace(r, ''); return document.createTextNode(' '); };
    return out.flatMap(m => {
      if (m.className !== 'm') return [m];
      const all = [edge(m), m, edge(m, true)].filter(e => e && (e !== m || m.textContent || m.querySelector('img')));
      if (m.textContent.length < 22) m.classList.add('short');
      return all;
    });
  }
  function blocks(list, pics, act) {
    let n = 0; const total = list.filter(b => b.t === 'io').reduce((k, b) => k + b.pairs.length, 0);
    const draw = bs => bs.map(b => {
      if (b.t === 'h') return h('h' + b.l, {}, inline(b.x, pics));
      if (b.t === 'p') return h('p' + (b.c ? '.c' : ''), {}, inline(b.x, pics));
      if (b.t === 'pre') return h('pre', {}, b.s);
      if (b.t === 'list') { const num = b.o && b.items.every(i => /^\d+$/.test(i.n)); return h(b.o ? 'ol' : 'ul', { type: b.o && /^[a-z]$/.test(b.items[0].n) ? 'a' : b.o && /^[A-Z]$/.test(b.items[0].n) ? 'A' : null }, b.items.map(i => h('li', { value: num ? i.n : null }, draw(i.b)))); }
      if (b.t === 'table') return h('div.t', {}, h('table' + (b.plain ? '.plain' : ''), {}, h('tbody', {}, b.rows.map((r, i) => h('tr' + (b.head && !i ? '.head' : ''), {}, r.map(c => h(b.head && !i ? 'th' : 'td', { colspan: c.cs > 1 ? c.cs : null, rowspan: c.rs > 1 ? c.rs : null }, draw(c.b))))))));
      if (b.t === 'fig') { const p = pics[b.pic]; return p ? h('figure' + (b.side ? '.' + b.side : ''), { 'data-row': !!b.row, style: { '--w': (p.w * 1.02).toFixed(1) + 'em' } }, h('img' + (p.art ? '.art' : '.photo'), { src: p.src, alt: 'Figure from the statement' })) : null; }
      if (b.t === 'io') return b.pairs.map(p => { const no = total > 1 ? ' ' + ++n : ''; return sample([{ label: h('h3', {}, 'Sample input' + no), text: p.in }, { label: h('h3', {}, 'Sample output' + no), text: p.out }, p.note?.length && { note: draw(p.note) }].filter(Boolean), act); });
      return null;
    }).flat().filter(Boolean).reduce((out, el) => { // pictures that stand side by side in the PDF do so here
      const last = out[out.length - 1];
      if (el.hasAttribute('data-row') && last?.matches('figure:not(.l,.r), .figs')) { if (last.matches('.figs')) last.append(el); else out[out.length - 1] = h('div.figs', {}, last, el); } else out.push(el);
      return out;
    }, []);
    return draw(list);
  }
  const tongue = s => ((s.match(/[\u4e00-\u9fff]/g) || []).length * 5 > s.length && !/[\u3040-\u30ff\uac00-\ud7a3]/.test(s) ? 'zh' : /[\uac00-\ud7a3]/.test(s) ? 'ko' : /[\u3040-\u30ff]/.test(s) ? 'ja' : /[\u0400-\u04ff]{3}/.test(s) ? 'ru' : 'en');
  function fromPdf(d, act) {
    const root = h('article.prose', {}, blocks(d.blocks, d.pics, act));
    root.lang = tongue(root.textContent.slice(0, 6000)); // picks the right Korean or Japanese font
    return root;
  }

  /* ---------- a copy of the site's own statement ---------- */
  // Code as text. Highlighters on the sites turn lines into list items, which would lose the line breaks.
  const codeOf = pre => { const lines = $$('ol.linenums > li', pre); return (lines.length ? lines.map(l => l.textContent.replace(/\n$/, '')).join('\n') : pre.textContent).replace(/\u00a0/g, ' ').replace(/^\n+|\s+$/g, ''); };
  const isCode = pre => pre.matches('.prettyprint, [data-ace-mode], [class*="lang"], .source') || !!$('code[class*="lang"], code.hljs', pre);

  // MathJax 2 on QOJ: each formula is a drawing followed by a script with its TeX. The drawing takes its letters from
  // one place in the page, which a shadow root cannot reach, so the copy gets the outlines themselves.
  const drawn = s => { const e = s.previousElementSibling; return !!e && e.matches('[class*="MathJax"]:not(.MathJax_Preview, .MathJax_SVG_Processing, .MathJax_Processing)') && !$('.MathJax_SVG_Processing, .MathJax_Processing', e); };
  function maths(box) {
    for (const s of $$('script[type^="math/tex"]', box)) {
      const tex = s.textContent.trim(), wide = /display/.test(s.type), was = drawn(s) ? s.previousElementSibling : null, svg = was && $('svg', was);
      if (svg) for (const u of $$('use', svg)) {
        const id = (u.getAttribute('href') || u.getAttribute('xlink:href') || u.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '').slice(1), from = id && document.getElementById(id); if (!from) continue;
        const g = h('g', { transform: [u.getAttribute('transform'), (u.getAttribute('x') || u.getAttribute('y')) && `translate(${u.getAttribute('x') || 0},${u.getAttribute('y') || 0})`].filter(Boolean).join(' ') || null }), copy = from.cloneNode(true); copy.removeAttribute('id'); g.append(copy); u.replaceWith(g);
      }
      if (was?.previousElementSibling?.matches('.MathJax_Preview')) was.previousElementSibling.remove(); else if (s.previousElementSibling?.matches('.MathJax_Preview')) s.previousElementSibling.remove();
      was?.remove(); s.replaceWith(svg ? h(wide ? 'div.mj.katex-display.c' : 'span.mj', { 'data-tex': tex }, svg) : document.createTextNode(wide ? `$$${tex}$$` : `$${tex}$`));
    }
  }

  function copyOf(node, reader, act) {
    const from = $(':scope > .lang > .lang-en', node) || $(':scope > .lang > .lang-ja', node) || node, root = h('article.prose'), box = from.cloneNode(true);
    maths(box);
    for (const e of $$('script, style, link, noscript, .btn-copy, .div-btn-copy, .source-code-for-copy, [id^="for_copy"], .toc-btn', box)) e.remove();
    for (const e of [box, ...$$('*', box)]) { for (const a of [...e.attributes]) if (/^(id|on.*|data-jst(?!-hue).*|slot|data-toggle|data-target)$/.test(a.name)) e.removeAttribute(a.name); }
    // samples: pairs side by side, with whatever explanation follows them
    const found = reader.samples(box);
    found.forEach((s, i) => {
      const next = found[i + 1];
      if (s.kind !== 'in' || next?.kind !== 'out') return;
      const label = l => { const x = h('h3'); x.append(...[...l.childNodes]); return x; }, home = s.section && s.section !== s.part ? s.part : s.section || s.label;
      const texts = [s, next].map(q => ({ label: label(q.label), text: codeOf(q.pre) }));
      home.before(sample(texts, act));
      for (const q of [s, next]) { q.label.remove(); q.pre.remove(); }
    });
    for (const pre of $$('pre', box)) {
      if (!isCode(pre) || pre.closest('.io')) continue;
      const code = codeOf(pre), hint = `${pre.className} ${$('code', pre)?.className || ''} ${pre.dataset.aceMode || ''}`;
      if (JST.code.guess(code, hint) === 'text' && code.split('\n').length < 12) pre.replaceWith(h('pre', {}, code)); // a small drawing or some output, not a program
      else pre.replaceWith(JST.code.view(code, { hint, act }));
    }
    for (const t of $$('table', box)) { const w = h('div.t'); t.replaceWith(w); w.append(t); const top = $('thead > tr', t); if (top) top.className = 'head'; }
    // sections and wrappers only nest; the text reads the same without them
    for (let e; (e = $$('section, .part, .io-style, div:not([class]), .panel, .panel-body', box).find(x => !x.closest('.io, .t') && x !== box));) { while (e.firstChild) e.before(e.firstChild); e.remove(); }
    for (const e of $$('hr', box)) if (!e.nextElementSibling || !e.previousElementSibling || e.nextElementSibling.matches('hr')) e.remove();
    root.append(...box.childNodes);
    root.lang = tongue(root.textContent.slice(0, 6000));
    return root;
  }
  // KaTeX's markup needs its stylesheet in here too; the page already has it
  const katex = () => { const l = $('link[rel~="stylesheet"][href*="katex"]'); return l ? h('link', { rel: 'stylesheet', href: l.href }) : null; };

  /* ---------- as Markdown ---------- */
  function markdown(root, title) {
    const tex = e => e.dataset?.tex ?? $('annotation[encoding="application/x-tex"]', e)?.textContent.trim();
    const maths = e => { // our own formulas, from PDFs
      const parts = n => [...n.childNodes].map(c => { if (c.nodeType === 3) return c.data.replace(/≤/g, '\\le ').replace(/≥/g, '\\ge ').replace(/≠/g, '\\ne ').replace(/×/g, '\\times ').replace(/⋅|·/g, '\\cdot ').replace(/−/g, '-').replace(/…/g, '\\ldots ').replace(/⋯/g, '\\cdots ').replace(/∈/g, '\\in ').replace(/[{}]/g, '\\$&').replace(/\u2009|\u202f/g, ' '); const t = parts(c); return c.matches('sub') ? `_{${t}}` : c.matches('sup') ? `^{${t}}` : c.matches('.frac') ? `\\frac{${parts(c.firstChild)}}{${parts(c.lastChild)}}` : c.matches('.root') ? `{${t}}` : t; }).join('');
      const s = parts(e).replace(/\s+/g, ' ').trim(); // LaTeX drops plain spaces, so the ones that separate things are written out
      return s.replace(/(\\[a-zA-Z]+)? /g, (m, cmd, at) => (!cmd && /[\w})\]:]/.test(s[at - 1]) && /[\w({[]/.test(s[at + 1]) ? '\\ ' : m));
    };
    const line = n => [...n.childNodes].map(c => {
      if (c.nodeType === 3) return c.data.replace(/\s+/g, ' ');
      if (c.nodeType !== 1 || c.matches('button, .chip, .by, script, style') || getHidden(c)) return '';
      if (c.matches('.katex, var, .mj') && tex(c)) return `$${tex(c)}$`;
      if (c.matches('.m')) return `$${maths(c)}$`;
      if (c.matches('var')) return `$${c.textContent.trim()}$`;
      if (c.matches('code, kbd, samp')) return c.textContent.trim() ? '`' + c.textContent + '`' : '';
      if (c.matches('br')) return '  \n';
      if (c.matches('img')) return /^data:/.test(c.src) ? '(figure)' : `![](${c.src})`;
      const t = line(c), bare = t.trim(); if (!bare) return t;
      const put = (a, b = a) => t.replace(bare, () => a + bare + b);
      if (c.matches('b, strong')) return put('**'); if (c.matches('i, em')) return put('*');
      if (c.matches('a[href]')) return put('[', `](${c.href})`);
      if (c.matches('sub')) return `_${bare}`; if (c.matches('sup')) return `^${bare}`;
      return t;
    }).join('');
    const getHidden = c => { const show = root.dataset?.show; return show && (show === 'new' && c.matches('.src.ok') || show === 'own' && c.matches('.dst')); };
    const BLOCK = 'p,div,section,article,ul,ol,li,table,pre,h1,h2,h3,h4,h5,h6,blockquote,details,summary,figure,header,hr,dl,dt,dd,tbody,tr';
    const fence = (s, l = '') => '```' + l + '\n' + s.replace(/\s+$/, '') + '\n```';
    const walk = (n, pad = '') => {
      const out = []; let run = [];
      const flush = () => { const box = document.createElement('div'); const t = line({ childNodes: run }).trim(); if (t) out.push(t); run = []; box.remove(); };
      for (const c of n.childNodes) {
        if (c.nodeType !== 1 || !c.matches(BLOCK) && !c.querySelector?.(BLOCK) && !c.matches('.katex-display')) { run.push(c); continue; }
        flush();
        if (c.matches('.by, .load, script, style') || getHidden(c)) continue;
        if (c.matches('.katex-display')) out.push(`$$${tex(c) || ''}$$`);
        else if (/^H\d$/.test(c.tagName)) out.push('### ' + line(c).trim());
        else if (c.matches('.code')) out.push(fence(c.codeText || '', c.dataset.lang));
        else if (c.matches('pre')) { const box = c.cloneNode(true); for (const k of $$('.katex, var', box)) if (tex(k)) k.replaceWith(tex(k)); out.push(fence(codeOf(box))); } // KaTeX writes each symbol three times
        else if (c.matches('ul, ol')) out.push([...c.children].map((li, i) => { const t = walk(li, '').replace(/\n\n(?=- |\d+\. )/g, '\n').split('\n'); const mark = c.matches('ol') ? `${li.value || i + 1}. ` : '- '; return mark + t.join('\n' + ' '.repeat(mark.length)); }).join('\n'));
        else if (c.matches('table')) { const rows = [...c.rows].map(r => '| ' + [...r.cells].map(d => walk(d).replace(/\s*\n+\s*/g, ' ').replace(/\|/g, '\\|')).join(' | ') + ' |'); out.push([rows[0], '|' + ' --- |'.repeat(c.rows[0]?.cells.length || 1), ...rows.slice(1)].join('\n')); }
        else if (c.matches('blockquote')) out.push(walk(c).replace(/^/gm, '> '));
        else if (c.matches('hr')) out.push('---');
        else { const t = walk(c); if (t) out.push(t); }
      }
      flush();
      return out.join('\n\n');
    };
    return `# ${title}\n\n${walk(root)}\n`.replace(/\*{4}(?=\S)/g, '').replace(/\n{3,}/g, '\n\n');
  }

  // Settings the text itself depends on
  function suit(root, cfg) { const set = (k, v) => (v ? root.setAttribute(k, v === true ? '' : v) : root.removeAttribute(k)); set('data-theme', cfg.theme); set('data-sitefont', cfg.siteFont); set('data-still', cfg.still);
    const first = $$(':scope > p:not(.by)', root)[0], text = first?.textContent.trim() || ''; first?.classList.toggle('cap', /^\p{L}/u.test(text) && text.length > (/[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? 50 : 110)); }

  return { css, wait, fromPdf, copyOf, codeOf, isCode, katex, drawn, markdown, suit, tongue, copier };
})();
