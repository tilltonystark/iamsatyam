// Swipe file: filter chips and the motion tiles.
// Motions are Motion Studio exports (artwork HTML + linear keyframes), trimmed by tools/swipe-file.mjs.
// Loading: nothing is fetched until a motion tile is on screen inside the open sheet. The tile shows its
// background colour, the JSON loads, its fonts and images decode, and only then does the artwork resolve in
// and start at 0s, so it never plays half-loaded. Off screen (or sheet closed) the motion pauses.
// Reduced motion: the settled last frame is shown, still.
const sheet = document.getElementById('swipe');
if (sheet) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // ── Filters ──
  const chips = [...sheet.querySelectorAll('.swipe-chip')];
  const items = [...sheet.querySelectorAll('.swipe-item')];
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const key = chip.dataset.filter;
      for (const c of chips) c.setAttribute('aria-pressed', String(c === chip));
      for (const item of items) item.hidden = key !== 'all' && item.dataset.filter !== key;
    });
  }

  // ── Motions ──
  const players = new Map();   // tile → player
  const playing = new Set();
  let last = 0, raf = 0;

  const tick = now => {
    const dt = last ? Math.min((now - last) / 1000, .1) : 0;   // a long frame gap (tab switch) doesn't jump ahead
    last = now;
    for (const p of playing) { p.t = (p.t + dt) % p.len; p.render(p.t); }
    raf = playing.size ? requestAnimationFrame(tick) : 0;
  };
  const start = p => { if (reduced.matches) return p.render(p.still); playing.add(p); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const stop = p => playing.delete(p);

  // Linear interpolation over flat [t0, v0, t1, v1, …] keys.
  const at = (k, t) => {
    if (t <= k[0]) return k[1];
    for (let i = 2; i < k.length; i += 2) {
      if (t <= k[i]) { const t0 = k[i - 2], v0 = k[i - 1]; return v0 + (k[i + 1] - v0) * (t - t0) / ((k[i] - t0) || 1); }
    }
    return k[k.length - 1];
  };

  async function load(tile) {
    const data = await (await fetch(tile.dataset.motion)).json();
    const stage = document.createElement('div');
    stage.className = 'motion-stage';
    stage.style.width = `${data.w}px`;
    stage.style.height = `${data.h}px`;
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = data.html;
    // Layer paths are child indexes counted from the stage itself ("0.2.1" = 1st child → 3rd → 2nd).
    const find = path => path.split('.').reduce((el, i) => el?.children[+i], stage);
    const tracks = data.tracks.map(([path, props]) => [find(path), props]).filter(([el]) => el);

    // Scale the artwork to the tile width.
    const fit = () => { stage.style.scale = String(tile.clientWidth / data.w); };
    new ResizeObserver(fit).observe(tile);
    fit();

    const render = t => {
      for (const [el, p] of tracks) {
        const s = el.style;
        if (p.o) s.opacity = String(at(p.o, t) / 100);
        if (p.s) s.scale = String(at(p.s, t) / 100);
        if (p.x || p.y) s.translate = `${p.x ? at(p.x, t) : 0}px ${p.y ? at(p.y, t) : 0}px`;
        if (p.r) s.rotate = `${at(p.r, t)}deg`;
      }
    };
    render(0);
    tile.append(stage);

    // Wait for the artwork's fonts and embedded images before showing anything.
    const families = new Set([...data.html.matchAll(/font-family:\s*([^;"]+)/g)].map(m => m[1].split(',')[0].replace(/['"]/g, '').trim()));
    families.add('Geist');
    await Promise.allSettled([
      ...[...families].filter(f => /^(Geist|Geist Mono|Faculty Glyphic)$/.test(f)).flatMap(f => [document.fonts.load(`400 16px "${f}"`), document.fonts.load(`500 16px "${f}"`)]),
      ...[...stage.querySelectorAll('img')].map(img => img.decode()),
    ]);
    // The keys end on a reset at `len` back to the first frame; the settled state is just before it.
    const player = { t: 0, len: data.len, still: Math.max(0, data.len - 1), render };
    if (reduced.matches) render(player.still);
    requestAnimationFrame(() => stage.classList.add('is-ready'));
    return player;
  }

  const io = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) { const p = players.get(target); if (p && !(p instanceof Promise)) stop(p); continue; }
      let p = players.get(target);
      if (!p) {
        p = load(target).then(ready => { players.set(target, ready); if (target.dataset.visible === '1') start(ready); return ready; })
          .catch(() => { players.delete(target); });   // a failed load leaves the plain tile; retried next time it's seen
        players.set(target, p);
      } else if (!(p instanceof Promise)) start(p);
    }
    for (const { target, isIntersecting } of entries) target.dataset.visible = isIntersecting ? '1' : '0';
  }, { rootMargin: '200px 0px' });

  for (const tile of sheet.querySelectorAll('.swipe-media[data-motion]')) io.observe(tile);
  sheet.addEventListener('close', () => { playing.clear(); });
}
