// Sidebar behaviour for v2: greeting + local time, visitor count, and the nav's sliding dot.
// Expects the markup in notes/layout.html (data-greeting, data-clock, data-visitors, .rail-nav, .nav-dot).

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* ── Greeting and the visitor's own local time ── */
function greet() {
  const now = new Date();
  const h = now.getHours();
  const part = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : 'evening';
  const day = h >= 6 && h < 18;
  const g = document.querySelector('[data-greeting]');
  const clock = document.querySelector('[data-clock]');
  if (g) g.textContent = `Good ${part}`;
  document.querySelectorAll('[data-icon]').forEach(i => { i.hidden = i.dataset.icon !== (day ? 'day' : 'night'); });
  if (clock) {
    clock.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }); // "10:22 PM", as in Figma, in the visitor's own time zone
    clock.dateTime = now.toISOString();
  }
  // Next update exactly on the next minute.
  setTimeout(greet, 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50);
}

/* ── Visitors: each browser is counted once; the server adds the 800 head start ── */
async function visitors() {
  const out = document.querySelector('[data-visitors]');
  if (!out) return;
  const KEY = 'iamsatyam:counted';
  let counted = false;
  try { counted = localStorage.getItem(KEY) === '1'; } catch {}
  try {
    const res = await fetch('/api/visitors', { method: counted ? 'GET' : 'POST', headers: { accept: 'application/json' } });
    if (!res.ok) return;
    const { visitors: n } = await res.json();
    if (!Number.isFinite(n)) return;
    if (!counted) try { localStorage.setItem(KEY, '1'); } catch {}
    out.textContent = `${n.toLocaleString()} visitors`;
    out.hidden = false;
    document.querySelectorAll('[data-visitors-sep]').forEach(s => { s.hidden = false; });
  } catch { /* offline or local preview without the API: the count simply stays hidden */ }
}

/* ── Nav: the dot follows the active item; scrolling the content updates it once scrolling settles ── */
function nav() {
  const navEl = document.querySelector('.rail-nav');
  const dot = navEl?.querySelector('.nav-dot');
  if (!navEl || !dot) return;
  const links = [...navEl.querySelectorAll('a[href^="#"]')];
  const targets = links.map(a => document.getElementById(a.hash.slice(1)));
  let active = links.find(a => a.hasAttribute('aria-current')) || links[0];
  let lockedUntilSettle = false;
  let scrolledSinceClick = false;

  const place = () => {
    const n = navEl.getBoundingClientRect();
    const r = active.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(dot).width);   // gap after the label = the dot's own size
    const x = r.right - n.left + gap;
    const y = r.top - n.top + (r.height - dot.offsetHeight) / 2;
    dot.style.transform = `translate(${x}px, ${y}px)`;
    dot.classList.add('is-placed');
  };

  const setActive = link => {
    if (!link || link === active) return;
    active.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'location');
    active = link;
    place();
  };

  // First placement without movement; afterwards the dot glides.
  place();
  document.fonts?.ready.then(place);
  requestAnimationFrame(() => requestAnimationFrame(() => { if (!reduced.matches) dot.classList.add('is-live'); }));
  new ResizeObserver(place).observe(navEl);

  links.forEach(a => a.addEventListener('click', () => {
    setActive(a);
    lockedUntilSettle = true;           // ignore the in-between sections while the page scrolls there
    scrolledSinceClick = false;
    setTimeout(() => { if (!scrolledSinceClick) lockedUntilSettle = false; }, 200); // already there: nothing to wait for
  }));

  // Which section is the reader in? The last one whose top has passed 35% of the screen.
  const current = () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return links[links.length - 1];
    const line = innerHeight * .35;
    let pick = links[0];
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= line) pick = links[i]; });
    return pick;
  };

  let settle;
  const onSettled = () => {
    if (lockedUntilSettle) { lockedUntilSettle = false; return; }
    setActive(current());
  };
  addEventListener('scroll', () => {
    scrolledSinceClick = true;
    clearTimeout(settle);
    settle = setTimeout(onSettled, 140);  // react once, after scrolling stops
  }, { passive: true });
  reduced.addEventListener('change', () => dot.classList.toggle('is-live', !reduced.matches));
}

greet();
visitors();
nav();
