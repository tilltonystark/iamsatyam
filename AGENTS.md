# Working on this site (read first)

Satyam's personal website: plain HTML, CSS and JS, no framework, no build step for pages. Satyam is a designer, not a developer: run git, installs and terminal steps yourself and explain in plain words.

## Where things stand (update this section at the end of every task)

**v2 is live at iamsatyam.com (launched 2026-11-30)** from branch `personal-website-v2`; `main` was fast-forwarded to it. The homepage is the root `index.html` (`/v2/` just redirects to `/`). v1 is kept as git tag `v1-final`; the last v1 Cloudflare version was `7cc59d63-ba23-471f-8b8f-54cc5fa5d86e` (roll back with `npx wrangler rollback 7cc59d63-ba23-471f-8b8f-54cc5fa5d86e`). Last updated 2026-12-01 (production f86cf146: case study type hierarchy, image loading placeholders, seven client logos, Zorro testimonial portrait and sharp after-report).

| Area | Status | Files |
|---|---|---|
| Design system (tokens, rules, Figma style guide) | ✅ Done | `assets/tokens.css`, `DESIGN.md`, `notes/design-system.html` |
| Layout and grid | ✅ Done | `assets/base.css`, `assets/layout.css`, `notes/layout.html` |
| Sidebar: greeting + local time, visitor count, nav with sliding dot | Nav uses 13px Inter with sentence case and -0.16px tracking, explicitly on active items too; weight 425 by default and 465 when selected. The dot follows scrolling live (once per frame, 160ms `--dur-follow` glide); after a nav click it holds the clicked item until that scroll ends. Phones use a four-link navigation bar with a filled active state and the label About me. | `assets/rail.js`, `assets/layout.css`, `worker.js`, `assets/tokens.css` |
| Sidebar order (2026-11-30) | Top: meta row → nav (8px between items) → **Book a call** pill (13px text, cal.com/satyam-vizually/portfolio, new tab) 16px under the nav. Bottom: swipe file card, 24px from the edge, max 276×209, label top-left with the arrow top-right. On phones Book a call sits at the right of the greeting, the bio ID strap starts at the top edge, and the Swipe file card fills the row and the artwork stays centered; Worked for has a single looping logo row with faded edges, a pause control, and a static reduced motion mode. | `index.html`, `assets/layout.css`, `assets/home.css` |
| Click feedback | Synthesized click on control activation and sheet dismissal (gain 0.08). Audio wakes on the first pointerdown/keydown so the first click is heard. | `assets/click-sound.js` |
| Design process row (2026-12-01) | Fills the board: 5 equal step columns, labels centred and allowed to wrap (never overlap), logos and arrows scale with the board (`--s` 1 → 1.3), each solid arrow centred between two columns above the logos, the smiley in line with the logos at the end with its dotted arrow drawn like the others. Arrows and smiley hide under 900px. The header note wraps to its own line when tight. | `index.html`, `assets/home.css`, `assets/media/home/process-arrow.svg` |
| Homepage, all sections with real images | ✅ Done, **copy is still Figma placeholder** | `index.html`, `assets/home.css`, `assets/motion.js` |
| Homepage project covers | One composed Figma image per case study (Figma "Cover", 385:57750), exported at 3×: Zorro and VerteraHealth 540×378. Zorro’s cover and 786×440 case study hero use the updated Figma section 435:29219. Jumbo uses a 540×378 cover on the right, reframed from the five original phone layers so every phone is fully visible. Zorro and Jumbo have project summaries and metadata, and VerteraHealth is hidden on the homepage. Clickable covers use a default border and the subtle photo shadow on hover. | `index.html`, `assets/home.css`, `tools/images.mjs` (`cover-*`) |
| Default desktop cursor | 18px up-left Phosphor arrow with a tip-aligned hotspot, also used on links and buttons | `assets/base.css`, `assets/icons/navigation-cursor.svg` |
| Image pipeline | ✅ Done | `tools/images.mjs`, `media-src/`, `assets/media/` |
| Swipe file card and homepage spacing | Shorter Figma card with updated book artwork. Homepage section gaps are 44px, with 32px from the bio to the first project and 32px between project rows. | `index.html`, `assets/home.css` |
| Case studies in sheets (Jumbo, Zorro, Vertera) | Each cover opens a sheet that grows from 834px at the Figma reference to about 1173px at the site cap. Titles scroll and the 32px dismiss control stays pinned. **Jumbo has real copy and new artwork** (Figma 411:57929, 2026-12-01): `is-story` sheet on the page colour, sections with rules, two-column points, sunken callouts, numbered step cards, outcome cards, captioned figures. Figma's serif/mono type and lilac/green callout tints were mapped to our four type styles and `--bg-sunken`. **Zorro rebuilt the same way** (Figma 416:63549, 2026-12-01): title names YC W23, existing hero kept, 8 new 3× visuals, single-column text, captions rewritten short and personal; all story-sheet images get a `--border-subtle` edge. Vertera copy is still placeholder. Story-sheet rules: text stacks in one left column (no side-by-side text), paragraphs 425 muted with key phrases 465 strong, intro is a quote. | `index.html`, `assets/case-studies.css`, `assets/case-studies.js`. Figma 284:70529, 302:94878, 284:76114 |
| Shared dismiss button | One component (`.close`) for every sheet: 32px, fully round, 44px hit area, shared icon. Used by the case studies and the swipe file. | `assets/layout.css`, `assets/icons/v2/dismiss.svg` |
| Keyboard focus | Underlines on text links, filled buttons, and a small marker on cards and case-study scroll regions. | `assets/base.css`, `assets/layout.css` |
| Swipe file sheet (filter chips + 4-column grid) | 15px sentence-case title with -0.16px tracking. Layout built: centred title, greeting · time · visitors on the left of the header (same as the sidebar, hidden on phones), filter chips (All/App/Web/Dashboard/Graphic/Motion) pinned on an opaque bar under the title, 4/3/2-column grid, tiles fill the column width and keep the media's height, with compact caption line height, no extra gap between caption lines, and 12px between cards in a column. 30 Figma images (exported at 4×, AVIF/WebP up to 1600px) and 8 Buildojo motions. Every tile opens a full-screen viewer with close, previous/next, metadata, a count, arrow-key browse, Escape close, and a shared-art transition. The viewer opens while media loads, reuses cached thumbnails, and shows loading or failure feedback. Viewer artwork uses the subtle photo shadow and a crisp default border. Captions remain placeholders. | `tools/swipe-file.mjs`, `assets/swipe-file.css`, `assets/swipe-file.js`, `index.html`, `tools/qa.mjs`. Figma 302:77062 (layout), 322:21609 (media) |
| Links and 404 (2026-12-01) | Covers link to `/#zorro` and `/#jumbo`; that address opens the case study on load (hidden projects never open) and the address follows the open sheet. The v1 `work/` pages are deleted; `worker.js` 301s `/work/zorro|jumbo` to `/#slug` and any other `/work/*` to `/` (both wrangler configs run the worker first for `/work/*`). Worked for logos link to each company site (new tab); the carousel copies are `inert`. 404 is v2 style (`404.html`, `assets/404.css`). | `assets/case-studies.js`, `worker.js`, `404.html`, `assets/404.css`, `assets/motion.js` |
| Launch: v2 at `/` on iamsatyam.com | ✅ Live 2026-11-30, with placeholder copy (Satyam chose to launch before the copy). | `index.html`, `wrangler.jsonc` |

