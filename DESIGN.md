# Design system, v2

A quiet grey moodboard: Inter in four styles, one handwritten face for asides, four text greys, real work in soft frames. The work carries the colour; the interface stays grey.

Source of values: `assets/tokens.css`. Source of visuals: Figma "Website" section. Visual check: `notes/design-system.html`.

## The one rule

Pages use semantic tokens only (`--text-muted`, `--radius-card`), never primitives (`--grey-600`, `--r-8`) and never raw values.
A raw value is a guess; a token is a decision that changes everywhere at once.

If nothing fits, stop and ask. Don't add a token to make one screen work.
Most "missing" tokens are a sign the layout is drifting from Figma.

## Text colour: four, no more

```
Is it a title, a name, the active nav item, or a number people look for?  → --text-strong
Is it a paragraph someone reads start to finish?                          → --text-body
Is it a description, caption, nav item, label or chip?                    → --text-muted
Is it meta (greeting, time, visitors) or a photo caption?                 → --text-faint
```

On the dark About card, the same four roles map to white, #e0e0e0, #a3a3a3 and #848484 inside `.on-inverse` (to be added with that card). Never introduce a fifth role.
Faint is #707070, not Figma's #8e8e8e, because #8e8e8e reads at 3.1:1 and fails for small text.

## Type: four styles, no more

| Style | Token | Use |
|---|---|---|
| Title | `--type-title` + `--track-title` | Case study and page titles. One per view. |
| Heading | `--type-heading` + `--track-heading` | Section headings, card headings, "Just a designer". |
| Body | `--type-body` + `--track-body` | Every paragraph, caption, chip, fact value, swipe tile name. |
| Label | `--type-label` + `--track-label`, uppercase | Fact names (About, Role), Before / Explored / Chosen, "Worked for". |

- Emphasis inside body: `--weight-emphasis` for names (Zorro, Jumbo), `--weight-strong` for a key phrase. Never a size change.
- Homepage greeting ("Hi, I’m Satyam", handwritten) uses `--size-lead`.
- Case study sheets (`is-story`): paragraphs use `--weight-quiet` (425) in muted ink; key phrases are `<strong>` in `--weight-key` (560) and strong ink. The intro is a quote: `--type-lead` (465, `--size-lead` = body + 2px) with `--border-quote` on the left.
- Case study hierarchy (2026-12-01): Title is only for the sheet title and section headings. Point, callout and step headings are Heading; nothing inside a section is Title size. Section: label → 8 → title → 12 → intro. Point: heading → 8 → paragraph, 28 between blocks, `--gap-case-section` (48) above each section rule.
- Case study widths: all text (intros, points, callouts, step lists, bullet lists, quotes) sits in one `--measure` reading column; only images and figures run the full sheet width. Numbered steps are a divided list (number + heading + line), not a row of cards.
- Body and Label are fluid (2026-12-01): Body 14px at a 1024 screen → 15px at 1440+, Label 12 → 13px; phones (<720) use 15/13. Set in tokens only. Nothing renders below 11px. Figma's 9 and 10px captions become Label or Body.
- Headings use Inter's built-in optical size, so 28px gets the Display cut automatically. Don't load a separate Inter Display.
- Two families only: Inter and the handwritten face (`--font-hand`). No serif, no third family.
  Three voices read as indecision; two read as a system.
- The handwritten face is an accent, not a fifth style: it reuses Body or Label sizes, in `--text-muted` or `--text-faint`. Use it for asides, process steps, photo captions and case study margin notes.
- Figma Hand is licensed only inside Figma products, so the site uses Shantell Sans (open licence), the closest match. Swap it in one place: `--family-hand` in tokens.css.

## Surfaces and corners

- Page `--bg-page`; media sits in `--bg-surface` cards with a `--border-subtle` edge; wells inside cards use `--bg-sunken`.
- Borders are alpha tokens, so they recede on every grey.
- Nested corners: inner radius = outer radius minus padding. Never reuse the parent's radius inside it.
- Phones always use `--bg-device` + `--radius-device` + `--shadow-device`. Screens use `--shadow-screen`. Photos and app icons use `--shadow-photo`.

## Spacing

4px base. Use `--gap-stack` between media and captions, `--gap-group` between paragraphs, `--gap-list` within lists, `--gap-chapter` (28) between case study chapters, `--gap-section` (32) for generous spacing within sections, `--gap-home-section` (44) between homepage sections, and `--gap-end` (64) at the bottom of the page.
The homepage has 32px from the bio to the first case study and 24px between project rows.
Use `gap` on the parent, not margins on children, so nothing leaves a trailing space. The one exception is `.masonry`, because CSS columns have no row gap.

## Layout and grid (`assets/layout.css`)

Read from the Figma layout grid: 12 columns, 12px gutter, 24px margin at 1024, rows 32/16.

| Width | Sidebar | Content | Grid |
|---|---|---|---|
| ≥ 900 | cols 1–3, sticky | cols 5–12 (col 4 is air) | 12 col, fluid up to 1440, centred (Figma is drawn at 1024) |
| 720–899 | cols 1–4, sticky | cols 5–12 | 12 col |
| < 720 | page header, not sticky | full width | 4 col, 16 margin |

- Everything sits in normal flow: grid and flex. No absolute positioning for layout.
  Absolute layouts break the moment text or images change size.
