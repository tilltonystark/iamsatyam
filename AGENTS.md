# Working on this site (read first)

Satyam's personal website: plain HTML, CSS and JS, no framework, no build step for pages. Satyam is a designer, not a developer: run git, installs and terminal steps yourself and explain in plain words.

## Where things stand (update this section at the end of every task)

**v2 is being built on branch `personal-website-v2`.** `main` is the live v1 site at iamsatyam.com. Last updated 2026-11-30.

| Area | Status | Files |
|---|---|---|
| Design system (tokens, rules, Figma style guide) | ✅ Done | `assets/tokens.css`, `DESIGN.md`, `notes/design-system.html` |
| Layout and grid | ✅ Done | `assets/base.css`, `assets/layout.css`, `notes/layout.html` |
| Sidebar: greeting + local time, visitor count, nav with sliding dot | Nav uses 13px Inter with sentence case and -0.16px tracking, weight 425 by default and 600 when selected. | `assets/rail.js`, `assets/layout.css`, `worker.js`, `assets/tokens.css` |
| Click feedback | Quiet synthesized click on control activation and sheet dismissal. | `assets/click-sound.js` |
| Homepage, all sections with real images | ✅ Done, **copy is still Figma placeholder** | `v2/index.html`, `assets/home.css`, `assets/motion.js` |
| Homepage project covers | Jumbo and Vertera match Zorro’s rendered cover height at each viewport | `v2/index.html`, `assets/home.css` |
| Default desktop cursor | 18px up-left Phosphor arrow with a tip-aligned hotspot, also used on links and buttons | `assets/base.css`, `assets/icons/navigation-cursor.svg` |
| Image pipeline | ✅ Done | `tools/images.mjs`, `media-src/`, `assets/media/` |
| Swipe file card and homepage spacing | Shorter Figma card with updated book artwork. Homepage section gaps are 44px, with 32px from the bio to the first project and 24px between project rows. | `v2/index.html`, `assets/home.css` |
| Case studies in sheets (Jumbo, Zorro, Vertera) | Each cover opens a sheet that grows from 834px at the Figma reference to about 1173px at the site cap. Titles scroll and the 32px dismiss control stays pinned. Copy is still Figma placeholder. | `v2/index.html`, `assets/case-studies.css`, `assets/case-studies.js`. Figma 284:70529, 302:94878, 284:76114 |
| Shared dismiss button | 32px with 4px corners, a 44px hit area, and a shared icon across v2 sheets. | `assets/layout.css`, `assets/icons/v2/dismiss.svg` |
| Keyboard focus | Underlines on text links, filled buttons, and a small marker on cards and case-study scroll regions. | `assets/base.css`, `assets/layout.css` |
| Swipe file sheet (filter chips + 4-column grid) | ⬜ Next. The sidebar card opens an empty placeholder sheet | Figma 302:77062 |
| Launch: v2 at `/` on iamsatyam.com | ⬜ Only when Satyam approves | |

