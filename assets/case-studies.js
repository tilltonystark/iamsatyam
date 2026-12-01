import { resolveImages } from './motion.js';

for (const link of document.querySelectorAll('.project-link[data-case-study]')) {
  const sheet = document.getElementById(link.dataset.caseStudy);
  const scroller = sheet.querySelector('.sheet-body');
  const template = scroller.querySelector('template');
  const close = sheet.querySelector('.close');
  let backdropPressed = false;

  const slug = link.dataset.caseStudy.replace('case-', '');
  const open = instant => {
    // Keep responsive image sources inert until this case study is opened.
    if (template.isConnected) {
      template.replaceWith(template.content);
      resolveImages(scroller);
    }
    sheet.toggleAttribute('data-instant', instant);
    sheet.showModal();
    scroller.scrollTop = 0;
    history.replaceState(null, '', `#${slug}`); // the address can be copied and shared
  };

  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open(event.detail === 0);
  });

  // A shared or new-tab link (/#zorro) opens its case study straight away. Hidden projects stay closed.
  if (location.hash === `#${slug}` && link.checkVisibility()) open(true);

  close.addEventListener('click', event => {
    sheet.toggleAttribute('data-instant', event.detail === 0);
  });
  sheet.addEventListener('cancel', () => {
    sheet.setAttribute('data-instant', '');
  });
  sheet.addEventListener('pointerdown', event => {
    backdropPressed = event.target === sheet;
  });
  sheet.addEventListener('click', event => {
    if (backdropPressed && event.target === sheet) {
      sheet.removeAttribute('data-instant');
      sheet.close();
    }
    backdropPressed = false;
  });
  sheet.addEventListener('close', () => {
    if (location.hash === `#${slug}`) history.replaceState(null, '', location.pathname + location.search);
    link.focus({ preventScroll: true });
  });
}