**Waiting on Satyam:** real copy for every section; the video for the hidden sidebar video card (`.card-video`, has `hidden`); a Figma Hand font file if he wants it instead of Shantell Sans; swipe file captions; the source files for the other motions (admission section, dojo crane, CTA sketch, Vizually services) since their JSON only holds keyframes, not the artwork; whether `morphogenesis-2k.mp4` (46MB) belongs in the swipe file.

## Run, preview, deploy

- Local: `python3 -m http.server 4186 --bind 127.0.0.1`, open `http://127.0.0.1:4186/`. The visitor count needs the worker: `npx wrangler dev` (port 8787) instead.
- **Preview deploy (safe):** `npx wrangler deploy -c wrangler.preview.jsonc` → https://iamsatyam-v2.tilltonystark.workers.dev/ . Separate worker, own visitor counter; the live site is not touched.
- **Production:** `npx wrangler deploy` (default `wrangler.jsonc`) updates iamsatyam.com. Only after QA passes and Satyam has seen the preview. Nothing deploys automatically from GitHub; deploys are manual.
- After each piece of work: commit on `personal-website-v2`, push, deploy the preview, and give Satyam the preview link. A change isn't done until it's on the preview and Satyam has the link. Bring `main` up to date (fast-forward) whenever production is deployed.
- Files not uploaded to the site are listed in `.assetsignore` (notes/, *.md, media-src, tools, worker.js…).