**Waiting on Satyam:** real copy for every section; the video for the hidden sidebar video card (`.card-video`, has `hidden`); the final "Worked for" logos (W = Workers is confirmed; Satyam will update the others, and the last one's alt text "Zorro" is a guess); a Figma Hand font file if he wants it instead of Shantell Sans.

## Run, preview, deploy

- Local: `python3 -m http.server 4186 --bind 127.0.0.1`, open `http://127.0.0.1:4186/v2/`. The visitor count needs the worker: `npx wrangler dev` (port 8787) instead.
- **Preview deploy (safe):** `npx wrangler deploy -c wrangler.preview.jsonc` → https://iamsatyam-v2.tilltonystark.workers.dev/v2/ . Separate worker, own visitor counter; the live site is not touched.
- **Never** run `npx wrangler deploy` with the default `wrangler.jsonc` until Satyam says v2 launches: it replaces iamsatyam.com. Nothing deploys automatically from GitHub; deploys are manual.
- After each piece of work: commit on `personal-website-v2`, push, deploy the preview, and give Satyam the preview link. Never commit to `main`.
- Files not uploaded to the site are listed in `.assetsignore` (notes/, *.md, media-src, tools, worker.js…).

## Sources of truth

- **Visuals:** Figma file `hVUid9pIthrz9vsftyDJtQ`, section "Website" (node 284:70528). Visuals are final; text is placeholder. Homepage = Moodboard frame 284:30231 (drawn at 1024 wide).
- **Tokens:** Figma page "Design system v2" (collection "Website v2", text styles `v2/…`, effect styles `v2/shadow-…`) mirrors `assets/tokens.css`. Change a token in both places.
- **Rules:** `DESIGN.md` (colours, type, spacing, layout, motion, images). Character motion rules: `notes/animation.md` (v1).
- Progress log: `notes/v2.md`.

## Hard rules

- Style only with semantic tokens from `assets/tokens.css`. No raw colours, sizes, shadows or durations in page CSS. Load order: tokens → base → layout → page CSS.
- 4 text colours (strong, body, muted, faint), 4 type styles (title, heading, body, label). Two families only: Inter + the handwritten face (`--font-hand`, Shantell Sans standing in for Figma Hand). No serif. Light theme only.
- Layout: 12 columns, 12px gutter, 24px margin, fluid up to 1440 max. Sidebar cols 1–3 (sticky, full height, cards bottom-aligned above the nav, nav 24px from left and bottom), col 4 empty, content cols 5–12 as a `subgrid`. Normal flow only (grid/flex); absolute positioning only for decorations inside a card.
- Don't add visible explanatory or decorative text the design doesn't have.
- Motion: v1's blur-in reveal and image-resolve stay; every animation has a `prefers-reduced-motion` path; animate transform/opacity/small blur only.
- Images: export from Figma at 3× into `media-src/<page>/`, add an entry in `tools/images.mjs` (slot size, crop, profile), run `npm run images`, use `<picture>` with AVIF then WebP, `srcset` w-descriptors, real `width`/`height`, lazy below the fold. Copy SVGs to `assets/media/<page>/` as they are.
- **QA before saying done, every time:** run `npm run qa` (local server up). It checks overflow, overlaps, every section gap against Figma, images, clipped text, the nav and JS errors at 1600/1440/1024/800/390. Then look at the screenshot. A change to one block can break the spacing of its neighbours: re-measure the whole page, not just the property you changed. Extend `tools/qa.mjs` when you add a section.

## Gotchas already hit (don't repeat)

- Headless Chrome windows can't be narrower than 500px: test phones by loading the page in a 390px `<iframe>`. Headless `--virtual-time-budget` never fires scroll events; drive real scrolling with puppeteer.
- The reset `svg { display: block }` overrides the `hidden` attribute, hence `[hidden] { display: none !important }` in base.css. SVG elements have no `.hidden` property: use `toggleAttribute('hidden')`.
- The list reset is wrapped in `:where()` so component padding on `<ul>/<ol>` wins.
- Children of a `subgrid` wrapper must span `1 / -1` or they collapse into one 70px column.
- Figma exports: layers using "linear burn" turn black on a transparent background (export with the card colour). Check for hidden fills: the pin layer's hidden fill was a grey box; use the visible fill's raw image. Node SVG exports can include canvas junk; prefer the clean `svgAssets` from `get_design_context`.
- Figma "luminosity" blends: do them in CSS (`mix-blend-mode: luminosity` + opacity), not baked into the image.
- Figma is drawn at 1024 but the page is fluid to 1440: fixed Figma widths look cramped when wide. Scale with the column instead (About text = space left of the badge; the gallery uses `--u = 100cqi / 647`).
- Flex items with a fixed tiny width (the 2px dots) need `flex: none` or they shrink to 0.
