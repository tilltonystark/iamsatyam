import { resolveImages } from './motion.js';

for (const link of document.querySelectorAll('.project-link[data-case-study]')) {
  const sheet = document.getElementById(link.dataset.caseStudy);
  const scroller = sheet.querySelector('.sheet-body');
  const template = scroller.querySelector('template');
  const close = sheet.querySelector('.close');
  let backdropPressed = false;

  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Keep responsive image sources inert until this case study is opened.
    if (template.isConnected) {
      template.replaceWith(template.content);
      resolveImages(scroller);
    }
    sheet.toggleAttribute('data-instant', event.detail === 0);
    sheet.showModal();
    scroller.scrollTop = 0;
  });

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
    link.focus({ preventScroll: true });
  });
}
