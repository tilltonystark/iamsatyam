// Swipe file: filter chips and the motion tiles.
// Motions are Motion Studio exports (artwork HTML + linear keyframes), trimmed by tools/swipe-file.mjs.
// Loading: nothing is fetched until a motion tile is on screen inside the open sheet. The tile shows its
// background colour, the JSON loads, its fonts and images decode, and only then does the artwork resolve in
// and start at 0s, so it never plays half-loaded. Off screen (or sheet closed) the motion pauses.
// Reduced motion: the settled last frame is shown, still.
const sheet = document.querySelector('[data-swipe]');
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

  function mediaStatus(media) {
    const status = document.createElement('span');
    status.className = 'swipe-media-status';
    status.setAttribute('role', 'status');
    status.hidden = true;
    media.append(status);
    return state => {
      status.classList.toggle('is-loading', state === 'loading');
      status.hidden = !state;
      status.textContent = state === 'loading' ? 'Loading preview' : state ? 'Preview unavailable' : '';
    };
  }

  for (const media of sheet.querySelectorAll('.swipe-media:has(picture)')) {
    const image = media.querySelector('img');
    if (image.complete && image.naturalWidth) continue;
    const status = mediaStatus(media);
    image.addEventListener('load', () => status(), { once: true });
    image.addEventListener('error', () => status('error'), { once: true });
    status(image.complete && image.currentSrc ? 'error' : 'loading');
  }

  // ── Motions ──
  const players = new Map();   // tile → player
  const playing = new Set();
  const pausedForViewer = new Set();
  let last = 0, raf = 0;

  const tick = now => {
    const dt = last ? Math.min((now - last) / 1000, .1) : 0;   // a long frame gap (tab switch) doesn't jump ahead
    last = now;
    for (const p of playing) {
      p.t = (p.t + dt) % p.len;
      if (p.previewStage && viewer?.open) p.render(p.t, p.previewStage);
      else {
        p.render(p.t);
        if (p.previewStage) p.render(p.t, p.previewStage);
      }
    }
    raf = playing.size ? requestAnimationFrame(tick) : 0;
  };
  const start = p => { if (reduced.matches) return p.render(p.still); playing.add(p); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const stop = p => playing.delete(p);
  const pauseForViewer = active => {
    pausedForViewer.clear();
    for (const player of players.values()) {
      if (player instanceof Promise || player.tile?.dataset.visible !== '1') continue;
      pausedForViewer.add(player);
      if (player !== active) stop(player);
    }
  };
  const resumeAfterViewer = () => {
    for (const player of pausedForViewer) if (player.tile?.dataset.visible === '1') start(player);
    pausedForViewer.clear();
  };

  // Linear interpolation over flat [t0, v0, t1, v1, …] keys.
  const at = (k, t) => {
    if (t <= k[0]) return k[1];
    for (let i = 2; i < k.length; i += 2) {
      if (t <= k[i]) { const t0 = k[i - 2], v0 = k[i - 1]; return v0 + (k[i + 1] - v0) * (t - t0) / ((k[i] - t0) || 1); }
    }
    return k[k.length - 1];
  };

  async function load(tile) {
    const response = await fetch(tile.dataset.motion);
    if (!response.ok) throw new Error('Could not load motion preview');
    const data = await response.json();
    const stage = document.createElement('div');
    stage.className = 'motion-stage';
    stage.style.width = `${data.w}px`;
    stage.style.height = `${data.h}px`;
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = data.html;
    // Layer paths are child indexes counted from the stage itself ("0.2.1" = 1st child → 3rd → 2nd).
    const tracks = data.tracks;

    // Scale the artwork to the tile width.
    const fit = () => { stage.style.scale = String(tile.clientWidth / data.w); };
    new ResizeObserver(fit).observe(tile);
    fit();

    const render = (t, root = stage) => {
      for (const [path, p] of tracks) {
        const el = path.split('.').reduce((node, i) => node?.children[+i], root);
        if (!el) continue;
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
    const player = { t: 0, len: data.len, still: Math.max(0, data.len - 1), render, stage, previewStage: null, width: data.w, height: data.h, tile };
    if (reduced.matches) render(player.still);
    requestAnimationFrame(() => stage.classList.add('is-ready'));
    return player;
  }

  const motionStatuses = new Map();
  const motionPlayer = tile => {
    if (players.has(tile)) return players.get(tile);
    const status = motionStatuses.get(tile);
    status('loading');
    const pending = load(tile).then(player => {
      players.set(tile, player);
      status();
      if (viewer?.open) {
        if (tile.dataset.visible === '1') pausedForViewer.add(player);
      } else if (tile.dataset.visible === '1') start(player);
      return player;
    }).catch(() => {
      players.delete(tile);
      status('error');
      return null;
    });
    players.set(tile, pending);
    return pending;
  };

  const io = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      target.dataset.visible = isIntersecting ? '1' : '0';
      const player = players.get(target);
      if (!isIntersecting) {
        if (player?.stage && !player.previewStage) stop(player);
      } else if (player?.stage) {
        if (viewer?.open) pausedForViewer.add(player);
        else start(player);
      } else motionPlayer(target);
    }
  }, { rootMargin: '200px 0px' });

  for (const tile of sheet.querySelectorAll('.swipe-media[data-motion]')) {
    const status = mediaStatus(tile);
    status('loading');
    motionStatuses.set(tile, status);
    io.observe(tile);
  }

  // ── Full-screen viewer ──
  const viewer = document.getElementById('swipe-viewer');
  if (viewer) {
    const art = document.getElementById('swipe-viewer-art');
    const title = document.getElementById('swipe-viewer-title');
    const subtitle = document.getElementById('swipe-viewer-subtitle');
    const category = document.getElementById('swipe-viewer-category');
    const count = document.getElementById('swipe-viewer-count');
    const closeButton = viewer.querySelector('.viewer-close');
    const cards = [...sheet.querySelectorAll('.swipe-item')];
    let activeTile = null;
    let activeIndex = 0;
    let activePlayer = null;
    let changeId = 0;
    let opening = false;
    let openingTransition = null;

    const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const visibleCards = () => cards.filter(card => !card.hidden);
    const timingMs = name => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      const value = parseFloat(raw);
      return value * (raw.endsWith('ms') ? 1 : 1000);
    };
    function sizeArt(ratio) {
      const root = getComputedStyle(document.documentElement);
      const token = name => parseFloat(root.getPropertyValue(name));
      const pagePad = token('--pad-page') || token('--px-24');
      const maxHeight = Math.max(1, innerHeight - 3 * token('--px-64'));
      const maxWidth = Math.max(1, Math.min(token('--sheet-max'), innerWidth - 2 * pagePad, maxHeight));
      const width = Math.min(maxWidth, maxHeight * ratio);
      art.style.inlineSize = `${width}px`;
      art.style.blockSize = `${width / ratio}px`;
      art.style.setProperty('--viewer-aspect', `${ratio}`);
      return width;
    }
    for (const card of cards) {
      const media = card.querySelector('.swipe-media');
      const heading = card.querySelector('.swipe-caption p:first-child')?.textContent.trim() || 'Swipe file item';
      const detail = card.querySelector('.swipe-caption p:nth-child(2)')?.textContent.trim();
      media.setAttribute('role', 'button');
      media.tabIndex = 0;
      media.setAttribute('aria-label', `Open ${heading}${detail ? `, ${detail}` : ''}`);
    }

    function updateDetails(card, index, total) {
      const parts = card.querySelectorAll('.swipe-caption p');
      title.textContent = parts[0]?.textContent.trim() || '';
      subtitle.textContent = parts[1]?.textContent.trim() || '';
      const filter = card.dataset.filter;
      category.textContent = sheet.querySelector(`.swipe-chip[data-filter="${filter}"]`)?.textContent.trim() || '';
      count.textContent = `${index + 1} / ${total}`;
    }

    async function showArt(card, id) {
      if (activePlayer) {
        activePlayer.previewStage = null;
        stop(activePlayer);
      }
      activePlayer = null;
      art.replaceChildren();
      const status = mediaStatus(art);
      status('loading');
      const media = card.querySelector('.swipe-media');
      if (media.dataset.motion) {
        const style = getComputedStyle(media);
        const bounds = media.getBoundingClientRect();
        sizeArt((bounds.width / bounds.height) || 1);
        art.classList.add('is-motion');
        art.style.setProperty('--motion-bg', style.getPropertyValue('--motion-bg'));
        const player = await motionPlayer(media);
        if (id !== changeId) return;
        if (!player) {
          status('error');
          return;
        }
        const stage = player.stage.cloneNode(true);
        stage.style.position = 'absolute';
        stage.style.inset = '0 auto auto 0';
        const fit = document.createElement('div');
        fit.className = 'viewer-motion-fit';
        fit.style.width = `${player.width}px`;
        fit.style.height = `${player.height}px`;
        fit.append(stage);
        const width = sizeArt(player.width / player.height);
        status();
        art.append(fit);
        activePlayer = player;
        player.previewStage = stage;
        const time = reduced.matches ? player.still : player.t;
        player.render(time, stage);
        if (!reduced.matches) start(player);
        await nextFrame();
        fit.style.scale = String((art.clientWidth || width) / player.width);
      } else {
        art.classList.remove('is-motion');
        art.style.removeProperty('--motion-bg');
        const original = media.querySelector('img');
        const picture = media.querySelector('picture').cloneNode(true);
        const image = picture.querySelector('img');
        picture.className = 'viewer-image is-pending';
        const width = Number(image.getAttribute('width')) || image.naturalWidth || 1;
        const height = Number(image.getAttribute('height')) || image.naturalHeight || 1;
        const previewWidth = sizeArt(width / height);
        for (const source of picture.querySelectorAll('source')) source.sizes = `${Math.ceil(previewWidth)}px`;
        image.loading = 'eager';
        image.fetchPriority = 'high';
        image.removeAttribute('data-resolve');
        image.classList.remove('loading-blur', 'is-loaded');
        art.append(picture);

        let thumbnail;
        if (original.complete && original.naturalWidth) {
          thumbnail = new Image();
          thumbnail.alt = '';
          thumbnail.className = 'viewer-thumbnail';
          thumbnail.src = original.currentSrc;
          art.prepend(thumbnail);
        }
        try {
          await image.decode();
          if (id !== changeId) return;
          picture.classList.remove('is-pending');
          thumbnail?.remove();
          status();
        } catch {
          if (id === changeId) status('error');
        }
      }
    }

    function clearTransitionNames(source) {
      source?.style.removeProperty('view-transition-name');
      art.style.removeProperty('view-transition-name');
      document.documentElement.removeAttribute('data-swipe-transition');
      document.documentElement.removeAttribute('data-swipe-exiting');
    }

    async function openViewer(card, animate = true) {
      if (viewer.open || opening || !card) return;
      const list = visibleCards();
      activeIndex = list.indexOf(card);
      if (activeIndex < 0) return;
      opening = true;
      activeTile = card;
      updateDetails(card, activeIndex, list.length);
      const id = ++changeId;
      const open = () => {
        viewer.showModal();
        pauseForViewer(null);
        void showArt(card, id);
        closeButton.focus({ preventScroll: true });
      };

      const source = card.querySelector('.swipe-media');
      const shared = animate && !reduced.matches && typeof document.startViewTransition === 'function';
      if (shared) {
        source.style.viewTransitionName = 'swipe-art';
        art.style.viewTransitionName = 'swipe-art';
        document.documentElement.setAttribute('data-swipe-transition', '');
        const transition = openingTransition = document.startViewTransition(() => {
          open();
          source.style.viewTransitionName = 'none';
        });
        const resetOpening = () => { opening = false; };
        transition.updateCallbackDone.then(resetOpening, resetOpening);
        transition.finished.catch(() => {}).finally(() => {
          if (openingTransition !== transition) return;
          openingTransition = null;
          clearTransitionNames(source);
        });
      } else {
        if (!animate) viewer.setAttribute('data-instant', '');
        open();
        await nextFrame();
        if (!animate) viewer.removeAttribute('data-instant');
        opening = false;
      }
    }

    function finishClose(card) {
      if (activePlayer) {
        activePlayer.previewStage = null;
        stop(activePlayer);
      }
      activePlayer = null;
      art.replaceChildren();
      art.classList.remove('is-motion', 'is-changing');
      viewer.removeAttribute('data-instant');
      card?.querySelector('.swipe-media')?.focus({ preventScroll: true });
      clearTransitionNames(card?.querySelector('.swipe-media'));
      activeTile = null;
      resumeAfterViewer();
    }

    function closeViewer(animate = true) {
      if (!viewer.open) return;
      const entering = openingTransition;
      entering?.skipTransition();
      ++changeId;
      const card = activeTile;
      const source = card?.querySelector('.swipe-media');
      const shared = animate && source && !entering && !reduced.matches && typeof document.startViewTransition === 'function';
      if (shared) {
        source.style.viewTransitionName = 'swipe-art';
        art.style.viewTransitionName = 'swipe-art';
        document.documentElement.setAttribute('data-swipe-transition', '');
        document.documentElement.setAttribute('data-swipe-exiting', '');
        const transition = document.startViewTransition(() => {
          viewer.close();
          art.style.viewTransitionName = 'none';
        });
        transition.finished.catch(() => {}).finally(() => finishClose(card));
      } else {
        if (!animate) viewer.setAttribute('data-instant', '');
        viewer.close();
        finishClose(card);
      }
    }

    async function browse(step, animate = true) {
      const list = visibleCards();
      if (!list.length) return;
      activeIndex = (activeIndex + step + list.length) % list.length;
      const card = list[activeIndex];
      activeTile = card;
      const id = ++changeId;
      if (animate && !reduced.matches) {
        art.classList.add('is-changing');
        await new Promise(resolve => setTimeout(resolve, timingMs('--dur-pop')));
      }
      if (id !== changeId) return;
      updateDetails(card, activeIndex, list.length);
      void showArt(card, id);
      art.classList.remove('is-changing');
    }

    sheet.addEventListener('click', event => {
      const media = event.target.closest('.swipe-media[role="button"]');
      if (media) openViewer(media.closest('.swipe-item'), event.detail > 0);
    });
    sheet.addEventListener('keydown', event => {
      const media = event.target.closest('.swipe-media[role="button"]');
      if (!media || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      openViewer(media.closest('.swipe-item'), false);
    });
    viewer.addEventListener('click', event => {
      if (event.target.closest('.viewer-close')) closeViewer(event.detail > 0);
      else if (event.target.closest('[data-viewer-step]')) browse(event.target.closest('[data-viewer-step]').dataset.viewerStep === 'next' ? 1 : -1, event.detail > 0);
      else if (event.target === viewer) closeViewer(true);
    });
    viewer.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        browse(event.key === 'ArrowRight' ? 1 : -1, false);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeViewer(false);
      }
    });
    viewer.addEventListener('cancel', event => {
      event.preventDefault();
      closeViewer(false);
    });
  }

  sheet.addEventListener('close', () => { playing.clear(); });
}
