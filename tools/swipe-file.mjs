// Swipe file build. Run: npm run swipe
// 1. Images: Figma exports at 4× (media-src/swipe-file/frames/<node>.png, from the frame "Swiple file / media",
//    node 322:21609) become AVIF + WebP at several widths in assets/media/swipe-file/. The largest width (1600)
//    is there for the full-size preview; the grid only ever asks for the small ones.
// 2. Motions: Motion Studio exports (media-src/swipe-file/buildojo-final-motions-json/…/*.motion.json) are
//    trimmed to what the player needs and written as assets/media/swipe-file/<name>.motion.json.
// 3. The grid markup is written into v2/index.html between <!-- swipe:start --> and <!-- swipe:end -->.
// Edit titles, subtitles and filters in ITEMS below, then run the script again.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'media-src/swipe-file');
const OUT = path.join(ROOT, 'assets/media/swipe-file');
const PAGE = path.join(ROOT, 'v2/index.html');
const MOTIONS = path.join(SRC, 'buildojo-final-motions-json');

// The filter chips, in Figma order. "all" is implicit.
export const FILTERS = [['app', 'App'], ['web', 'Web'], ['dashboard', 'Dashboard'], ['graphic', 'Graphic'], ['motion', 'Motion']];

// Every tile, in grid order. Titles and subtitles are placeholders until Satyam sends real copy.
// image: Figma node id (file name in frames/). crop: [left, top, width, height] in export pixels, when the
// export carries a shadow or overflow past the frame edge. motion: export file under MOTIONS.
const ITEMS = [
  { image: '341-20900', title: 'Greptile (YC)', sub: 'Billing interface', filter: 'dashboard' },
  { image: '322-21610', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { motion: 'buildojo-visuals-set2/buildojo-visual-1-chat-insight.motion.json', title: 'Buildojo', sub: 'Chat insight', filter: 'motion' },
  { image: '341-26974', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '341-20926', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '341-20983', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '341-25227', title: 'Buildojo', sub: 'Final call to action', filter: 'web' },
  { motion: 'buildojo-visuals-set3/buildojo-visual-1-cohort-schedule.motion.json', title: 'Buildojo', sub: 'Cohort schedule', filter: 'motion' },
  { image: '341-24875', title: 'Buildojo', sub: 'Pricing', filter: 'web' },
  { image: '341-27159', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '348-21126', title: 'Illustration', sub: 'Graphic', filter: 'graphic' },
  { image: '341-21261', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { motion: 'buildojo-visuals-set2/buildojo-visual-2-terminal-deploy.motion.json', title: 'Buildojo', sub: 'Terminal deploy', filter: 'motion' },
  { image: '348-21409', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '348-21525', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '348-21198', title: 'Concierge', sub: 'Graphic', filter: 'graphic' },
  { image: '348-21896', title: 'Dashboard', sub: 'Dashboard interface', filter: 'dashboard' },
  { motion: 'buildojo-visuals-set3/buildojo-visual-2-mentorship.motion.json', title: 'Buildojo', sub: 'Mentorship', filter: 'motion' },
  { image: '348-21701', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '348-21254', title: 'Scale', sub: 'Graphic', filter: 'graphic' },
  { image: '348-24245', title: 'Analytics', sub: 'Web', filter: 'web', crop: [7, 5, 1600, 1097] },
  { motion: 'buildojo-visuals-set2/buildojo-visual-3-forum-feedback.motion.json', title: 'Buildojo', sub: 'Forum feedback', filter: 'motion' },
  { image: '348-27713', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '348-21297', title: 'Slide', sub: 'Graphic', filter: 'graphic' },
  { image: '348-27833', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '348-28374', title: 'Dashboard', sub: 'Dashboard interface', filter: 'dashboard' },
  { motion: 'buildojo-visuals-set3/buildojo-visual-3-team-placement.motion.json', title: 'Buildojo', sub: 'Team placement', filter: 'motion' },
  { image: '348-27770', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '353-30613', title: 'Marketing page', sub: 'Web', filter: 'web' },
  { image: '348-29780', title: 'Quick actions', sub: 'App interface', filter: 'app' },
  { image: '353-29985', title: 'Web app', sub: 'App interface', filter: 'app' },
  { motion: 'buildojo-visuals-set2/buildojo-visual-4-payments.motion.json', title: 'Buildojo', sub: 'Payments', filter: 'motion' },
  { image: '353-30943', title: 'Dashboard', sub: 'Dashboard interface', filter: 'dashboard' },
  { image: '353-30294', title: 'Slide', sub: 'Graphic', filter: 'graphic' },
  { image: '353-30306', title: 'Slide', sub: 'Graphic', filter: 'graphic' },
  { motion: 'buildojo-visuals-set2/buildojo-visual-5-weekly-users.motion.json', title: 'Buildojo', sub: 'Weekly users', filter: 'motion' },
  { image: '356-49790', title: 'Dashboard', sub: 'Dashboard interface', filter: 'dashboard', crop: [1, 1, 1600, 1097] },
  { image: '353-31462', title: 'Post', sub: 'Graphic', filter: 'graphic' },
  { image: '356-49663', title: 'Marketing page', sub: 'Web', filter: 'web' },
];

// Grid tiles are about 235px wide at 1024 and 330px at the 1440 cap; previews go much larger.
const WIDTHS = [400, 600, 800, 1200, 1600];
const SIZES = '(max-width: 719px) 50vw, (max-width: 899px) 33vw, 25vw';
// Same settings as the "screen" profile in tools/images.mjs (tested on UI screenshots, DESIGN.md).
const AVIF = { quality: 66, effort: 6, chromaSubsampling: '4:4:4' };
const WEBP = { quality: 86, effort: 6 };

const slug = s => s.split('/').pop().replace(/\.motion\.json$/, '').replace(/^buildojo-visual-\d-/, 'buildojo-');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

async function buildImage(item) {
  let img = sharp(path.join(SRC, 'frames', `${item.image}.png`));
  if (item.crop) { const [left, top, width, height] = item.crop; img = img.extract({ left, top, width, height }); }
  const master = await img.png().toBuffer();
  const { width, height } = await sharp(master).metadata();
  const name = `sf-${item.image}`;
  let bytes = 0;
  for (const w of WIDTHS.filter(w => w <= width)) {
    const resized = sharp(master).resize(w, Math.round(w * height / width), { kernel: 'lanczos3' });
    for (const [fmt, opts] of [['avif', AVIF], ['webp', WEBP]]) {
      const buf = await resized.clone()[fmt](opts).toBuffer();
      await fs.writeFile(path.join(OUT, `${name}-${w}.${fmt}`), buf);
      if (fmt === 'avif' && w === 600) bytes = buf.length;
    }
  }
  return { name, w: width, h: height, bytes };
}

// Motion Studio v2 export → { w, h, bg, len, html, tracks: [[path, { o|s|x|y|r: [t, v, t, v, …] }]] }.
// Every key in these exports is linear, so the easing names are dropped and pairs are flattened.
async function buildMotion(item) {
  const raw = JSON.parse(await fs.readFile(path.join(MOTIONS, item.motion), 'utf8'));
  const card = raw.art.cards[0];
  const cfg = JSON.parse(raw.config.json).cards[0];
  const tracks = Object.entries(cfg.layers).map(([p, layer]) => [p, Object.fromEntries(
    Object.entries(layer.k).map(([prop, keys]) => [prop, keys.flatMap(([t, v]) => [+t.toFixed(3), +(+v).toFixed(2)])]),
  )]);
  const out = { w: raw.art.card.W, h: raw.art.card.H, bg: card.bg, len: +cfg.len, html: card.html, tracks };
  const name = slug(item.motion);
  const json = JSON.stringify(out);
  await fs.writeFile(path.join(OUT, `${name}.motion.json`), json);
  return { name, w: out.w, h: out.h, bg: out.bg, bytes: Buffer.byteLength(json) };
}

function tile(item, built) {
  const caption = `<div class="swipe-caption"><p class="c-strong">${esc(item.title)}</p><p class="c-muted">${esc(item.sub)}</p></div>`;
  if (item.motion) {
    return `<article class="swipe-item" data-filter="motion"><div class="swipe-media is-motion" style="aspect-ratio: ${built.w} / ${built.h}; --motion-bg: ${built.bg}" data-motion="../assets/media/swipe-file/${built.name}.motion.json" role="img" aria-label="${esc(item.title)}, ${esc(item.sub)} (animation)"></div>${caption}</article>`;
  }
  const base = `../assets/media/swipe-file/${built.name}`;
  const ws = WIDTHS.filter(w => w <= built.w);
  const set = fmt => ws.map(w => `${base}-${w}.${fmt} ${w}w`).join(', ');
  return `<article class="swipe-item" data-filter="${item.filter}"><div class="swipe-media"><picture><source type="image/avif" srcset="${set('avif')}" sizes="${SIZES}"><source type="image/webp" srcset="${set('webp')}" sizes="${SIZES}"><img src="${base}-800.webp" width="${built.w / 4}" height="${Math.round(built.h / 4 * 10) / 10}" alt="${esc(item.title)}, ${esc(item.sub)}" loading="lazy" decoding="async" data-resolve></picture></div>${caption}</article>`;
}

await fs.mkdir(OUT, { recursive: true });
const tiles = [];
let total = 0;
for (const item of ITEMS) {
  const built = item.motion ? await buildMotion(item) : await buildImage(item);
  total += built.bytes;
  console.log(`${built.name.padEnd(28)} ${item.motion ? 'motion json' : 'avif @600 '} ${(built.bytes / 1024).toFixed(0)}KB`);
  tiles.push(tile(item, built));
}
console.log(`grid weight on a retina screen ≈ ${(total / 1024).toFixed(0)}KB`);

const chips = [['all', 'All'], ...FILTERS].map(([key, label], i) =>
  `<button class="swipe-chip" type="button" data-filter="${key}" aria-pressed="${i === 0}">${label}</button>`).join('');
const block = `<!-- swipe:start (generated by tools/swipe-file.mjs: edit there, then npm run swipe) -->
    <div class="sheet-body swipe-body">
      <div class="swipe-filters" role="group" aria-label="Filter the swipe file">${chips}</div>
      <div class="swipe-grid">
        ${tiles.join('\n        ')}
      </div>
    </div>
    <!-- swipe:end -->`;
const page = await fs.readFile(PAGE, 'utf8');
const next = page.replace(/<!-- swipe:start[\s\S]*?<!-- swipe:end -->/, block);
if (next === page && !page.includes('swipe:start')) throw new Error('v2/index.html has no <!-- swipe:start --> marker');
await fs.writeFile(PAGE, next);
