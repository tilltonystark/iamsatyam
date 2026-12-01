// Image pipeline for v2. Run: npm run images
// Reads masters from media-src/ (Figma exports at 3× or original uploads), crops each to exactly what
// Figma shows, and writes AVIF + WebP at 1×, 2× and 3× of the slot's CSS width to assets/media/.
// Also writes assets/media/manifest.json, which lists every size so pages can build their srcset.
// Rules and the research behind them: DESIGN.md → Images.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'media-src');
const OUT = path.join(ROOT, 'assets/media');

// Encoding profiles, tested on our own screenshots (DESIGN.md).
const PROFILES = {
  photo:  { avif: { quality: 58, effort: 6 },                         webp: { quality: 80, effort: 6 } },
  screen: { avif: { quality: 66, effort: 6, chromaSubsampling: '4:4:4' }, webp: { quality: 86, effort: 6 } },
  flat:   { avif: { quality: 70, effort: 6, chromaSubsampling: '4:4:4' }, webp: { nearLossless: true, quality: 60, effort: 6 } },
};

// crop: the visible part of the master as fractions {x, y, w, h}, from Figma's image transform.
// slot: the CSS size Figma shows it at. max: largest density (full-width images stop at 2×).
const HOME = [
  { name: 'video-card', src: 'home/video-card.png', slot: [235, 156], profile: 'photo', crop: { x: .0205, y: .002, w: .959, h: .99 }, tint: { r: 3, g: 26, b: 44, alpha: .16 } },
  { name: 'swipe-cover', src: 'home/swipe-cover@3x.png', slot: [235, 178], profile: 'flat' },
  // Sidebar social icons (Figma 453:28963), 18px squares.
  { name: 'social-x', src: 'home/social-x@3x.png', slot: [18, 18], profile: 'flat' },
  { name: 'social-linkedin', src: 'home/social-linkedin@3x.png', slot: [18, 18], profile: 'flat' },
  { name: 'about-badge', src: 'home/about-badge@3x.png', slot: [169, 259], profile: 'flat' },
  // Case study covers (Figma "Cover", 385:57750): each cover is one composed frame, exported at 3×.
  // Zorro and VerteraHealth carry a 3px shadow margin; the crop trims it back to the frame.
  { name: 'cover-jumbo', src: 'home/cover-jumbo@3x.png', slot: [540, 378], profile: 'screen' },
  { name: 'cover-zorro', src: 'home/cover-zorro@3x.png', slot: [540, 378], profile: 'screen', crop: { x: 3 / 1626, y: 3 / 1140, w: 1620 / 1626, h: 1134 / 1140 } },
  { name: 'cover-vertera', src: 'home/cover-vertera@3x.png', slot: [540, 378], profile: 'screen', crop: { x: 3 / 1626, y: 3 / 1140, w: 1620 / 1626, h: 1134 / 1140 } },
  { name: 'process-problem', src: 'home/process-problem@3x.png', slot: [89, 42], profile: 'flat' },
  { name: 'process-research', src: 'home/process-research@3x.png', slot: [88, 42], profile: 'flat' },
  { name: 'process-sketch', src: 'home/process-sketch@3x.png', slot: [88, 43], profile: 'flat' },
  { name: 'process-create', src: 'home/process-create@3x.png', slot: [67, 42], profile: 'flat' },
  { name: 'process-review', src: 'home/process-review@3x.png', slot: [67, 42], profile: 'flat' },
  // Paper texture: shipped as-is; the page blends it like Figma does (luminosity, 64%) in home.css.
  { name: 'note-paper', src: 'home/note-texture.png', slot: [647, 499], profile: 'photo', crop: { x: 0, y: 0, w: 1, h: .4321 } },
  // Pin: the transparent source, cropped the way Figma crops it.
  { name: 'note-pin', src: 'home/note-pin.png', slot: [50, 38], profile: 'flat', crop: { x: .2953, y: .3017, w: .4093, h: .3130 } },
  { name: 'photo-calisthenics', src: 'home/photo-calisthenics.png', slot: [158, 184], profile: 'photo', crop: { x: .0012, y: 0, w: .9976, h: 1 } },
  { name: 'photo-reading', src: 'home/photo-reading.png', slot: [200, 233], profile: 'photo', crop: { x: .0016, y: .0227, w: .9696, h: .8483 } },
  { name: 'photo-writing', src: 'home/photo-writing.png', slot: [136, 159], profile: 'photo', crop: { x: .1247, y: 0, w: .5755, h: .9491 } },
  { name: 'photo-running', src: 'home/photo-running.png', slot: [165, 191], profile: 'photo', crop: { x: .2065, y: .2409, w: .5655, h: .4948 } },
];