- The content column is a `subgrid`, so blocks snap to the page columns: project media spans 5, its text spans 3 (`.feature`, `.is-flipped`, `.is-wide`).
- Case studies open in a native `<dialog class="sheet">`. They match the 834px Figma sheet at a 1024px viewport and grow proportionally to about 1173px at the 1440px site cap. Media and fact columns fill the available grid, while prose keeps the site's reading measure. The swipe file uses the `.is-wide` sheet. On phones, sheets open from the bottom.
- Use the shared `.close` button and `dismiss.svg#dismiss` icon inside a `method="dialog"` form. The button is 32px with 4px corners and a 44px hit area. Give each instance an accessible label.
- Sidebar: sticky at full height; the meta row (greeting, the visitor's local time, visitor count) at the top, the nav pinned 24px from the left and bottom. Under 660px tall, `.rail-optional` (the video card) steps aside so the nav never leaves the screen.
- Nav uses sentence case, the standard 13px Inter size, and `--track-nav` (-0.16px). Links use weight 425 and muted ink by default, body ink on hover, and weight 465 with strong ink when active. Nav items use an 8px gap, and the Book a call pill also uses 13px type.
- Visitor count: `worker.js` (Cloudflare Durable Object) counts each browser once and adds 800. `assets/rail.js` hides the count if the API is unreachable.
- The page ends where the content ends: `.page` clips anything hanging past the bottom (the polaroids run ~20px off, as in Figma) and the page doesn't bounce past its ends. The hairline page edges are fixed to the screen, so they never break while scrolling.
- Check against Figma: add `?grid` to any page URL, or press Shift+G, to overlay the grid.

## Page head and rendering

Every page starts with the head in `notes/layout.html`: `width=device-width, initial-scale=1, viewport-fit=cover`, `theme-color`, `color-scheme: light`, the Inter preload, then tokens → base → layout → page CSS.

- Inter is a Latin subset (107KB instead of 352KB) with weight and optical size kept, and a metric-matched Arial fallback, so text doesn't jump when the font arrives.
- Text uses grayscale antialiasing, kerning, optical sizing, and no fake bold or italic (`assets/base.css`).
- Respect the safe areas (notch, home bar), keep `100dvh` not `100vh`, and never zoom inputs (they inherit 15px, so inputs get 16px on phones when we add any).

## Motion

| Moment | Tokens | Notes |
|---|---|---|
| Hover (colour, shadow) | `--dur-hover`, ease | Only on `(hover: hover) and (pointer: fine)`. |
| Press | `--dur-press`, `--press-scale` | Chips, buttons, tiles. |
| Case study / swipe file opens | `--dur-sheet`, `--ease-sheet`, `--sheet-scale` | Overlay and sheet share timing. Closes faster with `--dur-sheet-out`, `--ease-exit`. |
| Scroll reveal | `--dur-reveal`, `--reveal-blur`, `--reveal-rise`, `--stagger` | Kept from v1: arrives from a soft blur, siblings staggered, cap at 6. |
| Image loading | `--dur-image` | Kept from v1: wireframe sketch first, real image resolves over it. |
| Nav dot | `--dur-move`, `--ease-move` | Slides to the active item. Scroll updates it once scrolling stops; a click goes straight there. |
| Character | `notes/animation.md` | Its own rules win. |

- Animate only `transform`, `opacity` and small blurs.
- Toggles use transitions (interruptible); only one-shot entrances use keyframes.
- `prefers-reduced-motion: reduce` turns every one of these off, fades included.
- Things resting on screen at first paint don't play an entrance.

## Images

Swipe file: `npm run swipe` (tools/swipe-file.mjs) builds its images (4× Figma exports → AVIF/WebP 400–1600w, screen profile) and motions, and writes the grid into `index.html`. Edit captions and filters there, not in the HTML.

Tested on our own screenshots (2026-11-30): a 588KB Jumbo phone PNG becomes 23KB as AVIF and 42KB as WebP; a 103KB Zorro desktop PNG becomes 30KB AVIF, 28KB near-lossless WebP. At 2× zoom, small UI text is indistinguishable from the PNG.

- **Masters:** export from Figma at 3× as PNG into `media-src/` (kept in git, never deployed).
- **Delivered:** a `<picture>` with AVIF first (quality ~65, full-colour 4:4:4 so coloured UI text stays sharp), then WebP (quality ~85; near-lossless for flat, text-heavy UI). Every browser we support reads one of the two, so no PNG/JPEG fallback ships.
- **Sizes:** 1×, 2× and 3× of the slot's CSS width, with `srcset` (w descriptors) and a `sizes` that matches the grid, so a phone loads the phone-sized file and a retina laptop gets the sharp one. Full-width images stop at 2×, where 3× adds weight but no visible detail.
- **No layout shift:** `width`, `height` (or `aspect-ratio`) on every image.
- **Loading:** the first visible image gets `fetchpriority="high"`; everything below the fold gets `loading="lazy" decoding="async"`, under the v1 wireframe-then-resolve loading state.
- Not yet: JPEG XL (browser support still patchy).
- Alternative if we ever want zero build step: Cloudflare Image Transformations (`/cdn-cgi/image/format=auto,…`) serve AVIF/WebP from one master on the fly; free up to 5,000 unique transformations a month.

## Decided

- Margin notes in case studies use the handwritten face, not Fraunces (2026-11-30).
- Light only for now; no dark theme in v2 (2026-11-30).
