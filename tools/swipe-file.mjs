// Swipe file build. Run: npm run swipe
// 1. Images: Figma exports at 4× (media-src/swipe-file/frames/<node>.png, from the frame "Swiple file / media",
//    node 322:21609) become AVIF + WebP at several widths in assets/media/swipe-file/.
// 2. Motions: Motion Studio exports (media-src/swipe-file/buildojo-final-motions-json/…/*.motion.json) are
//    trimmed to what the player needs and written as assets/media/swipe-file/<name>.motion.json.
// 3. The homepage work section is written into index.html between <!-- work:start --> and <!-- work:end -->:
//    one piece of work per row, grouped by project, each group's title and description under its images.
// Edit GROUPS below (titles and descriptions are drafts until Satyam confirms them), then run the script again.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'media-src/swipe-file');
const OUT = path.join(ROOT, 'assets/media/swipe-file');
const PAGE = path.join(ROOT, 'index.html');
const MOTIONS = path.join(SRC, 'buildojo-final-motions-json');
const SKIP_BUILD = process.argv.includes('--markup-only');

// image: Figma node id (file name in frames/). crop: [left, top, width, height] in export pixels.
// motion: export file under MOTIONS. alt: what the picture shows.
const GROUPS = [
  { id: 'buildojo', title: 'Buildojo', text: 'A year-long program where founders learn to build by shipping. I designed the website, from the first pitch to the final call to action.', items: [
    { image: '341-24875', alt: 'Four belts, one year: the program timeline with a belt for each stage' },
    { image: '341-21261', alt: 'Program investment: a chart of what founders pay as they progress' },
    { image: '341-26974', alt: 'Support grows with the stakes: cohort sessions, a founder mentor and team help' },
    { image: '341-20926', alt: 'Monitoring progress as stakes increase: a progress chart on a soft gradient' },
    { image: '353-31462', alt: 'Are you ready? A lime green call to join, next to photos of founders at work' },
    { image: '353-30306', alt: 'We asked AI what Buildojo students would look like in the 80s' },
    { image: '341-25227', alt: 'Still deciding? Talk to us: a dark footer with a line drawing of a dojo' },
  ] },
  { id: 'buildojo-motion', title: 'Buildojo product visuals', text: 'Short loops that show what happens inside the program, used across the site in place of screenshots.', items: [
    { motion: 'buildojo-visuals-set2/buildojo-visual-1-chat-insight.motion.json', alt: 'Chat insight' },
    { motion: 'buildojo-visuals-set3/buildojo-visual-1-cohort-schedule.motion.json', alt: 'Cohort schedule' },
    { motion: 'buildojo-visuals-set2/buildojo-visual-2-terminal-deploy.motion.json', alt: 'Terminal deploy' },
    { motion: 'buildojo-visuals-set3/buildojo-visual-2-mentorship.motion.json', alt: 'Mentorship' },
    { motion: 'buildojo-visuals-set2/buildojo-visual-3-forum-feedback.motion.json', alt: 'Forum feedback' },
    { motion: 'buildojo-visuals-set3/buildojo-visual-3-team-placement.motion.json', alt: 'Team placement' },
    { motion: 'buildojo-visuals-set2/buildojo-visual-4-payments.motion.json', alt: 'Payments' },
    { motion: 'buildojo-visuals-set2/buildojo-visual-5-weekly-users.motion.json', alt: 'Weekly users' },
  ] },
  { id: 'legal', title: 'AI front desk for law firms', text: 'An assistant that answers calls, books consultations and keeps every case in one view. I designed the product and the visuals that explain it.', items: [
    { image: '348-28374', alt: 'A call transcript next to the call summary for an estate planning inquiry' },
    { image: '353-30943', alt: 'The inbox, a draft reply and a call, side by side' },
    { image: '348-29780', alt: 'Your work today: the tasks the assistant prepared, ready to approve' },
    { image: '353-29985', alt: 'Three document requests, each with its checklist' },
    { image: '348-21297', alt: 'Every case in one view: folders gathered around one centre' },
    { image: '348-21126', alt: 'Records updated: tools connected around a central status' },
    { image: '348-21198', alt: 'Enquiries routed to one number and a consultation booked' },
    { image: '348-21254', alt: 'Queries answered, follow-up calls and texts around a client card' },
    { image: '341-27159', alt: 'Security and control: approved playbooks, protected data and human escalation' },
  ] },
  { id: 'greptile', title: 'Greptile (YC)', text: 'Billing and usage for an AI code reviewer, so teams can see what they spend and where.', items: [
    { image: '341-20900', alt: 'Greptile billing: feature usage costs and a table of active developers' },
  ] },
  { id: 'slidesai', title: 'SlidesAI', text: 'How it works: install, customise and share a deck without leaving Google Slides.', items: [
    { image: '356-49663', alt: 'Create, customise and launch: three steps, each with a small product view' },
  ] },
  { id: 'scrapys', title: 'Scrapy’s', text: 'Blog and contact pages for a studio website.', items: [
    { image: '348-27770', alt: 'Scrapy’s blog page with the latest post' },
    { image: '348-27833', alt: 'Scrapy’s contact page: let’s build something worth talking about' },
  ] },
  { id: 'swipe-file', title: 'Swipe file', text: 'Pages, dashboards and explorations from other projects.', items: [
    { image: '322-21610', alt: 'A dark landing page for a creative platform with three 3D objects' },
    { image: '341-20983', alt: 'Creative assets for creative thinkers: a hero with a collage of images' },
    { image: '348-21525', alt: 'Dev Labs: where builders get discovered' },
    { image: '353-30613', alt: 'Hiring through resumes is broken: a hiring page with builder profiles' },
    { image: '348-27713', alt: 'A works page in a green frame' },
    { image: '348-21409', alt: 'Tailored analytics for businesses: a dark product page' },
    { image: '348-21701', alt: 'Everything you need to run reporting at scale: a grid of features' },
    { image: '348-24245', alt: 'Empower your decisions with smart analytics: a hero with a dark dashboard', crop: [7, 5, 1600, 1097] },
    { image: '348-21896', alt: 'An analytics dashboard with spend and sales charts' },
    { image: '356-49790', alt: 'An appraisal overview dashboard for HR', crop: [1, 1, 1600, 1097] },
  ] },
];

