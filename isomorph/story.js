/* Story player: one slide at a time, steps inside a slide, keyboard / click / swipe, deep links (#7 or #7.2). */
(() => {
  const ACTS = {
    0: { name: '', color: '#2A2A5C', glow: 'rgba(155,140,255,.30)' },
    1: { name: 'The itch', color: '#2A2A5C', glow: 'rgba(155,140,255,.30)' },
    2: { name: 'Getting in', color: '#1F2A52', glow: 'rgba(120,160,255,.24)' },
    3: { name: 'Detour: building inside Isomorph', color: '#25304A', glow: 'rgba(140,170,210,.20)' },
    4: { name: 'Bringing my own app', color: '#123B45', glow: 'rgba(61,220,151,.20)' },
    5: { name: 'Looking for answers', color: '#2B1F3F', glow: 'rgba(255,107,74,.16)' },
    6: { name: 'How it could have ended', color: '#2A2A5C', glow: 'rgba(255,228,92,.18)' },
    7: { name: 'Appendix', color: '#22243F', glow: 'rgba(155,140,255,.14)' },
  };
  const JOURNEY = ['Sign up', 'Set up', 'Bring my app', 'Deploy', 'Share it'];

  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll('.slide')];
  const $ = (s) => document.querySelector(s);
  const meter = $('.meter'), fill = $('.meter-fill'), mval = $('.meter-value'), delta = $('.meter-delta');
  const journey = $('.journey'), act = $('.act'), actPill = $('.act-pill'), actTitle = $('.act-title');
  const progress = $('.progress'), count = $('.count'), live = $('#live'), dots = $('.stepdots');
  const prevBtn = $('#prev'), nextBtn = $('#next');
  const params = new URLSearchParams(location.search);
  if (params.has('static')) document.documentElement.classList.add('static');

  // journey markup
  journey.insertAdjacentHTML('beforeend', JOURNEY.map((l, i) =>
    `<div class="jstep" data-i="${i + 1}"><span class="jdot">${i + 1}</span><span class="jlabel">${l}</span></div>`).join(''));
  const jsteps = [...journey.querySelectorAll('.jstep')];

  // characters: one drawn pose per step (img[data-at]); poses live in assets/avatar/poses/<pose>.png
  slides.forEach((s) => s.querySelectorAll('.char img[data-pose]').forEach((img) => {
    img.src = `assets/avatar/poses/${img.dataset.pose}.png`;
  }));
  // swap: the new pose fades in on top while the old one stays fully opaque, then the old one is dropped
  function showPose(s, fresh) {
    s.querySelectorAll('.char').forEach((box) => {
      const imgs = [...box.querySelectorAll('img[data-at]')];
      if (!imgs.length) return;
      const active = imgs.filter((i) => +i.dataset.at <= step).pop() || imgs[0];
      const prevAt = fresh ? undefined : box.dataset.on;
      clearTimeout(box._t);
      if (prevAt === undefined || prevAt === active.dataset.at) {
        imgs.forEach((i) => { i.classList.toggle('is-on', i === active); i.classList.remove('is-in'); });
      } else {
        const old = imgs.find((i) => i.dataset.at === prevAt);
        imgs.forEach((i) => { if (i !== active && i !== old) i.classList.remove('is-on', 'is-in'); });
        active.classList.add('is-on', 'is-in');
        box._t = setTimeout(() => { if (old) old.classList.remove('is-on'); active.classList.remove('is-in'); }, 200);
      }
      const changed = prevAt !== undefined && prevAt !== active.dataset.at;
      box.dataset.on = active.dataset.at;
      s.querySelectorAll('.emote[data-at]').forEach((e) => {
        const on = e.dataset.at === active.dataset.at;
        if (on && changed) { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
        e.hidden = !on;
      });
    });
  }

  // step values are "n" or a range "a-b" (a bubble that stays while its step is split into one card per step)
  const range = (v) => { const [a, b] = String(v).split('-').map(Number); return [a, b || a]; };
  const stepsOf = (s) => Math.max(1, ...[...s.querySelectorAll('[data-step],[data-only]')].map((e) => range(e.dataset.step || e.dataset.only)[1]));
  // one thing to read at a time: when a step brings in a card, earlier cards leave and the screenshot fades back
  const SCREEN = '.browser.main, .terminal.main, .curve, .callout-pin';
  const KEEP = '.bubble, .char, .emote, .context';
  function focus(s) {
    const kids = [...s.children].filter((e) => !e.matches(KEEP));
    const at = (e) => { const v = e.dataset.step || e.dataset.only; return v ? range(v)[0] : 0; };
    const isCard = (e) => !e.matches('.sticker') && !e.matches(SCREEN);
    const carded = kids.some((e) => at(e) === step && step > 1 && isCard(e));
    kids.forEach((e) => {
      const a = at(e), screen = e.matches(SCREEN);
      e.classList.toggle('is-dim', carded && a === 0 && screen);
      if (a === 0) e.classList.toggle('is-hidden-step', carded && !screen);
      else if (a < step) e.classList.add('is-hidden-step');
    });
  }
  let cur = 0, step = 1;

  function fit() {
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${k})`;
  }

  function meterColor(v) { return v >= 60 ? 'var(--mint)' : v >= 35 ? 'var(--amber)' : 'var(--coral)'; }

  function render(announce = true, fresh = false) {
    const s = slides[cur];
    const total = stepsOf(s);
    slides.forEach((el, i) => {
      const on = i === cur;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-hidden', on ? 'false' : 'true');
      el.inert = !on;
    });
    s.querySelectorAll('[data-step]').forEach((e) => e.classList.toggle('is-hidden-step', range(e.dataset.step)[0] > step));
    s.querySelectorAll('[data-only]').forEach((e) => { const [a, b] = range(e.dataset.only); e.classList.toggle('is-hidden-step', step < a || step > b); });
    focus(s);
    showPose(s, fresh);

    // act colour + label
    const a = ACTS[s.dataset.act || 0];
    stage.style.setProperty('--stage', a.color);
    stage.style.setProperty('--glow', a.glow);
    act.classList.toggle('off', !a.name || s.dataset.chrome === 'none');
    actPill.textContent = s.dataset.act >= 1 && s.dataset.act <= 6 ? `Act ${s.dataset.act}` : 'Extra';
    actTitle.textContent = a.name;

    // meter
    const m = s.dataset.meter;
    meter.classList.toggle('off', m === undefined);
    if (m !== undefined) {
      const v = +m;
      fill.style.height = `${v}%`;
      fill.style.backgroundColor = meterColor(v);
      mval.textContent = v;
      mval.style.bottom = `calc(${v}% + 10px)`;
      let pm = null; for (let k = cur - 1; k >= 0; k--) if (slides[k].dataset.meter !== undefined) { pm = +slides[k].dataset.meter; break; }
      const d = s.dataset.delta !== undefined ? +s.dataset.delta : (pm === null ? 0 : v - pm);
      delta.style.bottom = `calc(${v}% - 18px)`;
      delta.className = 'meter-delta';
      if (d !== 0 && step === 1) {
        delta.textContent = (d > 0 ? '+' : '−') + Math.abs(d);
        delta.classList.add(d > 0 ? 'up' : 'down');
        requestAnimationFrame(() => delta.classList.add('show'));
      }
      meter.setAttribute('aria-label', `My motivation: ${v} out of 100`);
    }

    // journey
    const j = s.dataset.journey;
    journey.classList.toggle('off', !j);
    if (j) {
      const n = parseInt(j, 10), blocked = j.endsWith('!');
      jsteps.forEach((el, i) => {
        el.className = 'jstep' + (i + 1 < n ? ' done' : i + 1 === n ? (blocked ? ' blocked now' : ' now') : '');
      });
    }

    progress.style.width = `${((cur + 1) / slides.length) * 100}%`;
    count.textContent = `${cur + 1} / ${slides.length}`;
    dots.innerHTML = total > 1 ? Array.from({ length: total }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('') : '';
    prevBtn.disabled = cur === 0 && step === 1;
    nextBtn.disabled = cur === slides.length - 1 && step === total;
    history.replaceState(null, '', `#${cur + 1}${step > 1 ? '.' + step : ''}`);
    if (announce) live.textContent = `Slide ${cur + 1} of ${slides.length}: ${s.getAttribute('aria-label') || ''}${total > 1 ? `, part ${step} of ${total}` : ''}`;
  }

  function go(i, st = 1) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    step = Math.max(1, Math.min(stepsOf(slides[cur]), st));
    slides[cur].classList.remove('is-active'); void slides[cur].offsetWidth; // replay enter animations
    render(true, true);
  }
  function next() { if (step < stepsOf(slides[cur])) { step++; render(); } else if (cur < slides.length - 1) go(cur + 1, 1); }
  function prev() { if (step > 1) { step--; render(); } else if (cur > 0) go(cur - 1, stepsOf(slides[cur - 1])); }

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      e.preventDefault(); next();
    } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(0); else if (e.key === 'End') go(slides.length - 1);
  });
  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  let tx = null, ty = null;
  addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', (e) => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    tx = null;
  });
  addEventListener('resize', fit);

  // start: #7 or #7.2 or ?s=7&f=2 (f=all shows every step)
  const h = location.hash.slice(1).split('.');
  let s0 = +(params.get('s') || h[0] || 1), f0 = params.get('f') === 'all' ? 99 : +(params.get('f') || h[1] || 1);
  fit();
  cur = Math.max(0, Math.min(slides.length - 1, s0 - 1));
  step = Math.max(1, Math.min(stepsOf(slides[cur]), f0));
  render(false);
})();
