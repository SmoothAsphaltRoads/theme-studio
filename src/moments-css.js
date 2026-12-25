// Styles for src/moments.js. They join the layout styles in the shadow root.
JST.css += (() => {
  const star = (n, inner) => 'polygon(' + Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, r = (i % 2 ? inner : 0.88 + 0.12 * Math.abs(Math.sin(i * 2.7))) * 50; return `${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%`; }).join(',') + ')';
  const px = (c, o = 4) => `box-shadow:0 -${o}px 0 ${c},0 ${o}px 0 ${c},-${o}px 0 0 ${c},${o}px 0 0 ${c}`;
  return `
.moment{position:fixed;inset:0;z-index:5;overflow:hidden;pointer-events:none;color:#fff}
.moment>.dim{position:absolute;inset:0;background:rgba(7,4,18,.76)}
.sparks{position:absolute;inset:0;width:100%;height:100%}

/* ----- opening titles ----- */
.bar{position:absolute;inset:0 0 auto;height:50.2%;background:#050409}.bar.low{inset:auto 0 0}
.flash{position:absolute;inset:0;background:#fff}
.speed{position:absolute;inset:-30%;background:repeating-conic-gradient(transparent 0 1.7deg,color-mix(in srgb,var(--j-accent) 65%,#fff) 1.7deg 2deg,transparent 2deg 4.4deg,#fff 4.4deg 4.55deg,transparent 4.55deg 6.1deg);mask:radial-gradient(ellipse 24% 17%,transparent 80%,#000 190%)}
.tag{position:absolute;inset:calc(50% + 17vh) 0 auto;display:flex;justify-content:center;align-items:baseline;gap:20px;font:600 18px/1 var(--j-font);text-shadow:0 1px 12px #000}.tag b{font:800 24px/1 var(--j-jp)}
.press,.sheet0,.ink{position:absolute;inset:0}.press{inset:-2.5%}.sheet0{background:#f1e5c6}
.ink{background-size:cover;mix-blend-mode:multiply}.ink.key{filter:grayscale(1) contrast(4.5) brightness(1.55)}.ink:not(.key){background-blend-mode:screen}
.focus{position:absolute;background:repeating-conic-gradient(from 2deg at 34% 50%,#15131a 0 .55deg,transparent .55deg 3deg,#15131a 3deg 3.25deg,transparent 3.25deg 5.3deg);mask:radial-gradient(ellipse 40% 74% at 34% 50%,transparent 70%,#000 110%)}
.sfx{position:absolute;display:flex;font:400 clamp(70px,9vw,132px)/1 "JST Kana Heavy",var(--j-head);color:#fff;-webkit-text-stroke:18px #15131a;paint-order:stroke fill;rotate:8deg}.sfx span:nth-child(even){margin-top:.16em}
.iris{position:absolute;left:50%;top:50%;translate:-50% -50%;border-radius:50%;box-shadow:0 0 0 300vmax #05040f}
.ready{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:26px;padding:0 6vw;text-align:center;font:400 clamp(18px,2.9vw,40px)/1.5 "JST Arcade",monospace}.ready b{font-weight:400;font-size:.68em;color:#ffcf3f}.ready i{font-style:normal;font-size:.5em;color:#6fe7ff}
.press0{position:absolute;inset:0;background:#191510}
.gantry{position:absolute;left:50%;top:0;display:flex;gap:14px;padding:30px 30px 24px;background:#0a0b0e;border:2px solid #333843;border-top:0;border-radius:0 0 16px 16px}
.gantry i{display:grid;gap:10px;padding:10px;background:#000;border-radius:14px}.gantry b{display:block;width:clamp(30px,4vw,54px);aspect-ratio:1;border-radius:50%;background:#2a0709}

/* ----- while the judge works ----- */
.judge{position:fixed;left:50%;bottom:26px;translate:-50% 0;z-index:4;display:flex;align-items:center;gap:16px;max-width:calc(100vw - 32px);padding:13px 24px;background:var(--j-solid);border:1px solid var(--j-line);border-radius:var(--j-radius);box-shadow:0 18px 50px rgba(0,0,0,.45);white-space:nowrap}
.judge b{font:800 21px/1 var(--j-jp)}.judge[data-theme=manga] b{font:400 22px/1 "JST Kana Heavy"}.judge[data-theme=woodblock] b{font:400 24px/1 "JST Brush"}.judge span{font-weight:600}.judge em{font-style:normal;font-weight:650;font-variant-numeric:tabular-nums}
.judge i{width:min(220px,24vw);height:7px;border-radius:4px;background:linear-gradient(var(--j-accent) 0 0) 0/calc(var(--judge,0)*100%) 100% no-repeat var(--j-hover);transition:background-size .3s}
.judge[data-blind] i{background:linear-gradient(90deg,transparent,var(--j-accent),transparent) 0/50% 100% no-repeat var(--j-hover);animation:seek 1.3s ease-in-out infinite alternate}@keyframes seek{from{background-position:-60% 0}to{background-position:160% 0}}
.judge[data-theme=arcade] i,.judge[data-theme=manga] i,.judge[data-theme=blueprint] i{border-radius:0;height:12px}.judge[data-theme=race]{border:0;border-top:3px solid #ffd93b}.judge[data-theme=arcade]{font-size:23px}
.scene[data-judging]:is([data-theme=anime],[data-theme=woodblock])>.art,.app[data-judging] .frost{filter:grayscale(calc(1 - var(--judge)));transition:filter .5s}

/* ----- verdicts ----- */
.cut .band,.cut .rule{position:absolute;left:0;right:0;top:0;bottom:0;margin:auto;height:52vh}.cut .rule{height:calc(52vh + 26px);background:var(--j-accent);clip-path:polygon(0 9%,100% 0,100% .7%,0 9.7%)}.cut .rule.low{clip-path:polygon(0 99.3%,100% 90.3%,100% 91%,0 100%)}
.cut.bad .rule{background:#9aa0b8;clip-path:polygon(0 27%,100% 24%,100% 24.4%,0 27.4%)}.cut.bad .rule.low{clip-path:polygon(0 75.6%,100% 72.6%,100% 73%,0 76%)}
.cut .view,.cut .shade{position:absolute;inset:0}.cut .view{background-size:cover;background-position:50% 42%}.cut .shade{background:radial-gradient(ellipse 60% 70%,rgba(9,4,24,.66),rgba(9,4,24,.16))}
.cut.bad .view{filter:grayscale(1) brightness(.4)}
.cut .word{position:absolute;inset:0 0 7vh;display:flex;align-items:center;justify-content:center;font:800 min(15vh,10vw)/1 var(--j-head);text-shadow:0 0 70px var(--j-accent),0 4px 34px rgba(0,0,0,.65)}.cut .word.ja{gap:.05em;font:800 min(27vh,17vw)/1 var(--j-jp)}
.cut.bad .word{font-size:min(9vh,8vw);inset:0 0 6vh;text-shadow:0 3px 24px #000}.cut.bad .word.ja{font-size:min(14vh,12vw)}
.cut .line{position:absolute;inset:calc(50% + 14vh) 0 auto;display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:4px 18px;font-size:20px;text-shadow:0 1px 12px #000}.cut .line b{font:800 31px/1.2 var(--j-head)}.cut.bad .line{inset:calc(50% + 6vh) 0 auto}.cut.bad .line b{font-size:24px}

.stamp>.dim{background:rgba(236,226,199,.8)}.stamp.bad>.dim{background:rgba(214,208,190,.82)}
.pair{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:clamp(20px,4vw,56px)}
.seal{writing-mode:vertical-rl;padding:.24em .2em;font:400 min(21vh,170px)/1 "JST Brush",var(--j-jp);letter-spacing:.02em;color:#fdf1d8;background:#b02a1c;border-radius:12px;outline:7px solid #b02a1c;outline-offset:7px;filter:drop-shadow(0 16px 26px rgba(40,20,8,.35))}
.seal.latin{writing-mode:horizontal-tb;font:400 min(12vh,84px)/1.1 var(--j-head);padding:.36em .5em}.stamp.bad .seal{background:#27375f;outline-color:#27375f}
.strip{display:grid;gap:4px;padding:26px 40px;color:#1f2430;background:#f6eed8;border:1.5px solid #1f2430;box-shadow:inset 0 0 0 5px #f6eed8,inset 0 0 0 6px #b7a57c,0 14px 34px rgba(40,20,8,.3);font:400 19px/1.5 var(--j-read)}.strip b{font:400 min(7vh,52px)/1.1 var(--j-head)}

.moment.page{color:#15131a}
.lines{position:absolute;inset:0;background:radial-gradient(ellipse 60% 60%,rgba(255,254,250,.95),rgba(255,254,250,.72)),#fffefa}.lines::after{content:'';position:absolute;inset:-20%;background:repeating-conic-gradient(from 1deg,#15131a 0 .75deg,transparent .75deg 3.1deg,#15131a 3.1deg 3.4deg,transparent 3.4deg 5.9deg);mask:radial-gradient(ellipse 34% 30%,transparent 78%,#000 130%)}
.bad .lines{background:rgba(233,230,238,.9)}.bad .lines::after{inset:0;background:repeating-linear-gradient(90deg,#15131a 0 2px,transparent 2px 8px,#15131a 8px 9px,transparent 9px 21px);mask:linear-gradient(#000,transparent 62%)}
.star{position:absolute;inset:0;margin:auto;width:min(96vw,150vh);height:82vh;background:#15131a;clip-path:${star(19, 0.66)}}.star::before{content:'';position:absolute;inset:14px 20px;background:#fff;clip-path:${star(19, 0.66)}}.bad .star{display:none}
.shout{position:absolute;inset:0 0 8vh;display:flex;align-items:center;justify-content:center;font:400 min(24vh,13vw)/1 var(--j-head);color:#fff;-webkit-text-stroke:26px #15131a;paint-order:stroke fill;rotate:-6deg;filter:drop-shadow(12px 12px 0 #d4152f)}.shout.ja{font:400 min(32vh,21vw)/1 "JST Kana Heavy"}.shout span:nth-child(even){margin-top:.12em}.shout span{white-space:pre}
.bad .shout{font-size:min(20vh,15vw);-webkit-text-stroke-width:16px;filter:none}
.cap{position:absolute;left:50%;bottom:15vh;display:flex;align-items:baseline;gap:18px;padding:12px 28px;white-space:nowrap;background:#fff;border:4px solid #15131a;font-size:19px}.cap b{font:400 32px/1.1 var(--j-head)}

.game>.dim{background:rgba(5,4,16,.84)}
.win{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(640px,calc(100vw - 40px));padding:42px 46px 34px;text-align:center;background:#17143a;font:400 27px/1.5 "JST Pixel",monospace;${px('#8d84e8')}}
.win h2{font:400 clamp(22px,4.4vw,40px)/1.4 "JST Arcade",monospace;color:#ffcf3f;text-shadow:4px 4px 0 #6a3fd0}.game.bad h2{color:#ff7f8a;text-shadow:4px 4px 0 #4a1030}
.win ul{margin:26px 0 0;text-align:left}.win li{display:flex;justify-content:space-between;gap:26px}.win li span{color:#b4aee4}.win li b{font-weight:400;text-align:right}
.over[data-rank] .win h2{color:var(--j-accent);text-shadow:4px 4px 0 #0d0b21}.over[data-rank] .shout{color:color-mix(in srgb,var(--j-accent) 80%,#fff)}
.win p{margin-top:26px;font:400 15px/1.5 "JST Arcade",monospace;color:#6fe7ff;animation:blink .8s steps(2,jump-none) infinite}@keyframes blink{50%{opacity:.25}}

.extra>.dim{background:rgba(20,16,10,.82)}
.front{position:absolute;inset:0;margin:auto;width:min(620px,calc(100vw - 40px));height:max-content;max-height:94vh;padding:28px 36px 32px;color:#1d1812;background:#f3ecdb;box-shadow:0 40px 100px rgba(0,0,0,.6)}
.front .top{font:700 clamp(32px,7vw,56px)/1.05 "JST Masthead",serif;text-align:center}.front .date{display:flex;justify-content:space-between;margin:10px 0 22px;padding:5px 2px;border-block:3px double #1d1812;font:italic 400 14px/1.4 var(--j-read)}
.front h2{font:900 clamp(36px,8vw,68px)/.98 var(--j-head);text-align:center;letter-spacing:-.012em;text-wrap:balance}.front h3{margin:14px 0 22px;font:italic 400 20px/1.4 var(--j-read);text-align:center}
.cols{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:20px}.col i{display:block;height:5px;margin-bottom:9px;background:rgba(42,35,26,.34)}.pic{display:grid;place-items:center;border:1px solid #1d1812;background:radial-gradient(#1d1812 26%,transparent 30%) 0 0/6px 6px}.pic b{padding:0 16px;font:900 74px/1.1 var(--j-head);background:#f3ecdb}

.flag>.dim{background:rgba(6,7,9,.7)}
.cloth{position:absolute;inset:-10% 0;background:conic-gradient(#f4f4f4 25%,#0a0b0e 0 50%,#f4f4f4 0 75%,#0a0b0e 0) 0 0/17vh 17vh}
.result{position:absolute;inset:0;margin:auto 0;height:max-content;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 34px;padding:22px 7vw 28px;background:linear-gradient(100deg,#e10b1c,#8d0510)}.result b{font:800 min(21vh,13vw)/.95 var(--j-head);text-transform:uppercase}.result span{font:800 min(5vh,34px)/1.2 var(--j-head)}
.flag.bad .result{background:linear-gradient(100deg,#30343e,#121418)}.flag.bad .result b{font-size:min(15vh,11vw)}

.mark0{position:absolute;inset:0;margin:auto;width:max-content;max-width:92vw;height:max-content;display:grid;gap:4px;padding:26px 50px;text-align:center;color:#ffd24d;background:rgba(12,50,97,.95);border:7px double #ffd24d;font:600 19px/1.4 var(--j-head)}.mark0 b{font-weight:700;font-size:min(11vh,7vw);line-height:1.1;letter-spacing:-.02em;text-transform:uppercase}.approve.bad .mark0{color:#ffb0a8;border-color:#ffb0a8}

.toast{position:absolute;right:24px;bottom:24px;display:grid;gap:2px;max-width:min(420px,calc(100vw - 48px));padding:16px 24px;color:var(--j-text);background:var(--j-solid);border:1px solid var(--j-line);border-radius:var(--j-radius);box-shadow:0 18px 50px rgba(0,0,0,.3)}.toast b{font:700 18px/1.3 var(--j-head)}.toast span{color:var(--j-ok);font-weight:600}.toast.bad span{color:var(--j-bad)}
`;
})();