// One piece per row: the image is as wide as the content column (cols 5–12, ≈924px at the 1440 cap).
const WIDTHS = [400, 600, 800, 1200, 1600];
const SIZES = '(max-width: 899px) calc(100vw - 32px), min(64vw, 924px)';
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
  if (!SKIP_BUILD) {
    for (const w of WIDTHS.filter(w => w <= width)) {
      const resized = sharp(master).resize(w, Math.round(w * height / width), { kernel: 'lanczos3' });
      for (const [fmt, opts] of [['avif', AVIF], ['webp', WEBP]]) {
        await fs.writeFile(path.join(OUT, `${name}-${w}.${fmt}`), await resized.clone()[fmt](opts).toBuffer());
      }
    }
  }
  return { name, w: width, h: height };
}

async function buildMotion(item) {
  const raw = JSON.parse(await fs.readFile(path.join(MOTIONS, item.motion), 'utf8'));
  const card = raw.art.cards[0];
  const cfg = JSON.parse(raw.config.json).cards[0];
  const tracks = Object.entries(cfg.layers).map(([p, layer]) => [p, Object.fromEntries(
    Object.entries(layer.k).map(([prop, keys]) => [prop, keys.flatMap(([t, v]) => [+t.toFixed(3), +(+v).toFixed(2)])]),
  )]);
  const out = { w: raw.art.card.W, h: raw.art.card.H, bg: card.bg, len: +cfg.len, html: card.html, tracks };
  const name = slug(item.motion);
  if (!SKIP_BUILD) await fs.writeFile(path.join(OUT, `${name}.motion.json`), JSON.stringify(out));
  return { name, w: out.w, h: out.h, bg: out.bg };
}

// The caption the full-screen viewer reads: project title, then what this piece shows.
const caption = (group, item) => `<div class="swipe-caption" hidden><p>${esc(group.title)}</p><p>${esc(item.alt)}</p></div>`;

function piece(group, item, built, first) {
  if (item.motion) {
    return `<article class="swipe-item" data-filter="${group.id}"><div class="swipe-media is-motion" style="aspect-ratio: ${built.w} / ${built.h}; --motion-bg: ${built.bg}" data-motion="assets/media/swipe-file/${built.name}.motion.json" role="img" aria-label="${esc(group.title)}: ${esc(item.alt)} (animation)"></div>${caption(group, item)}</article>`;
  }
  const base = `assets/media/swipe-file/${built.name}`;
  const set = fmt => WIDTHS.filter(w => w <= built.w).map(w => `${base}-${w}.${fmt} ${w}w`).join(', ');
  const load = first ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<article class="swipe-item" data-filter="${group.id}"><div class="swipe-media"><picture><source type="image/avif" srcset="${set('avif')}" sizes="${SIZES}"><source type="image/webp" srcset="${set('webp')}" sizes="${SIZES}"><img src="${base}-1200.webp" width="${built.w / 4}" height="${Math.round(built.h / 4 * 10) / 10}" alt="${esc(item.alt)}" ${load} decoding="async" data-resolve></picture></div>${caption(group, item)}</article>`;
}

await fs.mkdir(OUT, { recursive: true });
const groups = [];
let first = true;
for (const group of GROUPS) {
  const pieces = [];
  for (const item of group.items) {
    const built = item.motion ? await buildMotion(item) : await buildImage(item);
    pieces.push(piece(group, item, built, first));
    first = false;
  }
  groups.push(`<section class="work-group" id="${group.id}" aria-labelledby="work-${group.id}">
          <div class="work-pieces">
            ${pieces.join('\n            ')}
          </div>
          <header class="work-caption">
            <h2 class="t-heading" id="work-${group.id}">${esc(group.title)}</h2>
            <p class="t-body c-muted">${esc(group.text)}</p>
          </header>
        </section>`);
  console.log(`${group.title}: ${group.items.length}`);
}

const block = `<!-- work:start (generated by tools/swipe-file.mjs: edit there, then npm run swipe) -->
      <section id="work" class="work" aria-label="Work" data-swipe>
        ${groups.join('\n        ')}
      </section>
      <!-- work:end -->`;
const page = await fs.readFile(PAGE, 'utf8');
if (!page.includes('<!-- work:start')) throw new Error('index.html has no <!-- work:start --> marker');
await fs.writeFile(PAGE, page.replace(/<!-- work:start[\s\S]*?<!-- work:end -->/, block));
