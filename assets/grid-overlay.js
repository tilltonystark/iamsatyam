// Checking aid: shows the 12-column Figma grid over the page. Add ?grid to the URL, or press Shift+G.
const root = document.documentElement;
if (new URLSearchParams(location.search).has('grid')) root.dataset.grid = '';
addEventListener('keydown', e => {
  if (e.key === 'G' && e.shiftKey && !e.target.closest('input, textarea, [contenteditable]')) root.toggleAttribute('data-grid');
});
