const BASE = process.env.QA_BASE || 'http://127.0.0.1:4186'; // another checkout can run on its own port
// Homepage QA. Run with the local server up (python3 -m http.server 4186 --bind 127.0.0.1): npm run qa
// Checks at 1600 / 1440 / 1024 / 800 / 390 (phone): sideways overflow, sections overlapping, every gap between
// sections, polaroid spacing and bottom bleed, images loaded, clipped text, nav dot position, JS errors.
// Saves a 1440 screenshot to /tmp/qa-1440.png. Extend it when you add a section.
import pp from 'puppeteer-core';
const S = process.argv[2] || '/tmp';
const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' }); const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push('JS ' + e.message)); p.on('response', r => r.status() >= 400 && !r.url().includes('/api/') && errs.push(r.status() + ' ' + r.url()));
await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
const check = async (frame, label) => frame.evaluate(async label => {
  for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); }
  await new Promise(r => setTimeout(r, 400)); scrollTo(0, 0); await new Promise(r => setTimeout(r, 300));
  const issues = [];
  if (document.documentElement.scrollWidth > innerWidth) issues.push(`horizontal overflow ${document.documentElement.scrollWidth}>${innerWidth}`);
  const blocks = ['.about', '#work .feature:nth-child(1)', '#work .feature:nth-child(2)', '.process', '.note-paper', '.photos'].map(s => [s, document.querySelector(s).getBoundingClientRect()]);
  for (let i = 1; i < blocks.length; i++) if (blocks[i][1].top < blocks[i - 1][1].bottom - 0.5) issues.push(`overlap ${blocks[i - 1][0]} / ${blocks[i][0]}`);
  const R = s => document.querySelector(s).getBoundingClientRect();
  const gaps = { 'about→zorro': [R('.about').bottom, R('#work .feature:nth-child(1)').top, 32], 'zorro→jumbo': [R('#work .feature:nth-child(1)').bottom, R('#work .feature:nth-child(2)').top, 32], 'jumbo→process': [R('#work').bottom, R('.process').top, 44], 'process→note': [R('.process').bottom, R('.note-paper').top, 44] };
  for (const [k, [a, z, want]] of Object.entries(gaps)) if (Math.abs(z - a - want) > 1) issues.push(`${k} is ${Math.round(z - a)}px, expected ${want}px`);
  const jumboText = R('#work .feature:nth-child(2) .project-text');
  const jumboCover = R('[data-case-study="case-jumbo"]');
  const zorroCover = R('[data-case-study="case-zorro"]');
  if (R('[data-case-study="case-vertera"]').width) issues.push('VerteraHealth appears on the homepage');
  if (innerWidth >= 720 && jumboCover.left < jumboText.right) issues.push('Jumbo cover is not to the right of its description');
  if (innerWidth < 720 && jumboCover.bottom > jumboText.top) issues.push('Jumbo cover is not stacked above its description');
  if (Math.abs(jumboCover.height - zorroCover.height) > 1) issues.push('case study covers have unequal heights');
  const pols = [...document.querySelectorAll('.polaroid')].map(e => e.getBoundingClientRect());
  // Phones show the 'I'm active on' row between the note and the photos; measure from whichever sits last.
  const endRow = document.querySelector('.rail-social.is-end');
  const above = endRow && endRow.getBoundingClientRect().height ? endRow : document.querySelector('.note-paper');
  const vis = Math.min(...pols.map(r => r.top)) - above.getBoundingClientRect().bottom;
  if (Math.abs(vis - 44) > 2) issues.push(`polaroids are ${Math.round(vis)}px under the ${above === endRow ? 'social row' : 'note'}, expected about 44px`);
  if (endRow && endRow.getBoundingClientRect().height && Math.abs(endRow.getBoundingClientRect().top - document.querySelector('.note-paper').getBoundingClientRect().bottom - 20) > 2) issues.push('social row is not 20px under the note');
  if ((innerWidth < 720) === !!document.querySelector('.rail .rail-social').getBoundingClientRect().height) issues.push('the sidebar social row shows on the wrong screen size');
  const broken = [...document.images].filter(i => !i.closest('[hidden], dialog:not([open])') && (!i.complete || !i.naturalWidth)).map(i => i.src.split('/').pop());
  if (broken.length) issues.push('images not loaded: ' + broken.join(', '));
  // text clipped: any text element wider than its scroll box
  const clipped = [...document.querySelectorAll('p, h1, h2, span, figcaption, a, li')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map(e => e.className || e.tagName);
  if (clipped.length) issues.push('clipped text: ' + clipped.slice(0, 5).join(', '));
  const dot = document.querySelector('.nav-dot').getBoundingClientRect(), cur = document.querySelector('.rail-nav [aria-current]').getBoundingClientRect();
  if (innerWidth >= 720 && Math.abs((dot.top + dot.height / 2) - (cur.top + cur.height / 2)) > 2) issues.push('nav dot not beside the active item');
  if (innerWidth < 720) {
    const mobileNav = document.querySelector('.rail-nav');
    const navLinks = [...mobileNav.querySelectorAll('a')];
    if (dot.width || navLinks.some(link => link.getBoundingClientRect().height < 44) ||
        new Set(navLinks.map(link => link.getBoundingClientRect().top)).size !== 1) issues.push('mobile navigation does not fit one row of touch targets');
    if (Math.abs(R('.card-swipe').width - R('.rail').width) > 1) issues.push('Swipe file card does not fill the mobile rail');
    const logoCenters = [...document.querySelectorAll('.logo-track .logos:first-child li')].map(logo => {
      const rect = logo.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    if (Math.max(...logoCenters) - Math.min(...logoCenters) > 1) issues.push('Worked for logos wrap');
  }
  const bottomBleed = Math.round(Math.max(...pols.map(r => r.bottom)) + scrollY - document.documentElement.scrollHeight);
  return `${label}: ${issues.length ? issues.join(' | ') : 'OK'}  (polaroid gap ${Math.round(vis)}px, bleed ${bottomBleed}px)`;
}, label);
const checkCaseStudies = async (frame, expectedWidth) => {
  await frame.evaluate(() => {
    if (performance.getEntriesByType('resource').some(entry => entry.name.includes('/media/case-studies/'))) {
      throw new Error('Case-study images loaded before opening a sheet');
    }
  });
  const hasKeyboardFocus = (selector, indicator) => {
    const element = document.querySelector(selector);
    const style = getComputedStyle(element);
    if (document.activeElement !== element || style.outlineStyle !== 'none') return false;
    return indicator === 'marker'
      ? getComputedStyle(element, '::before').content === '""'
      : style.backgroundColor === 'rgb(35, 35, 35)' && style.color === 'rgb(255, 255, 255)';
  };
  for (const project of ['jumbo', 'zorro']) {
    const selector = `#case-${project}`;
    const link = `[data-case-study="case-${project}"]`;
    await frame.click(`.feature:has(${link}) .project-text`);
    if (await frame.$(`${selector}[open]`)) throw new Error(`${selector} opened from its description`);
    await p.keyboard.press('Tab');
    await frame.focus(link);
    await p.keyboard.press('Enter');
    await frame.waitForSelector(`${selector}[open]`);
    await frame.waitForFunction(hasKeyboardFocus, { timeout: 3000 }, `${selector} .close`, 'fill');
    await frame.evaluate(async (selector, expectedWidth) => {
      const sheet = document.querySelector(selector);
      const body = sheet.querySelector('.sheet-body');
      const close = sheet.querySelector('.close');
      if (document.activeElement !== close) throw new Error(`${selector} did not focus its close button`);
      const closeBox = close.getBoundingClientRect();
      if (closeBox.width !== 32 || closeBox.height !== 32 || parseFloat(getComputedStyle(close).borderRadius) < 16) {
        throw new Error(`${selector} dismiss control has the wrong size or radius`);
      }
      if (body.scrollWidth > body.clientWidth + 1) throw new Error(`${selector} overflows horizontally`);
      const sheetWidth = sheet.getBoundingClientRect().width;
      if (Math.abs(sheetWidth - expectedWidth) > 1) throw new Error(`${selector} is ${sheetWidth}px wide, expected ${expectedWidth}px`);
      const hero = body.querySelector('.case-media');
      const facts = body.querySelector('.facts');
      if (getComputedStyle(hero).backgroundColor === getComputedStyle(sheet).backgroundColor) {
        throw new Error(`${selector} has no separate media surface`);
      }
      if (Math.abs(hero.getBoundingClientRect().width - facts.getBoundingClientRect().width) > 1) {
        throw new Error(`${selector} hero and facts do not share the content width`);
      }
      const title = body.querySelector('.case-title');
      const initialTitleTop = title.getBoundingClientRect().top;
      body.scrollTop = 96;
      if (Math.abs(title.getBoundingClientRect().top - (initialTitleTop - body.scrollTop)) > 1 ||
          Math.abs(close.getBoundingClientRect().top - closeBox.top) > 1) {
        throw new Error(`${selector} title and dismiss control do not scroll independently`);
      }
      for (const img of body.querySelectorAll('img')) {
        if (!(img.width > 0 && img.height > 0)) throw new Error(`${img.src} lacks a rendered slot`);
        img.scrollIntoView({ block: 'center' });
        await img.decode();
        if (!img.currentSrc.endsWith('.avif')) throw new Error(`Unexpected image format for ${img.currentSrc}`);
      }
    }, selector, expectedWidth);
    await p.keyboard.press('Escape');
    await frame.waitForFunction((selector, link) => !document.querySelector(selector).open &&
      document.activeElement === document.querySelector(link), {}, selector, link);
    await frame.waitForFunction(hasKeyboardFocus, { timeout: 3000 }, link, 'marker');
    await frame.click(link);
    await frame.waitForFunction(selector => {
      const sheet = document.querySelector(selector);
      return sheet.open && sheet.querySelector('.sheet-body').scrollTop === 0;
    }, {}, selector);
    await frame.click(`${selector} .close`);
    await frame.waitForFunction(selector => !document.querySelector(selector).open, {}, selector);
  }
};
// Swipe file sheet: 4/3/2 columns, every image loads, motions resolve and play, filters hide the rest, no sideways overflow.
const checkSwipe = async (frame, label, cols) => {
  await frame.click('[data-open="swipe"]');
  await frame.waitForFunction(() => document.getElementById('swipe').open);
  const r = await frame.evaluate(async () => {
    const close = document.querySelector('#swipe .close').getBoundingClientRect();
    const title = document.querySelector('#swipe-title').getBoundingClientRect();
    const sameDismiss = close.width === 32 && parseFloat(getComputedStyle(document.querySelector('#swipe .close')).borderRadius) >= 16;
    const centred = Math.abs(title.left + title.width / 2 - innerWidth / 2) < 1;
    const meta = document.querySelector('#swipe .meta-row');
    const metaOk = !meta.offsetParent || (meta.scrollWidth <= meta.clientWidth && meta.getBoundingClientRect().right < title.left);
    const body = document.querySelector('#swipe .swipe-body');
    for (let y = 0; y <= body.scrollHeight; y += 300) { body.scrollTop = y; await new Promise(r => setTimeout(r, 60)); }
    // Motions load lazily; give slow loads up to 8s before calling it a failure.
    for (let t = 0; t < 80 && document.querySelectorAll('#swipe .motion-stage.is-ready').length < document.querySelectorAll('#swipe [data-motion]').length; t++) await new Promise(r => setTimeout(r, 100));
    const items = [...document.querySelectorAll('#swipe .swipe-item')];
    const lefts = new Set(items.map(i => Math.round(i.getBoundingClientRect().left)));
    const imgs = [...document.querySelectorAll('#swipe img')];
    const motions = document.querySelectorAll('#swipe [data-motion]').length;
    const ready = document.querySelectorAll('#swipe .motion-stage.is-ready').length;
    document.querySelector('#swipe .swipe-chip[data-filter="motion"]').click();
    const shown = items.filter(i => !i.hidden).length;
    document.querySelector('#swipe .swipe-chip[data-filter="all"]').click();
    return { sameDismiss, centred, metaOk, cols: lefts.size, broken: imgs.filter(i => !i.complete || !i.naturalWidth).length, motions, ready, shown,
      overflow: body.scrollWidth > body.clientWidth + 1 };
  });
  const bad = [];
  if (r.cols !== cols) bad.push(`${r.cols} columns, want ${cols}`);
  if (r.broken) bad.push(`${r.broken} images not loaded`);
  if (r.ready !== r.motions) bad.push(`${r.ready}/${r.motions} motions ready`);
  if (r.shown !== r.motions) bad.push(`Motion filter shows ${r.shown}`);
  if (r.overflow) bad.push('sideways overflow');
  if (!r.sameDismiss) bad.push('dismiss button is not the shared 32px round one');
  if (!r.centred) bad.push('title not centred on the page');
  if (!r.metaOk) bad.push('greeting/time/visitors row clipped or touching the title');
  const firstMedia = '#swipe .swipe-item:nth-child(1) .swipe-media';
  await frame.click(firstMedia);
  await frame.waitForFunction(() => document.getElementById('swipe-viewer').open);
  await new Promise(resolve => setTimeout(resolve, 320));
  const viewer = await frame.evaluate(() => ({
    title: document.getElementById('swipe-viewer-title').textContent,
    count: document.getElementById('swipe-viewer-count').textContent,
    image: document.querySelector('#swipe-viewer-art img')?.currentSrc || '',
    size: document.querySelector('#swipe-viewer-art').getBoundingClientRect().width,
    close: document.activeElement === document.querySelector('#swipe-viewer .viewer-close'),
  }));
  if (viewer.title !== 'Greptile (YC)' || !viewer.image || viewer.size <= 0 || !viewer.close) bad.push('tile preview did not open with image and focus');
  if (!viewer.image.endsWith('.avif') && !viewer.image.endsWith('.webp')) bad.push('preview image is not an optimized format');
  if (label === '1600px') await p.screenshot({ path: S + '/qa-swipe-viewer.png' });
  await frame.click('#swipe-viewer [data-viewer-step="next"]');
  await frame.waitForFunction(() => document.getElementById('swipe-viewer-count').textContent.startsWith('2 /'));
  await p.keyboard.press('ArrowRight');
  await frame.waitForFunction(() => document.getElementById('swipe-viewer-count').textContent.startsWith('3 /'));
  await p.keyboard.press('Escape');
  await frame.waitForFunction(() => !document.getElementById('swipe-viewer').open);
  const focusRestored = await frame.evaluate(() => document.activeElement === document.querySelector('#swipe .swipe-item:nth-child(3) .swipe-media'));
  if (!focusRestored) bad.push('closing the preview did not restore tile focus');
  await frame.click('#swipe .swipe-item:nth-child(3) .swipe-media');
  await frame.waitForFunction(() => document.getElementById('swipe-viewer').open && document.querySelector('#swipe-viewer-art .motion-stage'));
  if (label === '1600px') await p.screenshot({ path: S + '/qa-swipe-motion-viewer.png' });
  await p.keyboard.press('Escape');
  await frame.waitForFunction(() => !document.getElementById('swipe-viewer').open);
  await frame.click('#swipe .close');
  await frame.waitForFunction(() => !document.getElementById('swipe').open);
  return `${label} swipe file: ${bad.length ? 'FAIL ' + bad.join('; ') : 'OK'}`;
};
for (const w of [1600, 1440, 1024, 800]) {
  await p.setViewport({ width: w, height: 900 });
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
  console.log(await check(p.mainFrame(), w + 'px'));
  const sheetWidth = { 1600: 1173, 1440: 1173, 1024: 834, 800: 752 }[w];
  if (sheetWidth) {
    await checkCaseStudies(p.mainFrame(), sheetWidth);
    console.log(`${w}px case studies: OK (${sheetWidth}px sheet)`);
  }
  console.log(await checkSwipe(p.mainFrame(), w + 'px', w < 900 ? 3 : 4));
}
await p.setViewport({ width: 500, height: 900 }); await p.goto(`${BASE}/notes/phone-frame.html`, { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 800));
console.log(await check(p.frames()[1], '390px phone'));
await checkCaseStudies(p.frames()[1], 390);
console.log('390px case studies: OK');
console.log(await checkSwipe(p.frames()[1], '390px phone', 2));
await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 }); await p.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } document.querySelector('.note-paper').scrollIntoView({ block: 'center' }); }); await new Promise(r => setTimeout(r, 600));
await p.screenshot({ path: S + '/qa-1440.png' });
console.log('errors:', errs.length ? errs.join('\n') : 'none');
await b.close();
