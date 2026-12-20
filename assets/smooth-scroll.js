// Smooth wheel and trackpad scrolling for the long homepage (Lenis, vendored in assets/vendor).
// Off for reduced motion and on touch screens, where native scrolling already feels right.
// Open sheets and dialogs keep their own native scrolling.
import Lenis from './vendor/lenis.mjs';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let lenis = null;

const start = () => {
  if (lenis || reduced.matches) return;
  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.12,              // how quickly the page catches up with the wheel: higher = snappier
    anchors: true,           // nav links glide to their section
    allowNestedScroll: true,
    prevent: node => !!node.closest?.('dialog'),
  });
};
const stop = () => { lenis?.destroy(); lenis = null; };

start();
reduced.addEventListener('change', () => (reduced.matches ? stop() : start()));

// A modal sheet makes the page behind it inert: pause the page while one is open.
new MutationObserver(() => {
  if (!lenis) return;
  document.querySelector('dialog[open]') ? lenis.stop() : lenis.start();
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