const CASE_STUDIES = [
  ['jumbo-hero', 786],
  ['jumbo-ludo', 786],
  ['jumbo-handoff', 786],
  ['jumbo-wallet', 786],
  ['zorro-hero', 786],
  ['zorro-tests', 786],
  ['zorro-bulk', 786, 174],
  ['zorro-run-detail', 786, 491],
  ['zorro-setup', 786],
  ['zorro-agent-working', 385, 268],
  ['zorro-agent-input', 385, 268],
  ['zorro-stages', 385],
  ['zorro-credentials', 385],
  ['zorro-report-before', 385],
  ['zorro-report-after', 385],
  ['zorro-options', 786, 288],
  ['zorro-evidence', 786, 197],
  ['zorro-state-empty', 385, 241],
  ['zorro-state-suite', 385, 241],
  ['zorro-state-no-results', 385, 241],
  ['zorro-state-run-failed', 385, 241],
  ['vertera-hero', 786],
].map(([name, width, height = 440]) => ({
  name,
  src: `case-studies/${name}@3x.png`,
  slot: [width, height],
  profile: 'screen',
  // Full-width artwork grows to 1125 CSS px when the site reaches its cap.
  widths: width === 786 ? [393, 786, 1125, 1572, 2250] : [385, 557, 770, 1155],
})).concat([
  // Testimonial portrait: Suchit, Zorro's founder (photo he shared, screenshot frame trimmed).
  { name: 'zorro-suchit', src: 'case-studies/zorro-suchit.png', slot: [40, 40], profile: 'photo' },
]);

async function build(entry, group) {
  const input = path.join(SRC, entry.src);
  const meta = await sharp(input).metadata();
  const c = entry.crop || { x: 0, y: 0, w: 1, h: 1 };
  const region = {
    left: Math.round(c.x * meta.width), top: Math.round(c.y * meta.height),
    width: Math.round(c.w * meta.width), height: Math.round(c.h * meta.height),
  };
  region.width = Math.min(region.width, meta.width - region.left);
  region.height = Math.min(region.height, meta.height - region.top);

  let base = sharp(input).extract(region);
  if (entry.paper) {
    const tex = await base.grayscale().resize(entry.slot[0] * 2, entry.slot[1] * 2, { fit: 'fill' }).ensureAlpha(entry.paper.opacity).png().toBuffer();
    base = sharp({ create: { width: entry.slot[0] * 2, height: entry.slot[1] * 2, channels: 3, background: entry.paper.bg } }).composite([{ input: tex }]);
  }
  if (entry.tint) {
    const buf = await base.png().toBuffer(); const m = await sharp(buf).metadata();
    const t = entry.tint;
    base = sharp(buf).composite([{ input: { create: { width: m.width, height: m.height, channels: 4, background: { r: t.r, g: t.g, b: t.b, alpha: t.alpha } } } }]);
  }
  const master = await base.png().toBuffer();
  const mm = await sharp(master).metadata();

  const [sw, sh] = entry.slot;
  const widths = [];
  const requestedWidths = entry.widths || Array.from({ length: entry.max || 3 }, (_, i) => sw * (i + 1));
  for (const requestedWidth of requestedWidths) {
    const w = Math.min(requestedWidth, mm.width);
    if (!widths.includes(w)) widths.push(w);
  }
  const p = PROFILES[entry.profile];
  const files = [];
  for (const w of widths) {
    const h = Math.round(w * sh / sw);
    const resized = sharp(master).resize(w, h, { fit: 'cover', kernel: 'lanczos3' });
    for (const fmt of ['avif', 'webp']) {
      const file = `${entry.name}-${w}.${fmt}`;
      const buf = await resized.clone()[fmt](p[fmt]).toBuffer();
      await fs.writeFile(path.join(OUT, group, file), buf);
      files.push({ file, bytes: buf.length });
    }
  }
  return { w: sw, h: sh, widths, files };
}

const manifest = {};
for (const [group, list] of Object.entries({ home: HOME, 'case-studies': CASE_STUDIES })) {
  await fs.mkdir(path.join(OUT, group), { recursive: true });
  manifest[group] = {};
  for (const e of list) {
    manifest[group][e.name] = await build(e, group);
    const r = manifest[group][e.name];
    const best = r.files.filter(f => f.file.endsWith('.avif')).map(f => `${(f.bytes / 1024).toFixed(0)}KB`).join(' / ');
    console.log(`${group}/${e.name.padEnd(20)} ${r.widths.join(', ').padEnd(14)} avif ${best}`);
  }
}
await fs.writeFile(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
