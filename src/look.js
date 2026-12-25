// Dresses a document in a theme: colours, fonts and the picture behind it. Shared by the sites and the Studio preview.
JST.look = (() => {
  const html = document.documentElement;
  const TOKENS = ['--j-bg', '--j-surface', '--j-solid', '--j-raised', '--j-hover', '--j-line', '--j-code', '--j-text', '--j-muted', '--j-link', '--j-accent', '--j-accent-ink', '--j-ok', '--j-bad', '--j-warn', '--j-info', '--j-shade', '--j-size'];
  const FLAGS = ['', '-site', '-mode', '-diff', '-pdf', '-sitefont', '-view', '-full'];
  const slot = m => (m?.kind === 'problem' ? m.diff || 'medium' : 'home');

  // Which picture a page gets: by difficulty on a problem, the "home" one everywhere else
  const stock = (kind, id) => ({ ...JST.art(kind, id), id, art: JST.url(`assets/${kind}/${id}.webp`), soft: JST.url(`assets/${kind}/soft/${id}.webp`) });
  function picture(cfg, model, mine) {
    const kind = JST.THEMES[cfg.theme].art;
    if (kind !== 'scenes' && kind !== 'prints') return null;
    const id = cfg[kind][slot(model)], own = mine?.[/^mine:(.+)/.exec(id)?.[1]];
    const bank = kind === 'prints' ? JST.PRINTS : JST.SCENES;
    return own ? { ...own, own: id.slice(5) } : stock(kind, [id, JST.DEFAULTS[kind][slot(model)], Object.keys(bank)[0]].find(x => bank[x]));
  }

  function dress(cfg, site, model, mine) {
    const t = JST.THEMES[cfg.theme], set = (k, v) => (v == null || v === false ? html.removeAttribute('data-jst' + k) : html.setAttribute('data-jst' + k, v === true ? '' : v));
    set('', cfg.theme); set('-site', site); set('-mode', t.dark ? 'dark' : 'light'); set('-diff', model?.diff); set('-pdf', cfg.darkPdf ? 'on' : 'off'); set('-sitefont', cfg.siteFont); set('-view', cfg.view);
    const pic = picture(cfg, model, mine), glass = cfg.theme === 'anime' && pic ? JST.glass(pic, cfg.solid) : {};
    for (const k of TOKENS) if (glass[k]) html.style.setProperty(k, glass[k]); else html.style.removeProperty(k);
    html.style.setProperty('--j-size', cfg.size + 'px');
    return pic;
  }
  function undress() {
    FLAGS.forEach(a => html.removeAttribute('data-jst' + a));
    TOKENS.forEach(k => html.style.removeProperty(k));
    if (!html.getAttribute('style')) html.removeAttribute('style');
    if (document.body) JST.shell.plain();
  }
  function backdrop(cfg, model, pic) {
    const made = { arcade: 'pixel', race: 'race' }[cfg.theme], art = pic?.art || (made && JST.url(`assets/backdrops/${made}.webp`));
    const motes = { arcade: 'pixels', race: 'dust', anime: pic?.motes }[cfg.theme];
    JST.scene.set(JST.shell.hold(), { theme: cfg.theme, art, soft: pic?.soft, pos: pic?.pos, quiet: cfg.still || model?.live || !cfg.motes, motes, plain: cfg.solid >= 100 });
    const app = JST.shell.app;
    if (app && pic) for (const [k, v] of [['--art', `url("${pic.art}")`], ['--soft', `url("${pic.soft}")`], ['--pos', pic.pos || '50% 50%']]) app.style.setProperty(k, v);
  }

  const FACES = [['JST Text', 'atkinson', '200 800'], ['JST Text', 'atkinson-i', '200 800', 'italic'], ['JST Mono', 'jbmono', '400 700'], ['JST Film', 'shippori', '800'], ['JST Battle', 'reggae', '400'], ['JST Antique', 'zenantique', '400'], ['JST Book', 'literata', '400 700'], ['JST Comic', 'bangers', '400'], ['JST Arcade', 'pressstart', '400'], ['JST Pixel', 'jersey', '400'], ['JST Headline', 'playfair', '900'], ['JST Masthead', 'unifraktur', '700'], ['JST Race', 'barlowx', '800'], ['JST Grotesk', 'grotesk', '600 800'], ['JST Kana', 'jp-film', '800'], ['JST Kana Heavy', 'jp-battle', '400'], ['JST Brush', 'jp-brush', '400']];
  let loaded = false;
  function fonts() { // each file is only read once something uses it
    if (loaded) return; loaded = true;
    for (const [name, file, weight, style = 'normal'] of FACES) document.fonts.add(new FontFace(name, `url("${JST.url(`assets/fonts/${file}.woff2`)}")`, { weight, style, display: 'swap' }));
  }
  return { picture, dress, undress, backdrop, fonts };
})();
