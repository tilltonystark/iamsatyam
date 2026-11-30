# Design system, v2

A quiet grey moodboard: one sans face in four styles, four text greys, real work in soft frames, and a handwritten voice for asides. The work carries the colour; the interface stays grey.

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
| Label | `--type-label` + `--track-label`, uppercase | Nav, fact names (About, Role), Before / Explored / Chosen, "Worked for". |

- Emphasis inside body: `--weight-emphasis` for names (Zorro, Jumbo), `--weight-strong` for a key phrase. Never a size change.
- Nothing renders below 11px. Figma's 9 and 10px captions become Label or Body.
- Headings use Inter's built-in optical size, so 28px gets the Display cut automatically. Don't load a separate Inter Display.
- The handwritten face (`--font-hand`) is an accent, not a fifth style: it reuses Body or Label sizes. **Not decided yet.**

## Surfaces and corners

- Page `--bg-page`; media sits in `--bg-surface` cards with a `--border-subtle` edge; wells inside cards use `--bg-sunken`.
- Borders are alpha tokens, so they recede on every grey.
- Nested corners: inner radius = outer radius minus padding. Never reuse the parent's radius inside it.
- Phones always use `--bg-device` + `--radius-device` + `--shadow-device`. Screens use `--shadow-screen`. Photos and app icons use `--shadow-photo`.

## Spacing

4px base. Pick by job, not by number: `--gap-stack` between media and its caption, `--gap-group` between paragraphs, `--gap-section` between homepage blocks, `--gap-chapter` between case study chapters.
Use `gap` on the parent, not margins on children, so nothing leaves a trailing space.

## Motion

| Moment | Tokens | Notes |
|---|---|---|
| Hover (colour, shadow) | `--dur-hover`, ease | Only on `(hover: hover) and (pointer: fine)`. |
| Press | `--dur-press`, `--press-scale` | Chips, buttons, tiles. |
| Case study / swipe file opens | `--dur-sheet`, `--ease-sheet`, `--sheet-scale` | Overlay and sheet share timing. Closes faster with `--dur-sheet-out`, `--ease-exit`. |
| Scroll reveal | `--dur-reveal`, `--reveal-blur`, `--reveal-rise`, `--stagger` | Kept from v1: arrives from a soft blur, siblings staggered, cap at 6. |
| Image loading | `--dur-image` | Kept from v1: wireframe sketch first, real image resolves over it. |
| Character | `notes/animation.md` | Its own rules win. |

- Animate only `transform`, `opacity` and small blurs.
- Toggles use transitions (interruptible); only one-shot entrances use keyframes.
- `prefers-reduced-motion: reduce` turns every one of these off, fades included.
- Things resting on screen at first paint don't play an entrance.

## Images

- Export from Figma at 3×, then convert: photos and screenshots to WebP (quality ~80), with AVIF where it is clearly smaller; flat SVG art stays SVG.
- Always set width and height (or aspect-ratio) so nothing shifts while loading.
- Below the fold: `loading="lazy"` and `decoding="async"`. The first screen's images load eagerly.

## Open decisions (ASK SATYAM)

1. Handwritten accent face (`--font-hand`).
2. Fraunces italic margin notes in case studies: keep as a second accent, or move them to the handwritten face.
3. Dark theme in v2, or light only.
