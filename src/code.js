// A reader for code: colours, folding, indent guides, brackets by depth, every use of a name at a click.
JST.code = (() => {
  const { h } = JST, W = s => new Set(s.split(' '));

  /* ---------- languages ---------- */
  const FLOW = 'if else for while do switch case default break continue return goto try catch finally throw new delete ';
  const LANGS = {
    cpp: { name: 'C++', pre: true, k: W(FLOW + 'alignas alignof asm auto class concept const consteval constexpr constinit const_cast co_await co_return co_yield decltype dynamic_cast enum explicit export extern final friend import inline module mutable namespace noexcept operator override private protected public register reinterpret_cast requires sizeof static static_assert static_cast struct template this thread_local typedef typeid typename union using virtual volatile and or not xor true false nullptr NULL'), t: W('void bool char short int long float double signed unsigned wchar_t char8_t char16_t char32_t size_t ssize_t ptrdiff_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t __int128 __int128_t __uint128_t string wstring string_view vector array deque list forward_list set multiset unordered_set unordered_multiset map multimap unordered_map unordered_multimap stack queue priority_queue pair tuple bitset optional variant function complex valarray iterator less greater hash ostream istream stringstream istringstream ostringstream mt19937 mt19937_64 ll ull lint ld vi vl vb vs vvi vvl pii pll pil pli i32 i64 u32 u64 i128 mint') },
    java: { name: 'Java', k: W(FLOW + 'abstract assert class enum extends final implements import instanceof interface native package private protected public static strictfp super synchronized this throws transient volatile var record sealed permits yield true false null'), t: W('void boolean byte char short int long float double') },
    kt: { name: 'Kotlin', k: W('as break class continue do else false for fun if in interface is null object package return super this throw true try typealias val var when while by catch constructor finally import init abstract companion data enum final inline inner internal lateinit open operator out override private protected public sealed suspend tailrec vararg'), t: W('') },
    cs: { name: 'C#', pre: true, k: W(FLOW + 'abstract as base checked class const delegate enum event explicit extern false fixed foreach implicit in interface internal is lock namespace null operator out override params private protected public readonly ref sealed sizeof stackalloc static struct this true typeof unchecked unsafe using virtual volatile var yield async await get set where when record init'), t: W('void bool byte sbyte char short ushort int uint long ulong float double decimal string object dynamic') },
    go: { name: 'Go', raw: '`[^`]*`', k: W('break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var true false nil iota'), t: W('bool byte rune string error any int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 uintptr float32 float64 complex64 complex128') },
    rs: { name: 'Rust', life: true, raw: 'b?r(?<q>#*)"[\\s\\S]*?"\\k<q>', k: W('as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while'), t: W('bool char str i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64') },
    js: { name: 'JavaScript', raw: '`(?:\\\\[\\s\\S]|[^`\\\\])*`', k: W(FLOW + 'async await class const debugger extends export from function get import in instanceof let of set static super this typeof var void with yield true false null undefined NaN Infinity'), t: W('') },
    ts: { name: 'TypeScript', raw: '`(?:\\\\[\\s\\S]|[^`\\\\])*`', k: W(FLOW + 'abstract as async await class const declare enum export extends from function get implements import in infer instanceof interface is keyof let namespace of private protected public readonly set static super this type typeof var yield true false null undefined'), t: W('string number boolean any unknown never void object bigint symbol') },
    swift: { name: 'Swift', k: W('as break case catch class continue default defer do else enum extension fallthrough false fileprivate for func guard if import in init inout internal is lazy let mutating nil open operator override private protocol public repeat rethrows return self static struct subscript super switch throw throws true try typealias unowned var weak where while'), t: W('') },
    d: { name: 'D', raw: '`[^`]*`', k: W(FLOW + 'abstract alias align assert auto body cast class const debug deprecated enum export extern false final foreach foreach_reverse function immutable import in inout interface invariant is lazy mixin module nothrow null out override package pragma private protected public pure ref scope shared static struct super synchronized template this true typeof union unittest version with'), t: W('void bool byte ubyte short ushort int uint long ulong char wchar dchar float double real string size_t') },
    scala: { name: 'Scala', raw: '"""[\\s\\S]*?"""', k: W('abstract case catch class def do else extends false final finally for forSome given if implicit import lazy match new null object override package private protected return sealed super then this throw trait true try type using val var while with yield'), t: W('') },
    php: { name: 'PHP', hash: true, k: W(FLOW + 'abstract and array as class const declare echo elseif endfor endforeach endif endwhile extends false fn foreach function global implements include instanceof interface isset list match namespace null or print private protected public require static true unset use var xor yield'), t: W('') },
    dart: { name: 'Dart', k: W(FLOW + 'abstract as assert async await class const covariant dynamic enum export extends extension external factory false final get implements import in is late library mixin null operator part required set static super sync this true typedef var with yield'), t: W('void bool int double num String List Map Set') },
    zig: { name: 'Zig', k: W('align and anyerror break catch comptime const continue defer else enum error export extern false fn for if inline null or orelse packed pub return struct switch test threadlocal true try undefined union unreachable usingnamespace var volatile while'), t: W('void bool type usize isize i8 i16 i32 i64 i128 u8 u16 u32 u64 u128 f32 f64') },
    py: { name: 'Python', only: 'hash', dent: true, raw: '[rbfuRBFU]{0,2}(?:"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\')', k: W('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case True False None'), t: W('int float str bool list dict set tuple bytes frozenset complex object range defaultdict deque Counter') },
    rb: { name: 'Ruby', only: 'hash', k: W('alias and begin BEGIN break case class def defined? do else elsif end END ensure false for if in module next nil not or redo rescue retry return self super then true undef unless until when while yield loop puts require'), t: W('') },
    nim: { name: 'Nim', only: 'hash', dent: true, raw: '"""[\\s\\S]*?"""', k: W('addr and as asm bind block break case cast concept const continue converter defer discard distinct div do elif else end enum except export finally for from func if import in include interface is isnot iterator let macro method mixin mod nil not notin object of or out proc ptr raise ref return shl shr static template try tuple type using var when while xor yield true false'), t: W('int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 float float32 float64 bool char string seq array set') },
    jl: { name: 'Julia', only: 'hash', k: W('abstract baremodule begin break catch const continue do else elseif end export false finally for function global if import in let local macro module mutable primitive quote return struct true try type using where while nothing'), t: W('Int Int32 Int64 Float64 Bool String Char Vector Matrix Array Dict Set') },
    pl: { name: 'Perl', only: 'hash', k: W('my our local sub if elsif else unless while until for foreach last next redo return use no package do eval die print push pop shift keys values split join map grep sort scalar defined undef'), t: W('') },
    sh: { name: 'Shell', only: 'hash', k: W('if then else elif fi for in do done while until case esac function select return break continue exit export local read echo printf test let declare set unset shift'), t: W('') },
    awk: { name: 'Awk', only: 'hash', k: W('BEGIN END function if else while for do break continue next exit return delete in getline print printf'), t: W('') },
    hs: { name: 'Haskell', com: '--[^\\n]*|\\{-[\\s\\S]*?-\\}', tick: true, k: W('case class data default deriving do else foreign forall if import in infix infixl infixr instance let module newtype of qualified then type where'), t: W('') },
    ml: { name: 'OCaml', com: '\\(\\*[\\s\\S]*?\\*\\)|\\/\\/[^\\n]*', tick: true, k: W('and as assert begin class constraint do done downto else end exception external false for fun function functor if in include inherit initializer land lazy let lor lsl lsr lxor match method mod module mutable new nonrec object of open or private rec sig struct then to true try type val virtual when while with'), t: W('int float bool char string unit list array option') },
    pas: { name: 'Pascal', com: '\\{[^}]*\\}|\\(\\*[\\s\\S]*?\\*\\)|\\/\\/[^\\n]*', any: true, k: W('and array asm begin break case const constructor continue destructor div do downto else end except exit file finally for forward function goto if implementation in inherited inline interface label mod nil not object of on operator or packed procedure program property raise record repeat set shl shr then to try type unit until uses var while with xor true false'), t: W('integer longint int64 qword cardinal word byte smallint shortint boolean char string ansistring real double single extended') },
    lisp: { name: 'Lisp', com: ';[^\\n]*|#\\|[\\s\\S]*?\\|#', tick: true, k: W('define defun defmacro defvar defparameter lambda let let* letrec if cond case when unless loop do dolist dotimes begin progn setq setf set! and or not quote declare the values return nil t'), t: W('') },
    lua: { name: 'Lua', com: '--\\[\\[[\\s\\S]*?\\]\\]|--[^\\n]*', k: W('and break do else elseif end false for function goto if in local nil not or repeat return then true until while'), t: W('') },
    text: { name: 'Text', plain: true, k: W(''), t: W('') },
  };
  LANGS.c = { ...LANGS.cpp, name: 'C' };
  // Names the three sites use for languages: class names, editor modes, menu entries
  const ALIAS = [[/\b(c\+\+|cpp|cxx|gcc|clang|gnu|c_cpp)/, 'cpp'], [/typescript|\bts\b/, 'ts'], [/javascript|node|\bjs\b/, 'js'], [/\bjava\b/, 'java'], [/kotlin|\bkt\b/, 'kt'], [/c#|csharp|\bcs\b|mono/, 'cs'], [/python|pypy|cython|\bpy\d?\b|codon/, 'py'], [/rust|\brs\b/, 'rs'], [/\bgo(lang)?\b/, 'go'], [/ruby|\brb\b|crystal/, 'rb'], [/haskell|\bhs\b/, 'hs'], [/ocaml|f#|fsharp|\bml\b|sml/, 'ml'], [/pascal|delphi|\bpas\b|fpc/, 'pas'], [/swift/, 'swift'], [/scala/, 'scala'], [/\bnim\b/, 'nim'], [/julia|\bjl\b/, 'jl'], [/php/, 'php'], [/perl|raku/, 'pl'], [/\bdart\b/, 'dart'], [/\bzig\b/, 'zig'], [/\blua/, 'lua'], [/lisp|scheme|clojure|racket|\bel\b/, 'lisp'], [/\bawk\b/, 'awk'], [/bash|shell|\bsh\b|zsh|fish/, 'sh'], [/\blang(uage)?-d\b|\bdmd\b|\bldc\b|\bgdc\b|^d$/, 'd'], [/\blang(uage)?-c\b|^c$|\bc \(/, 'c'], [/plain|\btext\b|\btxt\b/, 'text']];
  const SIGNS = [[/^\s*#\s*include\s*[<"]|\busing\s+namespace\s+std\b|\bstd::|\bcin\s*>>|\bcout\s*<</m, 'cpp'], [/\bpublic\s+(static\s+)?(void|class)\b[\s\S]*\bSystem\.out|\bimport\s+java\./, 'java'], [/\busing\s+System\b|\bConsole\.(Write|Read)/, 'cs'], [/\bfn\s+main\s*\(|\blet\s+mut\b|\bprintln!|\buse\s+std::/, 'rs'], [/^package\s+main\b|\bfmt\.(Print|Scan|Fscan)/m, 'go'], [/\bfun\s+main\s*\(|\breadLine\(\)/, 'kt'], [/^\s*(def|class)\s+\w+.*:\s*$|^\s*(from\s+[\w.]+\s+)?import\s+\w+|\bprint\s*\(|\binput\(\)|^\s*(for|while|if)\b[^{;]*:\s*$/m, 'py'], [/\brequire\(['"]|\bconsole\.log\b|=>\s*\{/, 'js'], [/^\s*program\s+\w+;|\bbegin\b[\s\S]*\bend\./i, 'pas'], [/^main\s*(::|=)|^import\s+(qualified\s+)?[A-Z]\w+(\.\w+)*/m, 'hs'], [/\bputs\b|\bgets\b[\s\S]*\bend\b/, 'rb'], [/;\s*$[\s\S]*[{}]/m, 'cpp']];
  const guess = (text, hint = '') => { const s = hint.toLowerCase(); return ALIAS.find(([r]) => r.test(s))?.[1] || SIGNS.find(([r]) => r.test(text))?.[1] || 'text'; };

  /* ---------- reading the code ---------- */
  function pattern(L) {
    const com = L.com || (L.only === 'hash' ? '#[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)' + (L.hash ? '|#[^\\n]*' : ''));
    const str = [L.raw, L === LANGS.cpp || L === LANGS.c ? 'R"(?<q>[^(\\s]*)\\([\\s\\S]*?\\)\\k<q>"' : '', '[a-zA-Z]{0,2}"(?:\\\\[\\s\\S]|[^"\\\\\\n])*"?', L.life || L.tick ? "'(?:\\\\[^\\n]{1,8}?|[^'\\\\\\n])'" : "(?<![\\w])[a-zA-Z]{0,2}'(?:\\\\[\\s\\S]|[^'\\\\\\n])*'?"].filter(Boolean).join('|');
    return new RegExp([`(?<c>${com})`, L.pre ? '(?<p>^[ \\t]*#[ \\t]*\\w+(?:[ \\t]*<[^>\\n]*>)?)' : '(?<p>(?!))', `(?<s>${str})`, "(?<n>\\b(?:0[xX][\\da-fA-F_']+|0[bB][01_']+|\\d[\\d_']*(?:\\.\\d[\\d_']*)?(?:[eE][+-]?\\d+)?)\\w*)", '(?<w>[@$]?[\\p{L}_][\\p{L}\\p{N}_]*[!?]?)', '(?<b>[()\\[\\]{}])'].join('|'), 'gmu');
  }
  // → lines of [kind, text]; kinds: k t f w s n c p b0–b2, '' for the rest. Also which line folds up to which.
  function read(text, L) {
    const lines = [[]], fold = new Map(), open = []; let at = 0;
    const put = (kind, s) => s.split('\n').forEach((part, i) => { if (i) lines.push([]); if (part) lines[lines.length - 1].push([kind, part]); });
    if (L.plain || text.length > 250000) put('', text);
    else {
      const re = L.re ||= pattern(L);
      for (const m of text.matchAll(re)) {
        if (m.index > at) put('', text.slice(at, m.index));
        at = m.index + m[0].length;
        const g = m.groups, s = m[0];
        if (g.c != null) put('c', s); else if (g.p != null) { const i = s.indexOf('<'); if (i < 0) put('p', s); else { put('p', s.slice(0, i)); put('s', s.slice(i)); } } else if (g.s != null) put('s', s); else if (g.n != null) put('n', s);
        else if (g.w != null) {
          const low = L.any ? s.toLowerCase() : s, after = text.slice(at, at + 24);
          if (!L.life && /!$/.test(s)) { put(L.k.has(s.slice(0, -1)) ? 'k' : 'w', s.slice(0, -1)); put('', '!'); }
          else if (!/^(rb)$/.test(L.id) && /\?$/.test(s)) { put(L.k.has(s.slice(0, -1)) ? 'k' : L.t.has(s.slice(0, -1)) ? 't' : 'w', s.slice(0, -1)); put('', '?'); }
          else put(L.k.has(low) ? 'k' : L.t.has(low) ? 't' : /^\s*\(/.test(after) ? 'f' : 'w', s);
        } else if ('([{'.includes(s)) { put('b' + open.length % 3, s); open.push([s, lines.length - 1]); }
        else {
          const mate = { ')': '(', ']': '[', '}': '{' }[s]; let k = open.length - 1;
          while (k >= 0 && open[k][0] !== mate) k--;
          if (k >= 0) { const [, from] = open[k], here = lines.length - 1; open.length = k; if (here > from + 1 && !(fold.get(from) >= here)) fold.set(from, here); }
          put('b' + open.length % 3, s);
        }
      }
      if (at < text.length) put('', text.slice(at));
    }
    const raw = text.split('\n'), dents = raw.map(l => (l.trim() ? l.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length : -1));
    if (L.dent) raw.forEach((l, i) => { if (!/:\s*(#.*)?$/.test(l) || dents[i] < 0) return; let j = i + 1; while (j < raw.length && (dents[j] < 0 || dents[j] > dents[i])) j++; while (dents[j - 1] < 0) j--; if (j > i + 2) fold.set(i, j); });
    for (let i = 0; i < dents.length; i++) if (dents[i] < 0) { const next = dents.slice(i + 1).find(d => d >= 0) ?? 0; dents[i] = Math.min(Math.max(0, dents[i - 1] ?? 0), next); } // guides run through empty lines
    const steps = dents.filter(d => d > 0), unit = steps.length && steps.every(d => d % 4 === 0) ? 4 : steps.length && steps.filter(d => d % 2).length > steps.length * 0.3 ? 4 : steps.length ? 2 : 4;
    return { lines, fold, dents, unit };
  }

  /* ---------- the viewer ---------- */
  const css = `
.code,.code *{box-sizing:border-box}[hidden]{display:none!important}
.code{justify-self:stretch;--guide:color-mix(in srgb,var(--j-line) 60%,transparent);position:relative;margin:0 0 1em;background:var(--j-code);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.6);overflow:hidden;font:calc(var(--j-size)*.84)/1.62 var(--j-mono);color:var(--j-text);text-align:left}
.code .bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;min-height:44px;padding:6px 8px 6px 16px;font:600 13px/1.3 var(--j-font);color:var(--j-muted);border-bottom:1px solid var(--guide)}
.code .bar b{font-weight:650;color:var(--j-text)}.code .bar .uses{color:var(--j-text)}.code .bar .uses i{font-style:normal;font-family:var(--j-mono);background:color-mix(in srgb,var(--j-accent) 30%,transparent);border-radius:3px;padding:0 4px;margin-right:6px}
.code .acts{display:flex;gap:6px;margin-left:auto}
.code .bar button{height:30px;padding:0 11px;font:600 12px/1 var(--j-font);color:var(--j-muted);background:none;border:1px solid transparent;border-radius:calc(var(--j-radius)*.4);cursor:pointer}
.code .bar button:hover{color:var(--j-text);background:var(--j-hover)}.code .bar button[aria-pressed=true]{color:var(--j-text);background:var(--j-raised);border-color:var(--j-line)}
.code button:focus-visible{outline:2px solid var(--j-link);outline-offset:1px}
.code .rows{overflow-x:auto;padding:10px 0;tab-size:4;scrollbar-width:thin;scrollbar-color:var(--j-line) transparent}
.code .l{display:flex;min-width:max-content}
.code .no{position:sticky;left:0;z-index:1;flex:none;display:flex;justify-content:flex-end;width:calc(var(--w)*1ch + 40px);color:var(--j-muted);background:var(--j-code);user-select:none;-webkit-user-select:none}
.code .no::before{content:attr(data-n)}
.code .no>*{flex:none;width:24px}
.code .no>button{padding:0;font:inherit;color:inherit;background:none;border:0;cursor:pointer;opacity:.55}.code .no>button::before{content:'';display:inline-block;width:.42em;height:.42em;border:solid currentColor;border-width:0 1.7px 1.7px 0;rotate:45deg;translate:0 -.18em}
.code .no>button[aria-expanded=false]{opacity:1;color:var(--j-link)}.code .no>button[aria-expanded=false]::before{rotate:-45deg;translate:-.1em -.05em}
.code .l:hover .no{color:var(--j-text)}.code .l:hover .no>button{opacity:1}
.code .x{flex:1;white-space:pre;padding-right:20px;background:repeating-linear-gradient(90deg,var(--guide) 0 1px,transparent 1px calc(var(--u)*1ch)) 0 0/calc(var(--i)*1ch - 1px) 100% no-repeat}
.code .x[style*="--i:0"]{background:none}
.code[data-wrap] .l{min-width:0}.code[data-wrap] .x{white-space:pre-wrap;overflow-wrap:anywhere}
.code .cut{margin-left:8px;padding:1px 9px;font:600 12px/1.5 var(--j-font);color:var(--j-muted);background:var(--j-raised);border:0;border-radius:var(--j-pill);cursor:pointer;user-select:none}.code .cut:hover{color:var(--j-text)}
.code .k{color:var(--j-info)}.code .t{color:color-mix(in oklab,var(--j-link) 55%,var(--j-ok))}.code .f{color:var(--j-link)}.code .s{color:var(--j-ok)}.code .n{color:var(--j-warn)}.code .p{color:var(--j-warn)}.code .c{color:var(--j-muted);font-style:italic}
.code .b0{color:var(--j-warn)}.code .b1{color:var(--j-info)}.code .b2{color:var(--j-link)}
.code :is(.w,.f,.t){cursor:pointer;border-radius:3px}.code .hit{background:color-mix(in srgb,var(--j-accent) 30%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--j-accent) 65%,transparent)}
.code[data-short] .rows{max-height:calc(var(--j-size)*.84*1.62*26);overflow:hidden}
.code .more{display:none;position:absolute;inset:auto 0 0;height:92px;border:0;cursor:pointer;font:650 14px/1 var(--j-font);color:var(--j-text);background:linear-gradient(transparent,var(--j-code) 62%);padding:44px 0 0}.code[data-short] .more{display:block}.code .more:hover{color:var(--j-link)}
.code[data-full]{display:flex;flex-direction:column;margin:0;min-height:0;height:100%}.code[data-full] .rows{flex:1;overflow:auto}
@media print{.code .bar,.code .more{display:none}.code[data-short] .rows{max-height:none}}
`;

  function view(text, { hint = '', act, full = false, wrap = false } = {}) {
    text = text.replace(/\r\n?/g, '\n').replace(/\s+$/, '');
    const id = guess(text, hint), L = LANGS[id]; L.id = id;
    const { lines, fold, dents, unit } = read(text, L), n = lines.length;
    const button = (t, title, go, on) => h('button', { type: 'button', title, 'aria-pressed': on == null ? null : String(on), onclick: go }, t);
    const uses = h('span.uses', { hidden: true, role: 'status' });
    const rows = h('div.rows', {}, lines.map((l, i) => h('div.l', {},
      h('span.no', { 'data-n': i + 1 }, fold.has(i) ? h('button', { type: 'button', 'aria-expanded': 'true', 'aria-label': `Fold line ${i + 1}`, onclick: () => toggle(i) }) : h('i')),
      h('span.x', { style: { '--i': dents[i] } }, l.length ? l.map(([k, s]) => (k ? h('span.' + k, {}, s) : s)) : '\n'))));
    const copy = button('Copy', 'Copy the code', async () => { await act.copy(text + '\n'); copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1200); });
    const turn = button('Wrap', 'Wrap long lines', () => { const on = el.toggleAttribute('data-wrap'); turn.setAttribute('aria-pressed', String(on)); }, wrap);
    const el = h('div.code', { 'data-lang': id, 'data-full': full, 'data-wrap': wrap, 'data-short': !full && n > 44, style: { '--w': String(n).length, '--u': unit } },
      h('div.bar', {}, h('b', {}, L.name), h('span', {}, `${n} line${n === 1 ? '' : 's'}`), uses, h('div.acts', {}, turn, full ? button('Close', 'Back to the page (Esc)', () => close()) : button('Full screen', 'Fill the window with this code', () => grow(text, { hint, act, wrap: el.hasAttribute('data-wrap') })), copy)),
      rows, h('button.more', { type: 'button', onclick: () => el.removeAttribute('data-short') }, `Show all ${n} lines`));

    const shut = new Set();
    function toggle(i) {
      if (shut.has(i)) shut.delete(i); else shut.add(i);
      let until = -1;
      [...rows.children].forEach((row, k) => {
        row.hidden = k < until;
        if (row.hidden) return;
        const folded = shut.has(k), b = row.querySelector('.no>button');
        b?.setAttribute('aria-expanded', String(!folded)); row.querySelector('.cut')?.remove();
        if (folded) { until = fold.get(k); row.lastChild.append(h('button.cut', { type: 'button', onclick: () => toggle(k) }, `${until - k - 1} line${until - k === 2 ? '' : 's'}`)); }
      });
    }
    // a click on a name marks every use of it; a second click clears them
    let name = '';
    rows.addEventListener('click', e => {
      const word = e.target.closest('.w,.f,.t'); if (!word || !getSelection().isCollapsed) return;
      const next = word.textContent === name ? '' : word.textContent; name = next; let count = 0;
      for (const s of rows.querySelectorAll('.w,.f,.t')) { const on = !!next && s.textContent === next; s.classList.toggle('hit', on); count += on; }
      uses.hidden = !next; uses.replaceChildren(h('i', {}, next), count === 1 ? 'used once' : `${count} uses`);
    });
    el.codeText = text;
    return el;
  }

  let from = null;
  const close = () => { const box = JST.shell.over?.querySelector('.codebox'); if (!box) return false; box.remove(); document.documentElement.removeAttribute('data-jst-full'); from?.focus?.(); return true; };
  function grow(text, opt) {
    from = document.activeElement;
    const box = h('div.codebox', { role: 'dialog', 'aria-label': 'Code', onclick: e => { if (e.composedPath()[0] === box) close(); } }), el = view(text, { ...opt, full: true });
    box.attachShadow({ mode: 'open' }).append(h('style', {}, css), el); // a root of its own, so the page's layout styles stay out
    JST.shell.over.append(box); document.documentElement.setAttribute('data-jst-full', ''); el.querySelector('.acts button').focus();
  }
  return { css, view, guess, close, LANGS };
})();
