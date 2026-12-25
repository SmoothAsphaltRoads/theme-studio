// Styles for the rebuilt layout, used inside the shadow root. Colours are the --j-* values in css/page.css.
JST.css = (() => {
  const noise = (f, o, c = '0 0 0 0 .2 0 0 0 0 .14 0 0 0 0 .06') => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${f}' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='${c} 0 0 0 ${o} 0'/%3E%3C/filter%3E%3Crect width='320' height='320' filter='url(%23n)'/%3E%3C/svg%3E")`;
  const base = `
:host{display:block;font-synthesis-weight:none}
*,*::before,*::after{box-sizing:border-box}
h1,h2,p,ul,ol{margin:0;padding:0}ul,ol{list-style:none}a{color:inherit;text-decoration:none}button,input{font:inherit;color:inherit}
[hidden]{display:none!important}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ico{flex:none;display:block}
:is(a,button,input,summary):focus-visible{outline:2px solid var(--j-link);outline-offset:3px;border-radius:4px}
@media print{.scene,.over,.nav,.hero,.side,.pager,.foot,.glass{display:none!important}}

.scene{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;background:var(--j-bg)}
.scene>:is(.art,.soft){position:absolute;inset:-2.5%;background-size:cover;background-position:var(--pos,50% 50%);translate:var(--px,0) var(--py,0)}
.scene>.art{scale:var(--zoom,1)}.scene>.soft{opacity:var(--read,0)}.scene[data-shows=sharp]>.soft,.scene[data-shows=soft]:not([data-light])>.art,.scene[data-light]>.soft{visibility:hidden}
.scene>canvas{position:absolute;inset:0;width:100%;height:100%}
.scene>.veil{position:absolute;inset:0}
.wait{height:100vh;overflow:hidden;opacity:0;pointer-events:none}

.app{position:relative;z-index:1;min-height:100vh;display:flex;flex-direction:column;font:15px/1.55 var(--j-ui,var(--j-font));color:var(--j-text);-webkit-font-smoothing:antialiased}
.wrap{width:min(100% - 2*clamp(16px,3vw,44px),1340px);margin-inline:auto}

.nav{position:sticky;top:0;z-index:40}
.nav>.wrap{display:flex;align-items:center;gap:28px;height:58px;position:relative}
.brand{display:flex;align-items:center;gap:10px;font:700 21px/1 var(--j-head);white-space:nowrap}
.mark{display:none}
.links{display:flex;gap:24px}
.links a,.tail>a,.menu>summary{position:relative;padding:8px 0;font-weight:600;color:var(--j-muted);white-space:nowrap;cursor:pointer}
:is(.links a,.tail>a,.menu>summary):hover,.links a[aria-current]{color:var(--j-text)}
.links a[aria-current]::after{content:'';position:absolute;inset:auto 0 0;height:2px;background:var(--j-accent)}
.tail{margin-left:auto;display:flex;align-items:center;gap:18px}
.quick,.gear{flex:none;white-space:nowrap;display:flex;align-items:center;gap:8px;height:34px;padding:0 12px;background:var(--j-raised);border:1px solid var(--j-line);border-radius:var(--j-pill);color:var(--j-muted);cursor:pointer}
.gear{padding:0 9px}:is(.quick,.gear):hover{color:var(--j-text);background:var(--j-hover)}
kbd{font:600 12px/1 var(--j-font)}
.menu{position:relative}.menu>summary{list-style:none}.menu>summary::-webkit-details-marker{display:none}
.menu>summary::after{content:'';display:inline-block;width:6px;height:6px;margin:0 2px 3px 8px;border:solid currentColor;border-width:0 1.6px 1.6px 0;rotate:45deg}
.drop{position:absolute;right:0;top:calc(100% + 6px);min-width:190px;padding:7px;background:var(--j-solid);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.7);box-shadow:var(--j-shadow)}
.links .drop{right:auto;left:0}.drop a{display:block;padding:8px 12px;border-radius:calc(var(--j-radius)*.45);white-space:nowrap}.drop a:hover{background:var(--j-hover)}

.hero{position:relative;z-index:1;padding:clamp(24px,5.4vh,58px) 0 22px}
.hero>.wrap{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px 34px;align-items:end}
.plate{position:relative;min-width:0}
.tabs,.tools{grid-column:1/-1}
.kicker{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;margin-bottom:8px;font-weight:600}
.crumb{display:inline-flex;align-items:center;gap:5px;color:var(--j-muted)}.crumb:hover{color:var(--j-text)}
.title{font:700 clamp(32px,4.2vw,62px)/1.06 var(--j-head);overflow-wrap:anywhere;text-wrap:balance}
.app[data-kind=sheet] .title{font-size:clamp(28px,3.2vw,46px)}
.app[data-theme][data-kind] .title[data-long='1']{font-size:clamp(30px,3.9vw,60px)}.app[data-theme][data-kind] .title[data-long='2']{font-size:clamp(26px,2.9vw,44px);line-height:1.16}
.alias{margin-top:8px;font:600 clamp(18px,1.7vw,25px)/1.25 var(--j-head);color:var(--j-muted)}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.tags a:hover{color:var(--j-text);text-decoration:underline;text-underline-offset:3px}.tags li{font-weight:600;color:var(--j-muted)}.tags li+li::before{content:'· '}
.facts{display:flex;flex-wrap:wrap;gap:10px 30px;margin-top:20px}
.facts li{display:flex;flex-direction:column;gap:1px;min-width:0}
.facts b{font-size:18px;font-weight:650;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}
.facts span{font-size:13px;color:var(--j-muted)}
.facts [data-diff=easy] b,[data-diff=easy]>.tile .d{color:var(--j-ok)}.facts [data-diff=medium] b,[data-diff=medium]>.tile .d{color:var(--j-warn)}.facts [data-diff=hard] b,[data-diff=hard]>.tile .d{color:var(--j-bad)}
.facts .ask{position:relative;padding:4px 14px 5px;margin-block:-5px -6px;background:var(--j-solid);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.65);text-shadow:none}
.ask>button{position:absolute;inset:0;padding:0;background:none;border:0;border-radius:inherit;cursor:pointer}.ask>button:focus-visible{outline-offset:-3px;border-radius:inherit}
.ask:hover{background:linear-gradient(var(--j-hover) 0 0) var(--j-solid)}.ask>span::after{content:'';display:inline-block;width:5px;height:5px;margin:0 1px 3px 8px;border:solid currentColor;border-width:0 1.6px 1.6px 0;rotate:45deg}.ask[data-open]>span::after{rotate:225deg;margin-bottom:0}
.ask b{display:flex;align-items:center;gap:7px;min-height:1.3em}
.facts .ask [data-rate]{color:var(--rate)}[data-rate=gray]{--rate:var(--r-gray)}[data-rate=brown]{--rate:var(--r-brown)}[data-rate=green]{--rate:var(--r-green)}[data-rate=cyan]{--rate:var(--r-cyan)}[data-rate=blue]{--rate:var(--r-blue)}[data-rate=yellow]{--rate:var(--r-yellow)}[data-rate=orange]{--rate:var(--r-orange)}[data-rate=red]{--rate:var(--r-red)}
.app:is([data-theme=manga],[data-theme=news],[data-theme=race],[data-theme=blueprint]) .facts .ask{margin-block:0}.app[data-theme=news] .told{margin-inline:auto}
.app[data-theme=news] .facts .ask{padding-block:0;border:0;background:none}.app[data-theme=news] .ask b{text-decoration:underline;text-underline-offset:4px}.app[data-theme=race] .facts .ask{border:0;background:#262a33}.app[data-theme=race] .facts .ask:hover{background:#363b46}
.app[data-theme=blueprint] .facts .ask{border-width:0 1px 0 0;background:var(--j-raised)}.app[data-theme=blueprint] .facts .ask:hover{background:var(--j-hover)}.app[data-theme=blueprint] .told{width:auto;max-width:none;margin:0;padding:12px 22px;border-width:1.5px 0 0}
.ring{flex:none;width:.82em;height:.82em;border:2px solid;border-radius:50%;background:linear-gradient(0deg,currentColor calc(var(--fill)*100%),transparent 0)}
.dots{display:flex;gap:4px;padding:.45em 0}.dots i{width:6px;height:6px;border-radius:50%;background:currentColor;animation:jst-dot 1.2s infinite}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}@keyframes jst-dot{0%,70%,100%{opacity:.25}35%{opacity:1}}@media(prefers-reduced-motion:reduce){.dots i{animation:none}}
.told{display:grid;gap:8px;width:fit-content;max-width:min(100%,760px);margin-top:16px;padding:11px 16px;background:var(--j-solid);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.65);font:500 14px/1.5 var(--j-font);color:var(--j-muted);text-align:left;text-shadow:none}
.told p{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px}.told p>b{min-width:72px;font-weight:650;color:var(--j-text)}
.labels{display:flex;flex-wrap:wrap;gap:6px}.labels li{padding:1px 10px;font-weight:600;color:var(--j-text);background:var(--j-raised);border:1px solid var(--j-line);border-radius:var(--j-pill)}
.again{padding:3px 12px;font:600 13px/1.5 var(--j-font);color:var(--j-text);background:var(--j-raised);border:1px solid var(--j-line);border-radius:var(--j-pill);cursor:pointer}.again:hover{background:var(--j-hover)}
.btn{user-select:none;display:inline-flex;align-items:center;justify-content:center;gap:9px;height:44px;padding:0 20px;font-weight:650;background:var(--j-raised);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.65);cursor:pointer;white-space:nowrap;transition:background .15s,translate .15s}
.btn:hover{background:var(--j-hover)}.btn:active{translate:0 1px}
.btn.go{background:var(--j-accent);color:var(--j-accent-ink);border-color:transparent}.btn.go:hover{filter:brightness(1.09)}
.do{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px}
.lang{display:flex;border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.65);overflow:hidden}
.lang button{height:42px;padding:0 14px;background:var(--j-raised);border:0;color:var(--j-muted);font-weight:600;cursor:pointer}.lang button[aria-pressed=true]{color:var(--j-text);background:var(--j-hover)}
.modes{display:contents}.sq{width:44px;padding:0}.btn:disabled{opacity:.45;pointer-events:none}.sq .ico+.ico,.sq[data-done] .ico{display:none}.sq[data-done] .ico+.ico{display:block;color:var(--j-ok)}
.send .ico+.ico,.send[data-done] .ico{display:none}.send[data-done] .ico+.ico{display:block;color:var(--j-ok)}.send[data-busy]{opacity:.55;pointer-events:none}
.codebox{position:fixed;inset:0;z-index:70;padding:clamp(8px,2.4vw,34px);background:color-mix(in srgb,var(--j-bg) 82%,#000);font-size:var(--j-size)}
.tabs{display:flex;flex-wrap:wrap;gap:4px 24px}
.tabs a{position:relative;padding:7px 0;font-weight:600;color:var(--j-muted)}.tabs a:hover,.tabs [aria-current]{color:var(--j-text)}
.tabs [aria-current]::after{content:'';position:absolute;inset:auto 0 0;height:2px;background:var(--j-accent)}
.tabs em{font:700 12px/1 var(--j-font);margin-left:7px;padding:3px 7px;border-radius:9px;background:var(--j-accent);color:var(--j-accent-ink)}

.stage{display:grid;grid-template-columns:minmax(0,1fr) 304px;gap:20px;align-items:start;padding-bottom:70px}
.stage.solo{grid-template-columns:minmax(0,1fr)}
.main{min-width:0;display:grid;gap:18px}.main>*{min-width:0}
.pane{position:relative;border-radius:var(--j-radius);isolation:isolate}
.glass{position:absolute;inset:0;z-index:-1;border-radius:inherit;box-shadow:var(--j-shadow)}
.frost{display:none}
.glass::after{content:'';position:absolute;inset:0;background:var(--j-surface);border:1px solid var(--j-line);border-radius:inherit}
.work{padding:clamp(20px,3vw,44px) clamp(18px,3.4vw,54px);display:flow-root;overflow-x:auto}
.app[data-kind=problem]:not([data-pdf]) .work{max-width:920px;margin-inline:auto}
.app[data-pdf] .work{padding:14px}
.open{display:flow-root}

.side{position:sticky;top:74px;display:grid;gap:16px}
.card{padding:18px 10px 12px}
.card h2{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 10px 10px;font:700 17px/1.3 var(--j-head)}
.card h2 small{font:600 13px/1 var(--j-font);color:var(--j-muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.card ul{max-height:min(52vh,520px);overflow:auto;scrollbar-width:thin;scrollbar-color:var(--j-line) transparent}
.card li>a{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:calc(var(--j-radius)*.5);color:var(--j-text)}
.card li>a:hover{background:var(--j-hover)}
.card .n{flex:none;width:22px;text-align:right;font-size:13px;color:var(--j-muted);font-variant-numeric:tabular-nums}
.card .t{flex:1;min-width:0}
.card [aria-current]{background:var(--j-accent);color:var(--j-accent-ink)!important;font-weight:650}.card [aria-current] :is(.n,.st){color:inherit}
.st{color:var(--j-ok)}[data-state=tried] .st::after{content:'';display:block;width:8px;height:8px;margin:3px;border-radius:50%;border:2px solid var(--j-warn)}
.raw{padding-inline:20px}.raw :is(ul,li,.panel-body){padding:0!important;list-style:none}.raw h2{padding-inline:0}.raw table{width:100%;border-collapse:collapse;font-size:14px}.raw :is(td,th){text-align:left;padding:5px 0;font-weight:500}.raw th{color:var(--j-muted)}.raw a{color:var(--j-link)}.raw a:hover{text-decoration:underline}
.score-line{position:relative;overflow:hidden;min-width:84px;height:22px!important;box-sizing:border-box;background:var(--j-raised);border:1px solid var(--j-line);border-radius:var(--j-pill)}.score-fill{position:absolute;inset:0 auto 0 0;height:auto!important;background:color-mix(in srgb,var(--j-ok) 38%,transparent)!important}.score-text{position:relative;top:0!important;display:block;width:auto!important;font-size:13px;line-height:20px;text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums}
.sewn{container-type:inline-size;padding:18px 20px 16px}.sewn h2{padding:0 0 6px}
.stitch{display:grid;gap:12px}.total{display:flex;align-items:baseline;gap:9px}.total b{font:700 54px/1 var(--j-head);font-variant-numeric:tabular-nums}.total span{font-size:17px;color:var(--j-muted)}
.parts{display:flex;gap:3px;height:12px}.parts i{min-width:4px;border-radius:calc(var(--j-radius)*.2);background:linear-gradient(var(--j-warn) 0 0) 0/calc(var(--v)*100%) 100% no-repeat var(--j-hover);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--j-line) 70%,transparent)}.parts [data-full]{background-image:linear-gradient(var(--j-ok) 0 0)}
.card .subs{display:grid;max-height:none;overflow:visible;margin-inline:-10px}.app .card .subs li>*{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:0 12px;padding:6px 10px;font-family:inherit;font-variant-numeric:tabular-nums}.subs .no{font-weight:600;white-space:nowrap}.subs .pts b{font-weight:700;color:var(--j-warn)}.subs [data-full] .pts b{color:var(--j-ok)}.subs [data-none] .pts b{color:var(--j-muted)}.subs .pts{color:var(--j-muted)}.subs .src{grid-column:1/-1;font-size:13px;color:var(--j-muted)}.subs a .src{color:var(--j-link)}.subs a:hover .src{text-decoration:underline}
.state{display:grid;gap:7px;font-size:13px;color:var(--j-muted)}.state[data-busy]>span:first-child{color:var(--j-text)}.state[data-busy]>span:first-child::after{content:'…'}.acts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px}.state a{color:var(--j-link);text-decoration:underline;text-underline-offset:3px}
@container (min-width:560px){.stitch{grid-template-columns:auto minmax(0,1fr);gap:12px 28px}.stitch .total{flex-direction:column;gap:2px;grid-row:1/4}.stitch .total b{font-size:72px}.stitch .parts{align-self:end}.card .subs{grid-template-columns:repeat(auto-fit,minmax(168px,1fr));column-gap:14px}.stitch>*{grid-column:2}.stitch .total{grid-column:1}}
.index li>a{flex-wrap:wrap;gap:4px 10px}.index li span:first-child{flex:1}
.meter{display:inline-flex;align-items:center;gap:9px;font-size:13px;color:var(--j-muted);font-variant-numeric:tabular-nums}
.meter b{font-weight:600}.meter i{width:74px;height:5px;border-radius:3px;background:linear-gradient(var(--j-ok) 0 0) 0/calc(var(--v)*100%) 100% no-repeat var(--j-hover)}
.index .meter:not(.count){flex:1 0 100%}.index .meter i{flex:1}

.tools{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:22px}
.find{display:flex;align-items:center;gap:9px;height:44px;padding:0 14px;min-width:min(300px,100%);background:var(--j-solid);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.65);color:var(--j-muted)}
.find:focus-within{outline:2px solid var(--j-link);outline-offset:2px}.find input{flex:1;min-width:0;background:none;border:0;outline:0!important;color:var(--j-text)}.find input::placeholder{color:var(--j-muted);opacity:1}
.chips{display:flex;flex-wrap:wrap;gap:4px;padding:4px;background:var(--j-solid);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.65)}
.chips button{height:34px;padding:0 13px;background:none;border:0;border-radius:calc(var(--j-radius)*.45);font-weight:600;color:var(--j-muted);cursor:pointer}.chips button:hover{color:var(--j-text)}
.chips button[aria-pressed=true]{background:var(--j-hover);color:var(--j-text)}.chips i{font-style:normal;margin-left:7px;font-variant-numeric:tabular-nums}
.tools .btn{margin-left:auto;max-width:100%}.tools .btn span{overflow:hidden;text-overflow:ellipsis}

.board{display:grid;gap:18px}
.chapter{padding:22px 16px 16px;scroll-margin-top:74px}
.chapter header{display:flex;align-items:center;gap:14px;padding:0 12px 12px}.chapter h2{flex:1;font:700 23px/1.2 var(--j-head)}
.cn{display:none}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr));gap:1px 14px}
.tile{display:flex;align-items:center;gap:12px;min-height:42px;padding:6px 12px;border-radius:calc(var(--j-radius)*.55)}
.tile:hover{background:var(--j-hover)}
.tile .n{flex:none;width:24px;text-align:right;color:var(--j-muted);font-size:13px;font-variant-numeric:tabular-nums}
.tile .t{flex:1;min-width:0;font-weight:600;line-height:1.35}.tile .t small{display:block;font-size:13px;font-weight:500;color:var(--j-muted)}
.tile .s,.tile .lim{color:var(--j-muted);font-size:13px;font-variant-numeric:tabular-nums}
.tile .tags{margin:0}.tile .tags i{font-style:normal;font-size:13px;color:var(--j-muted)}
.tile .d{font-size:13px;font-weight:650}
.chapter:not(:only-child) .tile .d{width:15px;height:13px;overflow:hidden;text-indent:20px;white-space:nowrap;background:linear-gradient(currentColor 0 0) 0 100%/3px 5px,linear-gradient(var(--b,var(--j-line)) 0 0) 6px 100%/3px 9px,linear-gradient(var(--c,var(--j-line)) 0 0) 12px 100%/3px 13px;background-repeat:no-repeat}
li:is([data-diff=medium],[data-diff=hard])>.tile .d{--b:currentColor}li[data-diff=hard]>.tile .d{--c:currentColor}
li[data-state=done]>.tile .t{color:var(--j-muted)}
.one .tiles:not(.large){grid-template-columns:minmax(0,1fr)}.one .tile .t small{display:inline;margin-left:10px}
.one .tile .d{width:58px;text-align:right}.one .tile .s{width:62px;text-align:right}.one .tile .tags{width:110px}
.score{position:relative;width:92px;height:6px;border-radius:3px;background:linear-gradient(var(--j-ok) 0 0) 0/calc(var(--v,0)*100%) 100% no-repeat var(--j-hover)}.score b{position:absolute;right:calc(100% + 8px);top:50%;translate:0 -50%;font-size:13px}
.tiles.large{grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:10px}
.tile.big{min-height:84px;padding:12px 18px;gap:18px;background:var(--j-raised);border:1px solid var(--j-line)}.tile.big .n{width:auto;min-width:38px;text-align:center;font:700 40px/1 var(--j-head);color:var(--j-link)}.tile.big .t{font-size:17px}.tile.big{flex-wrap:wrap;align-content:center;gap:0 18px}.tile.big .t{flex:1 0 60%;max-width:calc(100% - 56px)}.tile.big .n+.t{flex-basis:calc(100% - 90px)}.tile.big .lim{margin-left:56px;flex:1;white-space:nowrap}.tile.big:hover{background:var(--j-hover)}
.none{padding:34px;text-align:center}
.extra{display:flex;flex-wrap:wrap;gap:6px 22px;padding:0 12px;font-weight:600}.extra a:hover{text-decoration:underline}

.pager{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.pager a{display:flex;align-items:center;gap:16px;min-height:74px;padding:12px 22px;font:700 18px/1.25 var(--j-head);background:var(--j-solid);border:1px solid var(--j-line);border-radius:var(--j-radius)}
.pager a:hover{background:linear-gradient(var(--j-hover) 0 0) var(--j-solid)}.pager small{display:block;font:600 13px/1.5 var(--j-font);color:var(--j-muted)}.pager .next{justify-content:flex-end;text-align:right}
.foot{margin-top:auto;background:var(--j-solid);border-top:1px solid var(--j-line);font-size:13px;color:var(--j-muted)}
.foot .wrap{display:flex;flex-wrap:wrap;gap:6px 22px;padding:18px 0}.foot span{margin-left:auto}.foot a:hover{color:var(--j-text)}

.over{position:relative;z-index:60;font:15px/1.5 var(--j-ui,var(--j-font));color:var(--j-text)}
.palette{position:fixed;inset:0;display:grid;justify-items:center;align-items:start;padding:14vh 16px 0;background:rgba(0,0,0,.55)}
.sheet2,.quickbox{background:var(--j-solid);border:1px solid var(--j-line);border-radius:var(--j-radius);box-shadow:0 30px 80px rgba(0,0,0,.5)}
.sheet2{width:min(640px,100%);overflow:hidden}
.sheet2 label{display:flex;align-items:center;gap:12px;padding:0 20px;height:62px;border-bottom:1px solid var(--j-line);color:var(--j-muted)}
.sheet2 input{flex:1;min-width:0;background:none;border:0;outline:0;font-size:19px;color:var(--j-text)}.sheet2 input::placeholder{color:var(--j-muted);opacity:1}
.sheet2 ul{padding:8px;max-height:56vh;overflow:auto}
.sheet2 li a{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:10px 14px;border-radius:calc(var(--j-radius)*.5)}.sheet2 li b{font-weight:600}.sheet2 li span{font-size:13px;color:var(--j-muted);text-align:right}
.sheet2 li[aria-selected=true] a,.sheet2 li a:hover{background:var(--j-hover)}.sheet2 .empty{padding:18px 14px;color:var(--j-muted)}
.quickbox{position:fixed;top:66px;right:max(16px,calc(50vw - 670px));width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 84px);overflow:auto;padding:18px}
.quickbox h2{font:700 16px/1.3 var(--j-head);margin:0 0 10px}.quickbox .opts+h2{margin-top:20px}
.opts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.opts button,.more{min-height:38px;padding:6px 8px;background:var(--j-raised);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.5);color:var(--j-text);cursor:pointer}
.opts button:hover,.more:hover{background:var(--j-hover)}.opts button[aria-pressed=true]{background:var(--j-accent);color:var(--j-accent-ink);border-color:transparent;font-weight:650}
.quickbox .row{display:grid;gap:6px;margin-top:20px}

/* the next contest, on AtCoder's front page */
.soon{grid-column:1/-1}.soon .clock{display:flex;align-items:baseline;gap:18px;font:700 clamp(46px,8vw,112px)/1 var(--j-head);font-variant-numeric:tabular-nums}
.soon .clock span{display:flex;align-items:baseline;gap:6px}.soon small{font:600 15px/1 var(--j-font);color:var(--j-muted)}

/* focus: one column */
.app[data-view=focus] .hero>.wrap,.app[data-view=focus] .stage{width:min(100% - 32px,920px)}
.app[data-view=focus][data-wide] .hero>.wrap,.app[data-view=focus][data-wide] .stage{width:min(100% - 32px,1340px)}
.app[data-view=focus] .title{font-size:clamp(28px,3vw,42px)}
/* split: statement left, code right, each with its own scroll */
@media(min-width:1020px){
.app[data-view=split][data-kind=problem]{height:100vh;min-height:0;overflow:hidden}
.app[data-view=split][data-kind=problem] .hero{padding:12px 0}.app[data-view=split][data-kind=problem] .title{font-size:28px}
.app[data-view=split][data-kind=problem] .kicker{margin-bottom:2px}.app[data-view=split][data-kind=problem] .facts{margin-top:6px;gap:4px 22px}
.app[data-view=split][data-kind=problem] .facts li{flex-direction:row;align-items:baseline;gap:7px}.app[data-view=split][data-kind=problem] .facts b{font-size:15px}
.app[data-view=split][data-kind=problem] .hero .wrap,.app[data-view=split][data-kind=problem] .stage{width:calc(100% - 32px);max-width:none}
.app[data-view=split][data-kind=problem] .stage{flex:1;min-height:0;gap:14px;padding-bottom:14px;align-items:stretch}
.app[data-view=split][data-kind=problem] .main{display:block;overflow:auto;border-radius:var(--j-radius)}
.app[data-view=split][data-kind=problem] .side{position:static;overflow:auto;align-content:start;border-radius:var(--j-radius)}
.app[data-view=split][data-kind=problem] :is(.foot,.pager){display:none}.app[data-view=split][data-kind=problem] .card ul{max-height:none}
.app[data-view=split][data-kind=problem][data-form] .work{max-width:none;overflow:visible;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px}
.app[data-view=split][data-kind=problem][data-form] ::slotted(*){min-height:0}
}
@media(max-width:1080px){.stage{grid-template-columns:minmax(0,1fr)}.side{position:static}.quick span,.quick kbd{display:none}}
@media(max-width:1000px){.nav>.wrap{flex-wrap:wrap;gap:0 20px;height:auto;min-height:58px;padding-block:6px}}
@media(max-width:760px){.app[data-theme] .nav{position:relative}.links{flex-wrap:wrap;gap:0 18px}.tail{gap:14px}.soon .clock{flex-wrap:wrap;gap:4px 14px;font-size:clamp(34px,11vw,60px)}.hero>.wrap{grid-template-columns:minmax(0,1fr)}.do{justify-content:flex-start}.pager{grid-template-columns:1fr}.pager span:empty{display:none}.facts{gap:10px 22px}.app[data-theme] .tile .s,.one .tile .tags{display:none}}
`;

  const anime = `
.app[data-theme=anime] .frost{display:block;position:fixed;inset:-2.5%;background:linear-gradient(var(--j-surface) 0 0),var(--soft) var(--pos,50% 50%)/cover;translate:var(--px,0) var(--py,0)}
.app[data-theme=anime] .glass{clip-path:inset(var(--trim,0) round var(--j-radius));box-shadow:none}
.app[data-theme=anime] .glass::after{background:none;border-top-color:rgba(255,255,255,.3)}
.app[data-theme=anime][data-light] .glass{clip-path:none;background:var(--j-solid)}.app[data-theme=anime][data-light] .frost{display:none}
.app[data-theme=anime] .nav::before{content:'';position:absolute;inset:0;background:var(--j-solid);opacity:0;transition:opacity .25s}
.app[data-theme=anime][data-scrolled] .nav::before{opacity:.96}
.app[data-theme=anime] :is(.links a,.tail>a,.menu>summary,.tabs a,.facts span,.kicker .pos,.crumb){color:var(--j-text)}
.app[data-theme=anime] :is(.nav:not(.x),.hero){text-shadow:0 0 2px rgba(0,0,0,.7),0 1px 6px rgba(0,0,0,.55),0 1px 18px rgba(0,0,0,.6)}
.app[data-theme=anime] :is(.btn,.find,.chips,.quick,.gear,.lang,.drop){text-shadow:none}
.app[data-theme=anime] :is(.quick,.gear,.btn:not(.go)){background:var(--j-solid);color:var(--j-text)}
.app[data-theme=anime] .lang button{background:var(--j-solid)}.app[data-theme=anime] .lang button[aria-pressed=true]{background:color-mix(in srgb,var(--j-text) 22%,var(--j-solid))}
.app[data-theme=anime] :is(.alias,.tags li){color:var(--j-text)}.app[data-theme=anime] .tile .tags li{color:inherit}
.app[data-theme=anime] .title{font-weight:800;font-size:clamp(36px,5.3vw,82px);line-height:1.08;text-shadow:0 0 3px rgba(0,0,0,.55),0 2px 12px rgba(0,0,0,.4),0 2px 36px rgba(0,0,0,.6)}
.app[data-theme=anime][data-kind=sheet] .title{font-size:clamp(32px,3.8vw,56px)}
.app[data-theme=anime] .tabs{width:fit-content;max-width:100%;gap:2px;padding:4px;background:var(--j-solid);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.65);text-shadow:none}
.app[data-theme=anime] .tabs a{padding:6px 14px;border-radius:calc(var(--j-radius)*.45)}.app[data-theme=anime] .tabs a:hover{background:var(--j-raised)}.app[data-theme=anime] .tabs [aria-current]{background:var(--j-hover)}.app[data-theme=anime] .tabs [aria-current]::after{display:none}
.app[data-theme=anime] .soon small{color:var(--j-text)}
.app[data-theme=anime] .kicker .set{font-size:17px}
.app[data-theme=anime] .where[lang=ja]{font:800 19px/1 var(--j-jp)}
.app[data-theme=anime] .btn.go{box-shadow:0 10px 30px color-mix(in srgb,var(--j-accent) 45%,transparent)}
.app[data-theme=anime] .extra{text-shadow:0 1px 8px #000}
.scene[data-theme=anime]>.veil{background:linear-gradient(color-mix(in srgb,var(--j-bg) 66%,transparent),color-mix(in srgb,var(--j-bg) 52%,transparent) 58px,transparent 160px,transparent 72%,color-mix(in srgb,var(--j-bg) 50%,transparent))}
.scene[data-theme=anime]>.veil::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 84% 76% at 4% 22%,color-mix(in srgb,var(--j-bg) var(--j-shade,60%),transparent) 46%,color-mix(in srgb,var(--j-bg) calc(var(--j-shade,60%)*.6),transparent) 72%,transparent)}
.app[data-theme=anime] .facts b{font:800 23px/1.2 var(--j-head);font-variant-numeric:lining-nums}
.app[data-theme=arcade][data-kind] .title[data-long='1']{font-size:clamp(17px,2vw,28px)}.app[data-theme=arcade][data-kind] .title[data-long='2']{font-size:clamp(15px,1.6vw,22px)}
@media(min-width:1200px){
.app[data-theme=anime]:not([data-view=split][data-kind=problem]) .plate:has(.where[lang=ja]){padding-left:62px}
.app[data-theme=anime]:not([data-view=split][data-kind=problem]) .where[lang=ja]{position:absolute;left:0;top:4px;writing-mode:vertical-rl;text-orientation:upright;letter-spacing:.34em;font-size:24px;padding-left:15px;background:linear-gradient(currentColor 0 0) 0 0/1px 100% no-repeat}}
`;

  const woodblock = `
.scene[data-theme=woodblock]>.veil{background:linear-gradient(rgba(233,222,192,0) 46vh,rgba(228,215,182,.88) 92vh)}
.app[data-theme=woodblock] .glass::after{background:${noise('.018 .5', '.11')},var(--j-surface);border:1.5px solid var(--j-text);box-shadow:inset 0 0 0 5px var(--j-surface),inset 0 0 0 6px var(--j-line)}
.app[data-theme=woodblock] .nav{background:#1b3c6e;color:#f7edd6;--j-text:#fff7e4;--j-muted:#d3d9e2;--j-raised:transparent;--j-hover:rgba(255,255,255,.12);--j-line:rgba(255,247,228,.4);--j-accent:#e8604c}
.app[data-theme=woodblock] .nav::after{content:'';position:absolute;inset:100% 0 auto;height:9px;background:linear-gradient(90deg,#1b3c6e calc(100% - 3px),transparent 0) 50% 0/calc(100%/9) 100%}
.app[data-theme=woodblock] .drop{--j-text:#1f2430;--j-hover:#dfd0ab;color:#1f2430}
.app[data-theme=woodblock] .hero{padding-top:clamp(40px,8vh,84px)}
.app[data-theme=woodblock] :is(.plate,.soon){justify-self:start;padding:24px 34px 22px 30px;background:${noise('.018 .5', '.11')},#f6eed8;border:1.5px solid #1f2430;box-shadow:inset 0 0 0 5px #f6eed8,inset 0 0 0 6px #1f2430,0 12px 30px rgba(30,22,8,.35)}
.app[data-theme=woodblock] .plate:has(.where[lang=ja]){padding-left:96px}
.app[data-theme=woodblock] .where[lang=ja]{position:absolute;left:24px;top:-16px;padding:16px 9px 14px;writing-mode:vertical-rl;text-orientation:upright;letter-spacing:.2em;font:800 24px/1 var(--j-jp);color:#fff3da;background:#b02a1c}
.app[data-theme=woodblock] .lang{border-color:#1f2430}.app[data-theme=woodblock] .lang button[aria-pressed=true]{background:#1c4076;color:#fff6e2}
.app[data-theme=woodblock] .title{font-weight:400;font-size:clamp(34px,4.4vw,66px)}
.app[data-theme=woodblock] .tabs{justify-self:start;padding:4px 22px;background:#f6eed8;border:1.5px solid #1f2430}
.app[data-theme=woodblock] .tabs [aria-current]::after{height:3px}
.app[data-theme=woodblock] :is(.pager a,.find,.chips){background:#f6eed8;border:1.5px solid #1f2430}
.app[data-theme=woodblock] .btn{border:1.5px solid #1f2430;background:#f6eed8}.app[data-theme=woodblock] .btn.go{background:#b02a1c;color:#fff6e2;border-color:#1f2430}
.app[data-theme=woodblock] .tile.big{background:transparent}
.app[data-theme=woodblock] .extra{justify-self:start;padding:10px 20px;background:#f6eed8}
`;

  const manga = `
.scene[data-theme=manga]>:is(.art,.soft){display:none}
.scene[data-theme=manga]{background:radial-gradient(#15131a 1px,transparent 1.3px) 0 0/7px 7px,#f3f0e9}
.scene[data-theme=manga]>.veil{background:linear-gradient(90deg,transparent,#f3f0e9 16%,#f3f0e9 84%,transparent)}
.app[data-theme=manga] .glass::after{border:4px solid var(--j-line)}
.app[data-theme=manga] .nav{background:#15131a;--j-text:#fff;--j-muted:#d8d4e0;--j-raised:transparent;--j-hover:rgba(255,255,255,.16);--j-line:rgba(255,255,255,.45);color:#fff}
.app[data-theme=manga] .drop{--j-text:#15131a;--j-hover:#e6e0d2;color:#15131a;border:3px solid #15131a}
.app[data-theme=manga] .brand{font-size:27px;letter-spacing:.03em}
.app[data-theme=manga] .links a[aria-current]{color:#15131a;background:#fff;padding:5px 12px;margin:3px -12px}.app[data-theme=manga] .links a[aria-current]::after{display:none}
.app[data-theme=manga] .hero{padding:20px 0 16px}
.app[data-theme=manga] .hero>.wrap{position:relative;padding:34px 34px 20px;isolation:isolate;border:4px solid #15131a;background:#fff;overflow:hidden}
.app[data-theme=manga] .hero>.wrap::before{content:'';position:absolute;inset:0;z-index:-2;background:var(--art) var(--pos,50% 40%)/cover;filter:grayscale(1) contrast(1.75) brightness(1.22)}
.app[data-theme=manga] .hero>.wrap::after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(circle,#000 28%,transparent 31%) 0 0/4px 4px;mix-blend-mode:soft-light;opacity:.75}
.app[data-theme=manga] .hero{position:relative}
.app[data-theme=manga][data-diff=hard] .hero>.wrap::after{background:repeating-conic-gradient(from 3deg at 78% 46%,rgba(0,0,0,.92) 0 .5deg,transparent .5deg 2.3deg,rgba(0,0,0,.8) 2.3deg 2.5deg,transparent 2.5deg 5.1deg);mask:radial-gradient(ellipse 38% 60% at 78% 46%,transparent 60%,#000 100%);mix-blend-mode:normal;opacity:.9}
.app[data-theme=manga] .title{display:inline-block;font-weight:400;font-size:clamp(46px,6.6vw,104px);line-height:.98;text-transform:uppercase;rotate:-1.6deg;color:#fff;-webkit-text-stroke:12px #15131a;paint-order:stroke fill;padding:6px 10px;margin-left:-8px}
.app[data-theme=manga][data-kind=sheet] .title{font-size:clamp(38px,4.6vw,66px)}
.app[data-theme=manga] :is(.kicker>*,.facts li,.tags li){padding:4px 12px;background:#fff;border:3px solid #15131a;color:#15131a}
.app[data-theme=manga] .soon .clock{color:#fff;-webkit-text-stroke:12px #15131a;paint-order:stroke fill}.app[data-theme=manga] .soon small{padding:5px 8px;background:#fff;border:3px solid #15131a;color:#15131a;-webkit-text-stroke:0}
.app[data-theme=manga] .kicker{gap:8px;margin-bottom:10px}.app[data-theme=manga] .where{background:#d4152f!important;color:#fff!important}
.app[data-theme=manga] .facts{gap:8px;margin-top:14px}.app[data-theme=manga] .facts li{flex-direction:row-reverse;align-items:baseline;gap:9px}.app[data-theme=manga] .facts span{color:#57525f}
.app[data-theme=manga] .tags li+li::before{content:''}.app[data-theme=manga] .alias{width:fit-content;margin:12px 0 0;padding:6px 14px 3px;font-size:25px;text-transform:uppercase;background:#fff;border:3px solid #15131a;color:#15131a}
.app[data-theme=manga] .lang button{height:38px}.app[data-theme=manga] .lang button[aria-pressed=true]{background:#15131a;color:#fff}
.app[data-theme=manga] .btn,.app[data-theme=manga] .lang{border:3px solid #15131a;background:#fff}.app[data-theme=manga] .btn.go{background:#d4152f;color:#fff}
.app[data-theme=manga] .tabs{gap:8px;margin-top:4px}.app[data-theme=manga] .tabs a{padding:5px 14px;background:#fff;border:3px solid #15131a;color:#15131a}.app[data-theme=manga] .tabs [aria-current]{background:#15131a;color:#fff}.app[data-theme=manga] .tabs [aria-current]::after{display:none}
.app[data-theme=manga] :is(.pager a,.find,.chips,.tile.big){border:4px solid #15131a}.app[data-theme=manga] .chips button[aria-pressed=true]{background:#15131a;color:#fff}
.app[data-theme=manga] :is(.chapter h2,.card h2,.pager a){font-weight:400;font-size:26px;letter-spacing:.02em}.app[data-theme=manga] .card h2{font-size:21px}
.app[data-theme=manga] :is(.meter i,.score){border-radius:0;height:8px;border:2px solid #15131a}
.app[data-theme=manga] .extra a{text-decoration:underline}
`;

  const px = (c, o = 4) => `box-shadow:0 -${o}px 0 ${c},0 ${o}px 0 ${c},-${o}px 0 0 ${c},${o}px 0 0 ${c}`;
  const arcade = `
.app[data-theme=arcade]{font-size:20px;line-height:1.35}.app[data-theme=arcade] :is(.work,.open){font-size:16px;line-height:1.55} /* 20px is for the pixel letters only */
.scene[data-theme=arcade]>.art{image-rendering:pixelated}
.scene[data-theme=arcade]>.veil{background:repeating-linear-gradient(rgba(6,4,22,.3) 0 2px,transparent 2px 4px),linear-gradient(rgba(13,11,33,.62),rgba(13,11,33,.12) 34%,rgba(13,11,33,.78))}
.app[data-theme=arcade] .glass{box-shadow:none}
.app[data-theme=arcade] .glass::after{border:0;inset:4px;${px('#8d84e8')}}
.app[data-theme=arcade] .nav{background:#0d0b21;border-bottom:4px solid #5a52a8}
.app[data-theme=arcade] .brand{font-size:16px;color:var(--j-accent)}
.app[data-theme=arcade] .links a[aria-current]::before{content:'▶ ';font-size:14px;color:var(--j-accent)}.app[data-theme=arcade] :is(.links,.tabs) a[aria-current]::after{display:none}
.app[data-theme=arcade] :is(.kicker,.tags,.facts,.tabs,.crumb,.extra){text-shadow:2px 2px 0 #0d0b21}
.app[data-theme=arcade] :is(.facts span,.tabs a,.crumb){color:#d6d1ff}
.app[data-theme=arcade] .where{font:400 13px/1.6 var(--j-head);color:#0d0b21;background:var(--j-accent);padding:4px 10px;text-shadow:none}
.app[data-theme=arcade] .title{font-weight:400;font-size:clamp(20px,2.7vw,38px);line-height:1.45;color:#fff;text-shadow:4px 4px 0 #6a3fd0,8px 8px 0 #0d0b21}
.app[data-theme=arcade][data-kind=sheet] .title{font-size:clamp(18px,2vw,28px)}
.app[data-theme=arcade] .lang button[lang]:not([lang=en]){font:600 16px/1 var(--j-font)}
.app[data-theme=arcade] .alias{margin-top:14px;font:400 23px/1.3 var(--j-ui);color:#fff;text-shadow:2px 2px 0 #0d0b21}
.app[data-theme=arcade] .facts{gap:12px 34px}.app[data-theme=arcade] .facts li{flex-direction:column-reverse}.app[data-theme=arcade] .facts b{font-size:26px;font-weight:400;line-height:1.1}.app[data-theme=arcade] .facts span{font-size:17px}
.app[data-theme=arcade] .facts [data-k=success] b{display:flex;align-items:center;gap:10px}
.app[data-theme=arcade] .facts [data-k=success] b::before{content:'';width:120px;height:14px;border:2px solid #fff;background:linear-gradient(var(--j-ok) 0 0) 0/calc(var(--v)*100%) 100% no-repeat #0d0b21}
.app[data-theme=arcade] .tabs [aria-current]{color:var(--j-accent)}.app[data-theme=arcade] .tabs [aria-current]::before{content:'▶ ';font-size:14px}
.app[data-theme=arcade] :is(.btn,.find,.chips,.lang,.quick,.gear,.drop){border:0;margin:4px;background:var(--j-solid);${px('#8d84e8', 3)}}
.app[data-theme=arcade] .btn.go{background:var(--j-accent);${px('#fff2b8', 3)}}.app[data-theme=arcade] .btn{height:42px}
.app[data-theme=arcade] :is(.chapter h2,.card h2,.pager a){font-weight:400;font-size:15px;line-height:1.6}.app[data-theme=arcade] .card h2{font-size:12px}
.app[data-theme=arcade] :is(.card .n,.card h2 small,.tile .n,.tile .s,.tile .d,.tile .lim,.tile .tags i,.tile small,.meter,.pager small,kbd,.foot,.foot *){font-family:var(--j-ui)!important;font-size:18px!important}
.app[data-theme=arcade] :is(.subs .src,.state,.state *,.total span){font-size:18px;line-height:1.1}.app[data-theme=arcade] .tile .t{font-weight:400}.app[data-theme=arcade] .tile:hover .n,.app[data-theme=arcade] .card li>a:hover .n{color:transparent;background:linear-gradient(var(--j-accent) 0 0) 60% 50%/9px 9px no-repeat}
.app[data-theme=arcade] .pager a{border:0;margin:4px;${px('#8d84e8')}}.app[data-theme=arcade] :is(.meter i,.score){border-radius:0;height:10px;border:2px solid #b4aee4}
.app[data-theme=arcade] .tile.big{border:0;background:var(--j-raised)}.app[data-theme=arcade] .tile.big .n{font-size:26px}
.app[data-theme=arcade] .soon .clock{font-size:clamp(26px,4.4vw,60px)}
.app[data-theme=arcade] .st .ico{shape-rendering:crispEdges}
`;

  const news = `
.scene[data-theme=news]{background:${noise('.8', '.17')},${noise('.012', '.075')},#f0e9d9}
.app[data-theme=news] .glass{display:none}
.app[data-theme=news] .nav{position:static}
.app[data-theme=news] .nav>.wrap{flex-wrap:wrap;height:auto;gap:0 26px;padding-top:16px;border-bottom:1px solid #2a231a}
.app[data-theme=news] .nav>.wrap::after{content:attr(data-date);order:1;flex:1 0 100%;padding:7px 0;margin-top:10px;text-align:center;font:italic 400 15px/1.3 var(--j-read);border-block:3px double #2a231a}
.app[data-theme=news] .brand{flex:1 0 100%;justify-content:center;font:700 clamp(38px,6vw,78px)/1 "JST Masthead",serif}.app[data-theme=news] .brand b{font-weight:700}
.app[data-theme=news] .brand b::before{content:'The '}.app[data-theme=news] .brand b::after{content:' Times'}
.app[data-theme=news] :is(.links,.tail){order:2;padding:5px 0}
.app[data-theme=news] :is(.quick,.gear){background:none;border:0;padding:0 4px}
.app[data-theme=news] .hero{padding:26px 0 0}
.app[data-theme=news] .hero>.wrap{gap:14px 30px;align-items:center}
.app[data-theme=news] .plate{grid-column:1/-1;text-align:center}
.app[data-theme=news] .kicker{justify-content:center;font:italic 400 18px/1.3 var(--j-read)}
.app[data-theme=news] .title{font-weight:900;font-size:clamp(40px,6.4vw,96px);line-height:1;letter-spacing:-.012em}
.app[data-theme=news][data-kind=sheet] .title{font-size:clamp(34px,4.4vw,62px)}
.app[data-theme=news] .alias{font:italic 400 24px/1.3 var(--j-read);color:var(--j-text)}.app[data-theme=news] .lang button{height:36px}.app[data-theme=news] .lang button[aria-pressed=true]{background:#1d1812;color:#f6efdf}
.app[data-theme=news] .facts{justify-content:center;gap:0;margin-top:18px}.app[data-theme=news] .facts li{flex-direction:row-reverse;gap:7px;padding:0 18px;font:400 16px/1.4 var(--j-read)}.app[data-theme=news] .facts li+li{border-left:1px solid #2a231a}.app[data-theme=news] .facts :is(b,span){font-size:16px}.app[data-theme=news] .plate .tags{justify-content:center}
@media(min-width:761px){.app[data-theme=news] .do{grid-column:2;grid-row:2}.app[data-theme=news] .tabs{grid-column:1;grid-row:2}}@media(max-width:760px){.app[data-theme=news] .do{justify-content:center}.app[data-theme=news] .facts{gap:6px 0}.app[data-theme=news] .facts li+li{border-left:0}}
.app[data-theme=news] .hero>.wrap{padding-bottom:12px;border-bottom:1px solid #2a231a}
.app[data-theme=news] .btn{height:38px;background:none;border:1px solid #2a231a}.app[data-theme=news] .btn.go{background:#1d1812}
.app[data-theme=news] .stage{gap:0;padding-top:0}
.app[data-theme=news] .work{padding:26px 34px 26px 0}.app[data-theme=news] .solo .work{padding-inline:0}.app[data-theme=news][data-kind=problem]:not([data-pdf]) .work{margin:0;max-width:860px}
.app[data-theme=news] .side{padding:26px 0 0 24px;border-left:1px solid #2a231a;min-height:60vh;align-content:start;position:static}
.app[data-theme=news] .card{padding:0 0 18px;border-bottom:1px solid #2a231a}.app[data-theme=news] .card:last-child{border:0}.app[data-theme=news] .card h2{padding:0 0 8px;font-weight:900;font-size:21px}
.app[data-theme=news] .card .subs{margin-inline:0}.app[data-theme=news] .card .subs li>*{padding-inline:0}.app[data-theme=news] .main .sewn{padding-top:20px}.app[data-theme=news] .card ul{max-height:none}.app[data-theme=news] .card li>a{padding:5px 6px 5px 0;font-family:var(--j-read)}
.app[data-theme=news] .card [aria-current]{background:none;color:inherit!important;font-weight:700;text-decoration:underline;text-underline-offset:4px}
.app[data-theme=news] .board{gap:0;padding:8px 26px 0 0}.app[data-theme=news] .solo .board{padding-right:0}
.app[data-theme=news] .chapter{padding:20px 0 22px;border-bottom:1px solid #2a231a}.app[data-theme=news] .chapter header{padding:0 0 8px}.app[data-theme=news] .chapter h2{font-weight:900;font-size:30px}
.app[data-theme=news] .tile{padding:4px 6px 4px 0;font-family:var(--j-read)}
.app[data-theme=news] :is(.find,.chips){background:none;border:0;border-bottom:1px solid #2a231a}.app[data-theme=news] .tools{justify-content:center;margin-top:18px}
.app[data-theme=news] .chips button[aria-pressed=true]{background:#1d1812;color:#f6efdf}
.app[data-theme=news] .pager{padding:0 34px 0 0;gap:0}.app[data-theme=news] .pager a{background:none;border:0;border-top:3px double #2a231a;font-weight:900;font-size:22px;padding-inline:0}
.app[data-theme=news] .foot{background:none}.app[data-theme=news] .tile.big{background:none;padding:12px 18px}
.app[data-theme=news] .soon .clock{justify-content:center;font-weight:900}
`;

  const race = `
.scene[data-theme=race]>.veil{background:linear-gradient(90deg,rgba(10,11,14,.55),transparent 55%),linear-gradient(transparent 50%,rgba(10,11,14,.8))}
.app[data-theme=race] .nav{background:#0a0b0e;border-top:4px solid #e10b1c}
.app[data-theme=race] .brand{font:800 27px/1 var(--j-head);text-transform:uppercase}
.app[data-theme=race] .links a[aria-current]::after{height:3px;transform:skewX(-20deg)}
.app[data-theme=race] .glass::after{border:0;border-top:3px solid #e10b1c;border-radius:0 0 var(--j-radius) var(--j-radius)}
.app[data-theme=race] .kicker{gap:0;margin-bottom:0;align-items:stretch;font:800 20px/1 var(--j-head);text-transform:uppercase}
.app[data-theme=race] .kicker>*{display:flex;align-items:center;padding:8px 20px 8px 18px;background:#0a0b0e;color:#fff;clip-path:polygon(9px 0,100% 0,calc(100% - 9px) 100%,0 100%);margin-right:-6px}.app[data-theme=race] .kicker .where{background:#fff;color:#0a0b0e}
.app[data-theme=race] .title{display:table;font-weight:800;font-size:clamp(40px,5.8vw,90px);line-height:.98;text-transform:uppercase;letter-spacing:-.005em;padding:10px 46px 12px 24px;background:linear-gradient(100deg,#e10b1c,#a30613);clip-path:polygon(14px 0,100% 0,calc(100% - 26px) 100%,0 100%)}
.app[data-theme=race][data-kind=sheet] .title{font-size:clamp(34px,4vw,58px)}
.app[data-theme=race] .alias{margin:13px 0 0 4px;font-size:27px;line-height:1.1;text-transform:uppercase;color:var(--j-text)}
.app[data-theme=race] .facts{gap:3px;margin-top:10px}.app[data-theme=race] .facts li{padding:8px 24px 8px 20px;background:#0a0b0e;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);margin-right:-5px}
.app[data-theme=race] .facts b{font:800 26px/1 var(--j-head)}.app[data-theme=race] .facts [data-k=success] b{color:#d38bff}
.app[data-theme=race] .tabs{justify-self:start;padding:2px 18px;background:#0a0b0e}
.app[data-theme=race] .btn{font:800 21px/1 var(--j-head);text-transform:uppercase;background:#0a0b0e}.app[data-theme=race] .btn.go{background:#e10b1c}
.app[data-theme=race] :is(.chapter h2,.card h2,.pager a){font:800 27px/1.05 var(--j-head);text-transform:uppercase}.app[data-theme=race] .card h2{font-size:23px}
.app[data-theme=race] .card{padding:14px 0 6px}.app[data-theme=race] .card h2{padding-inline:16px}.app[data-theme=race] .card.raw{padding-inline:16px}.app[data-theme=race] .card.raw h2{padding-inline:0}.app[data-theme=race] .sewn{padding:14px 16px}.app[data-theme=race] .sewn h2{padding-inline:0}
.app[data-theme=race] .set li>a{padding:0 14px 0 0;min-height:34px;border-radius:0;border-top:1px solid #23262e}
.app[data-theme=race] .set .n{align-self:stretch;display:grid;place-items:center;width:38px;font:800 19px/1 var(--j-head);color:#0a0b0e;background:#fff}
.app[data-theme=race] .set [aria-current] .n{background:#ffd93b;color:#0a0b0e}
.app[data-theme=race] .tile .n{width:34px;height:28px;display:grid;place-items:center;font:800 18px/1 var(--j-head);color:#fff;background:#2a2e38}.app[data-theme=race] li[data-state=done]>.tile .n{background:var(--j-ok);color:#0a0b0e}
.app[data-theme=race] .tile.big .n{width:62px;height:62px;font-size:40px;background:#fff;color:#0a0b0e}.app[data-theme=race] .tile.big .lim{margin-left:80px}
.app[data-theme=race] .soon .clock{font-weight:800}
`;

  const blueprint = `
.scene[data-theme=blueprint]{background:linear-gradient(rgba(170,205,245,.2) 1px,transparent 1px) 0 -1px/120px 120px,linear-gradient(90deg,rgba(170,205,245,.2) 1px,transparent 1px) -1px 0/120px 120px,linear-gradient(rgba(170,205,245,.085) 1px,transparent 1px) 0 -1px/24px 24px,linear-gradient(90deg,rgba(170,205,245,.085) 1px,transparent 1px) -1px 0/24px 24px,radial-gradient(ellipse at 50% 0,#15508f,#0e3a6e 60%,#0b2f5b)}
.app[data-theme=blueprint] .nav{background:#0c3261;border-bottom:1.5px solid #dbe9fb}
.app[data-theme=blueprint] .brand{font-weight:700;font-size:18px}
.app[data-theme=blueprint] .glass::after{border:1.5px solid #cfe1f7}
.app[data-theme=blueprint] .glass::before{content:'';position:absolute;inset:-9px;z-index:1;pointer-events:none;background:linear-gradient(#cfe1f7 0 0) 0 9px/20px 1.5px,linear-gradient(#cfe1f7 0 0) 9px 0/1.5px 20px,linear-gradient(#cfe1f7 0 0) 100% 9px/20px 1.5px,linear-gradient(#cfe1f7 0 0) calc(100% - 9px) 0/1.5px 20px,linear-gradient(#cfe1f7 0 0) 0 calc(100% - 9px)/20px 1.5px,linear-gradient(#cfe1f7 0 0) 9px 100%/1.5px 20px,linear-gradient(#cfe1f7 0 0) 100% calc(100% - 9px)/20px 1.5px,linear-gradient(#cfe1f7 0 0) calc(100% - 9px) 100%/1.5px 20px;background-repeat:no-repeat}
.app[data-theme=blueprint] .hero>.wrap{gap:0;border:1.5px solid #cfe1f7;background:rgba(12,50,97,.9)}
.app[data-theme=blueprint] .hero{padding:26px 0 24px}
.app[data-theme=blueprint] .plate{padding:0}.app[data-theme=blueprint] .kicker{margin:0;padding:12px 22px 0;font:600 15px/1.4 var(--j-head);color:#b7cfec}
.app[data-theme=blueprint] .title{padding:6px 22px 16px;font-size:clamp(28px,3.7vw,54px);letter-spacing:-.02em}
.app[data-theme=blueprint] .plate .tags{padding:0 22px 14px;margin:0}.app[data-theme=blueprint] .alias{margin:-8px 0 0;padding:0 22px 16px;font-size:19px}
.app[data-theme=blueprint] .facts{gap:0;margin:0;border-top:1.5px solid #cfe1f7}.app[data-theme=blueprint] .facts li{flex:1 1 110px;flex-direction:column-reverse;padding:8px 22px;border-right:1px solid rgba(207,225,247,.6)}.app[data-theme=blueprint] .facts li:last-child{border:0}.app[data-theme=blueprint] .facts b{font:700 18px/1.3 var(--j-head)}
.app[data-theme=blueprint] .do{padding:16px 22px}.app[data-theme=blueprint] .tabs{padding:4px 22px;border-top:1.5px solid #cfe1f7}
.app[data-theme=blueprint] .tools{margin:0;padding:14px 22px;border-top:1.5px solid #cfe1f7}
.app[data-theme=blueprint] :is(.chapter h2,.card h2,.pager a){letter-spacing:-.01em;font-size:19px}.app[data-theme=blueprint] .card h2{font-size:15px}
.app[data-theme=blueprint] :is(.meter i,.score){border-radius:0;height:9px;border:1px solid #cfe1f7;background:repeating-linear-gradient(-45deg,#f0f6ff 0 1px,transparent 1px 4px) 0/calc(var(--v,0)*100%) 100% no-repeat}
.app[data-theme=blueprint] .tile.big{background:none;border:1.5px solid #cfe1f7}
.app[data-theme=blueprint] .soon{padding:22px}
`;

  const quiet = `
.scene[data-theme=midnight]{background:radial-gradient(ellipse 90% 60% at 50% -10%,#1b2338,transparent),#0c0e13}
.scene[data-theme=daylight]{background:#f4f5f2}
.app:is([data-theme=midnight],[data-theme=daylight]) .nav{background:var(--j-bg);border-bottom:1px solid var(--j-line)}
.app:is([data-theme=midnight],[data-theme=daylight]) .hero{padding:30px 0 18px}
.app:is([data-theme=midnight],[data-theme=daylight]) .title{font-size:clamp(28px,3.1vw,44px);letter-spacing:-.02em}
.app:is([data-theme=midnight],[data-theme=daylight]) .facts{margin-top:12px;gap:6px 26px}.app:is([data-theme=midnight],[data-theme=daylight]) .facts li{flex-direction:row-reverse;align-items:baseline;gap:7px}.app:is([data-theme=midnight],[data-theme=daylight]) .facts b{font-size:15px}
.app[data-theme=midnight] .glass{box-shadow:none}
`;
  // QOJ is an archive of thousands of numbered problems, so the number is the picture: huge, behind the title
  const qoj = `
.app[data-site=qoj] .mark{display:block;position:relative;width:.95em;height:.95em;border:.17em solid var(--j-accent);border-radius:50%}
.app[data-site=qoj] .mark::after{content:'';position:absolute;right:-.24em;bottom:-.16em;width:.46em;height:.17em;background:var(--j-accent);rotate:45deg}
.app[data-site=qoj] .hero,.app[data-site=dmoj] .hero{overflow:clip}.app[data-site=qoj] .hero>.wrap,.app[data-site=dmoj] .hero>.wrap{position:relative}
.ghost{position:absolute;right:0;top:50%;translate:0 -58%;z-index:-1;font:700 clamp(150px,23vw,330px)/.8 var(--j-head);letter-spacing:-.045em;font-variant-numeric:lining-nums tabular-nums;color:transparent;-webkit-text-stroke:2px color-mix(in srgb,var(--j-text) 30%,transparent);pointer-events:none;user-select:none;white-space:nowrap}
.ghost[data-long]{font-size:clamp(120px,18vw,262px)}
.app[data-theme=anime] .ghost{font-weight:800;-webkit-text-stroke:2px rgba(255,255,255,.4);text-shadow:none}
.app[data-theme=woodblock] .ghost{color:rgba(176,42,28,.2);-webkit-text-stroke:0;font-weight:400}
.app[data-theme=manga] .ghost{right:26px;color:#fff;-webkit-text-stroke:14px #15131a;paint-order:stroke fill;rotate:-5deg;font-size:clamp(120px,17vw,250px);font-weight:400}
.app[data-theme=arcade] .ghost{font-size:clamp(60px,10.5vw,150px);font-weight:400;letter-spacing:-.06em;color:rgba(255,207,63,.17);-webkit-text-stroke:0;text-shadow:8px 8px 0 rgba(13,11,33,.4)}
.app[data-theme=news] .ghost{left:50%;right:auto;top:-10px;translate:-50% 0;color:rgba(42,35,26,.085);-webkit-text-stroke:0;font-weight:900;font-size:clamp(150px,24vw,350px)}
.app[data-theme=race] .ghost{font-weight:800;color:rgba(255,255,255,.13);-webkit-text-stroke:0;transform:skewX(-6deg);font-size:clamp(170px,27vw,400px)}
.app[data-theme=blueprint] .hero>.wrap{background:none;isolation:isolate}.app[data-theme=blueprint] .hero>.wrap:has(.ghost)::before{content:'';position:absolute;inset:0;z-index:-2;background:rgba(12,50,97,.9)}.app:is([data-site=qoj],[data-site=dmoj])[data-theme=blueprint] .hero>.wrap:not(:has(.ghost)){background:rgba(12,50,97,.9)}
.app[data-theme=blueprint] .ghost{right:18px;top:8px;translate:none;font-size:clamp(90px,12vw,170px);-webkit-text-stroke:1.5px rgba(207,225,247,.5)}
.app:is([data-theme=midnight],[data-theme=daylight]) .ghost{font-size:clamp(130px,17vw,240px);color:color-mix(in srgb,var(--j-accent) 13%,transparent);-webkit-text-stroke:0}
.app:is([data-site=qoj],[data-site=dmoj]) .tile .n{width:auto;min-width:52px;font-weight:650}.app[data-site=qoj][data-theme=race] .tile .n{width:58px;min-width:0}
.app:is([data-site=qoj],[data-site=dmoj]) .one .tile .tags{display:flex;width:auto;max-width:38%;gap:6px}.app[data-site=qoj] .tile .tags i+i::before{content:''}
.tile .s.long{width:auto!important;white-space:nowrap}
.chips .capt{align-self:center;padding:0 4px 0 12px;font-size:13px;color:var(--j-muted)}.chips a{display:grid;place-items:center;height:34px;padding:0 13px;border-radius:calc(var(--j-radius)*.45);font-weight:600;color:var(--j-muted)}.chips a:hover{color:var(--j-text);background:var(--j-hover)}
.find kbd{flex:none;color:var(--j-muted)}
.lang a{display:grid;place-items:center;height:42px;padding:0 14px;background:var(--j-raised);color:var(--j-muted);font-weight:600}.lang a:hover{color:var(--j-text)}.app[data-theme=anime] .lang a{background:var(--j-solid)}.app[data-theme=manga] .lang a{height:38px}.app[data-theme=news] .lang a{height:36px;background:none}
.lang>*+*{border-left:1px solid var(--j-line)!important}
.app[data-kind=problem] .away .work{max-width:1100px}
@media(min-width:1020px){.app[data-view=split][data-kind=problem] .ghost{display:none}.app[data-view=split][data-kind=problem][data-theme=news] .ghost{display:block;font-size:120px;left:3%;top:-4px;translate:none}}
@media(min-width:761px){.app:is([data-site=qoj],[data-site=dmoj])[data-kind=problem][data-view=focus]:not([data-theme=news]) .hero>.wrap{grid-template-columns:minmax(0,1fr)}.app:is([data-site=qoj],[data-site=dmoj])[data-kind=problem][data-view=focus]:not([data-theme=news]) .hero>.wrap>*{grid-column:1}.app:is([data-site=qoj],[data-site=dmoj])[data-view=focus]:not([data-theme=news]) .do{justify-content:flex-start}.app[data-view=focus]:not([data-theme=news]) .ghost{top:0;translate:none;font-size:clamp(100px,15vw,200px)}.app[data-view=focus][data-theme=arcade] .ghost{font-size:92px}.app[data-view=focus][data-theme=manga] .ghost{top:18px;font-size:130px}.app[data-view=focus][data-theme=blueprint] .ghost{top:10px;font-size:88px}}
@media(max-width:760px){.ghost{top:0;translate:none;right:-8px;font-size:120px;opacity:.75}.ghost[data-long]{font-size:96px}.app[data-theme=manga] .ghost{top:12px;right:10px;font-size:88px;-webkit-text-stroke-width:9px}.app[data-theme=arcade] .ghost{font-size:52px}.app[data-theme=news] .ghost{font-size:150px}.app[data-theme=blueprint] .ghost{font-size:66px;top:8px;right:10px}.app[data-theme=race] .ghost{font-size:150px}.one .tile .s.long{display:none}.app[data-site=qoj] .one .tile .tags{display:none}}

.app[data-site=dmoj] .mark{display:block;width:.92em;height:.92em;background:var(--j-accent);clip-path:polygon(0 0,62% 0,100% 38%,100% 62%,62% 100%,0 100%,0 74%,52% 74%,72% 56%,72% 44%,52% 26%,28% 26%,28% 64%,0 64%)}
@media(min-width:1020px){.app[data-site=dmoj]:not([data-theme=news],[data-view=focus]) .ghost{right:clamp(180px,18vw,270px)}}
.about dl{margin:0;padding:0 10px;display:grid;gap:10px;font-size:15px}.about dt{font-size:13px;color:var(--j-muted)}.about dd{margin:-8px 0 0}.about dd:has(details){margin:0}.about dd ul{margin:4px 0 0;padding:0;list-style:none;max-height:none}.about dd li{display:flex;justify-content:space-between;gap:12px;padding:3px 0}.about dd a{display:inline;padding:0;color:var(--j-link)}.about dd a:hover{text-decoration:underline;background:none}
.about summary{cursor:pointer;font-weight:600;padding:6px 0;border-top:1px solid var(--j-line)}.about summary:hover{color:var(--j-link)}.about details p{margin:2px 0 8px;font-size:14px;line-height:1.55;color:var(--j-muted)}.about dl+ul{margin-top:12px;border-top:1px solid var(--j-line);padding-top:8px}
.app[data-theme=race] .about dl{padding:12px 8px 4px}.app[data-theme=news] .about dl{font-family:var(--j-read)}
.app[data-lead] .main{display:flex;flex-direction:column}.app[data-lead] .open,.app[data-lead] .open slot{display:contents}.app[data-lead] .extra{margin:0}
.foot select{font:600 13px/1 var(--j-font);color:var(--j-text);background:var(--j-code);border:1px solid var(--j-line);border-radius:calc(var(--j-radius)*.4);padding:6px 8px;margin-left:auto}
@media(max-width:760px){.app[data-site=dmoj] .one .tile .tags{display:none}.app[data-site=dmoj][data-theme=blueprint] .facts li{flex-basis:auto;min-width:max-content}}
`;
  return base + anime + woodblock + manga + arcade + news + race + blueprint + quiet + qoj;
})();
