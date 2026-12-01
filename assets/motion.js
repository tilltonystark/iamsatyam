// Page motion for v2, carried over from v1's rules (notes/animation.md §5):
// - blocks rise in from a soft blur as they reach the screen, siblings slightly staggered (max 6);
// - each image starts as a placeholder block in its own shape and resolves over it once it has loaded.
// Content is only hidden once this script runs, so nothing disappears without JavaScript.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function reveal(elements) {
  if (reduced) return;
  const stagger = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stagger')) / 1000 || .07;
  const io = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty('--d', `${Math.min(i, 6) * stagger}s`);
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  for (const el of elements) { el.classList.add('reveal'); io.observe(el); }
}

// Reduced motion keeps the placeholder block (still) but skips the fade; the CSS handles both.
export function resolveImages(root = document) {
  for (const img of root.querySelectorAll('img[data-resolve]')) {
    if (img.complete && img.naturalWidth) continue;            // already here: no entrance needed
    img.classList.add('loading-blur');
    const done = () => img.classList.add('is-loaded');
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  }
}

reveal(document.querySelectorAll('[data-reveal]'));
resolveImages();

const workedFor = document.querySelector('.worked-for');
if (workedFor) {
  const logos = workedFor.querySelector('.logos');
  const pause = workedFor.querySelector('.logo-pause');
  for (let i = 0; i < 3; i++) {
    const copy = logos.cloneNode(true);
    copy.classList.add('logo-copy');
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true; // the copies are decoration: no repeated tab stops for the logo links
    logos.parentElement.append(copy);
  }
  pause.hidden = false;
  pause.addEventListener('click', () => {
    pause.setAttribute('aria-pressed', String(pause.getAttribute('aria-pressed') !== 'true'));
  });
  new IntersectionObserver(([entry]) => {
    workedFor.classList.toggle('is-visible', entry.isIntersecting);
  }).observe(workedFor);
  workedFor.classList.add('is-looping');
}