## Sources of truth

- **Visuals:** Figma file `hVUid9pIthrz9vsftyDJtQ`, section "Website" (node 284:70528). Visuals are final; text is placeholder. Homepage = Moodboard frame 284:30231 (drawn at 1024 wide).
- **Tokens:** Figma page "Design system v2" (collection "Website v2", text styles `v2/…`, effect styles `v2/shadow-…`) mirrors `assets/tokens.css`. Change a token in both places.
- **Rules:** `DESIGN.md` (colours, type, spacing, layout, motion, images). Character motion rules: `notes/animation.md` (v1).
- Progress log: `notes/v2.md`.

## Hard rules

- Style only with semantic tokens from `assets/tokens.css`. No raw colours, sizes, shadows or durations in page CSS. Load order: tokens → base → layout → page CSS.
- 4 text colours (strong, body, muted, faint), 4 type styles (title, heading, body, label). Two families only: Inter + the handwritten face (`--font-hand`, Shantell Sans standing in for Figma Hand). No serif. Light theme only.
- Layout: 12 columns, 12px gutter, 24px margin, fluid up to 1440 max. Sidebar cols 1–3 (sticky, full height; meta row, nav and Book a call at the top; cards bottom-aligned 24px from the bottom), col 4 empty, content cols 5–12 as a `subgrid`. Normal flow only (grid/flex); absolute positioning only for decorations inside a card.
- Don't add visible explanatory or decorative text the design doesn't have.
- Motion: v1's blur-in reveal and image-resolve stay; every animation has a `prefers-reduced-motion` path; animate transform/opacity/small blur only.
- Images: export from Figma at 3× into `media-src/<page>/`, add an entry in `tools/images.mjs` (slot size, crop, profile), run `npm run images`, use `<picture>` with AVIF then WebP, `srcset` w-descriptors, real `width`/`height`, lazy below the fold. Copy SVGs to `assets/media/<page>/` as they are.
- **QA before saying done, every time:** run `npm run qa` (local server up). It checks overflow, overlaps, every section gap against Figma, images, clipped text, the nav and JS errors at 1600/1440/1024/800/390. Then look at the screenshot. A change to one block can break the spacing of its neighbours: re-measure the whole page, not just the property you changed. Extend `tools/qa.mjs` when you add a section. Another checkout on a different port: `QA_BASE=http://127.0.0.1:4187 npm run qa`.

## Gotchas already hit (don't repeat)

- Headless Chrome windows can't be narrower than 500px: test phones by loading the page in a 390px `<iframe>`. Headless `--virtual-time-budget` never fires scroll events; drive real scrolling with puppeteer.
- The reset `svg { display: block }` overrides the `hidden` attribute, hence `[hidden] { display: none !important }` in base.css. SVG elements have no `.hidden` property: use `toggleAttribute('hidden')`.
- The list reset is wrapped in `:where()` so component padding on `<ul>/<ol>` wins.
- Children of a `subgrid` wrapper must span `1 / -1` or they collapse into one 70px column.
- Figma exports: layers using "linear burn" turn black on a transparent background (export with the card colour). Check for hidden fills: the pin layer's hidden fill was a grey box; use the visible fill's raw image. Node SVG exports can include canvas junk; prefer the clean `svgAssets` from `get_design_context`.
- Figma "luminosity" blends: do them in CSS (`mix-blend-mode: luminosity` + opacity), not baked into the image.
- Figma is drawn at 1024 but the page is fluid to 1440: fixed Figma widths look cramped when wide. Scale with the column instead (About text = space left of the badge; the gallery uses `--u = 100cqi / 647`).
- Swipe file motions are **not Lottie**: they're Motion Studio v2 exports (artwork HTML + linear keyframes for opacity/scale/x/y/rotate, layer paths counted from the stage). Only exports with `art.cards[].html` can play; `vizually.motion-timeline/1` and per-card exports need their source HTML. Their fonts (Geist, Geist Mono, Faculty Glyphic) are self-hosted in `assets/fonts/motion/` as part of the artwork, not the UI.
- Flex items with a fixed tiny width (the 2px dots) need `flex: none` or they shrink to 0.
