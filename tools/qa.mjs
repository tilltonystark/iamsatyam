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
  const blocks = ['.about', '#work .feature:nth-child(1)', '#work .feature:nth-child(2)', '#work .feature:nth-child(3)', '.process', '.note-paper', '.photos'].map(s => [s, document.querySelector(s).getBoundingClientRect()]);
  for (let i = 1; i < blocks.length; i++) if (blocks[i][1].top < blocks[i - 1][1].bottom - 0.5) issues.push(`overlap ${blocks[i - 1][0]} / ${blocks[i][0]}`);
  const R = s => document.querySelector(s).getBoundingClientRect();
  const gaps = { 'about→zorro': [R('.about').bottom, R('#work .feature:nth-child(1)').top, 32], 'zorro→jumbo': [R('#work .feature:nth-child(1)').bottom, R('#work .feature:nth-child(2)').top, 24], 'jumbo→vertera': [R('#work .feature:nth-child(2)').bottom, R('#work .feature:nth-child(3)').top, 24], 'vertera→process': [R('#work').bottom, R('.process').top, 44], 'process→note': [R('.process').bottom, R('.note-paper').top, 44] };
  for (const [k, [a, z, want]] of Object.entries(gaps)) if (Math.abs(z - a - want) > 1) issues.push(`${k} is ${Math.round(z - a)}px, expected ${want}px`);
  const pols = [...document.querySelectorAll('.polaroid')].map(e => e.getBoundingClientRect());
  const vis = Math.min(...pols.map(r => r.top)) - document.querySelector('.note-paper').getBoundingClientRect().bottom;
  if (Math.abs(vis - 44) > 2) issues.push(`polaroids are ${Math.round(vis)}px under the note, expected about 44px`);
  const broken = [...document.images].filter(i => !i.closest('[hidden], dialog:not([open])') && (!i.complete || !i.naturalWidth)).map(i => i.src.split('/').pop());
  if (broken.length) issues.push('images not loaded: ' + broken.join(', '));
  // text clipped: any text element wider than its scroll box
  const clipped = [...document.querySelectorAll('p, h1, h2, span, figcaption, a, li')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map(e => e.className || e.tagName);
  if (clipped.length) issues.push('clipped text: ' + clipped.slice(0, 5).join(', '));
  const dot = document.querySelector('.nav-dot').getBoundingClientRect(), cur = document.querySelector('.rail-nav [aria-current]').getBoundingClientRect();
  if (Math.abs((dot.top + dot.height / 2) - (cur.top + cur.height / 2)) > 2) issues.push('nav dot not beside the active item');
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
  for (const project of ['jumbo', 'zorro', 'vertera']) {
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
      if (closeBox.width !== 32 || closeBox.height !== 32 || getComputedStyle(close).borderRadius !== '4px') {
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
for (const w of [1600, 1440, 1024, 800]) {
  await p.setViewport({ width: w, height: 900 });
  await p.goto('http://127.0.0.1:4186/v2/', { waitUntil: 'networkidle0' });
  console.log(await check(p.mainFrame(), w + 'px'));
  const sheetWidth = { 1600: 1173, 1440: 1173, 1024: 834, 800: 752 }[w];
  if (sheetWidth) {
    await checkCaseStudies(p.mainFrame(), sheetWidth);
    console.log(`${w}px case studies: OK (${sheetWidth}px sheet)`);
  }
}
await p.setViewport({ width: 500, height: 900 }); await p.goto('http://127.0.0.1:4186/notes/phone-frame.html', { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 800));
console.log(await check(p.frames()[1], '390px phone'));
await checkCaseStudies(p.frames()[1], 390);
console.log('390px case studies: OK');
await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 }); await p.goto('http://127.0.0.1:4186/v2/', { waitUntil: 'networkidle0' });
await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } document.querySelector('.note-paper').scrollIntoView({ block: 'center' }); }); await new Promise(r => setTimeout(r, 600));
await p.screenshot({ path: S + '/qa-1440.png' });
console.log('errors:', errs.length ? errs.join('\n') : 'none');
await b.close();
