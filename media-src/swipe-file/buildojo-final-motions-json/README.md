# Buildojo / Vizually motions — final iteration, as JSON

One JSON export per finished motion in this project, as of 2026-11-30. Picked the latest/approved version where several existed; nothing here is a superseded draft.

| Folder | Motion | Source (code) | Preview | Schema |
|---|---|---|---|---|
| `admission-section/` | Admission section (steps 01–05 synced to the right-hand cards) | `motion/buildojo-brandbook/admission-section/` | https://claude.ai/artifact/93dJ5VZ7EGUNhWuzMgebGw | generated, `vizually.motion-timeline/1` (new) |
| `admission-section/per-card/` | The same 5 story cards individually (Application, Problem brief, Founder interview, Acceptance, Kick off) | `motion/buildojo-brandbook/exports/desktop-2026-11-19/` | — | Motion Studio project export, v2 (already existed) |
| `dojo-crane-variants/` | Dojo "built by crane" — all 4 variants (Crane build, Sketch, Blueprint rise, Stack build) | `motion/buildojo-brandbook/dojo-crane/export/dev/` + `/crane-transparent/` | https://claude.ai/artifact/2gTqQay8WcKLyX1B2Jgm9y | DojoMotion player config, v1 (already existed). `-transparent-bg` is the alpha-background variant used for the transparent video exports. |
| `dojo-crane-final-cta/` | Final CTA website section ("Still Deciding? Talk to us") — the Sketch variant of the dojo line drawing | `motion/buildojo-brandbook/dojo-crane/cta/` | https://claude.ai/artifact/BcC8dy7sbiNuByGG54RSQc | generated, `vizually.motion-timeline/1` (new) |
| `buildojo-visuals-set2/` | 5 brandbook visuals: chat insight, terminal deploy, forum feedback, payments, weekly users | `motion/buildojo-brandbook/visuals-2/export/json/` | https://claude.ai/artifact/P23bvdFidgkM8Ha4Vzg2CN | Motion Studio project export, v2 (already existed) |
| `buildojo-visuals-set3/` | 3 brandbook visuals: cohort schedule, mentorship, team placement | `motion/buildojo-brandbook/visuals-3/export/json/` | https://claude.ai/artifact/CPjC1qq7q9WbMaPduxV5d8 | Motion Studio project export, v2 (already existed) |
| `vizually-services-what-we-make/` | Vizually studio site "What we make" services section (3 cards: Brand identity, Product UI, Motion) | `motion/vizually-services/` | https://claude.ai/artifact/21ivgnwtMAZfJjbAkLJdwQ | generated, `vizually.motion-timeline/1` (new) |

## Not included

- **Playground / Motion Studio editor** (`buildojo-brandbook/playground/`, `buildojo-brandbook/studio/`): this is the same 5 story cards as `admission-section/per-card/`, just viewed in the editor UI — not a separate motion, so it isn't duplicated here.
- **Dojo crane "Stack build"** has no separate JSON of its own beyond the shared `dojo-crane-variants.json` player config (all 4 variants share one file/one timing model).

## Two JSON schemas in this zip

**Motion Studio exports** (`per-card/`, `visuals-set2/`, `visuals-set3/`, `dojo-crane-variants/`) are the native formats those tools already produce — built for re-import into Motion Studio or the DojoMotion player. See each project's own README/docs for field meanings (`dojo-crane/export/dev/README.md`, `visuals-2/export/gen_json.mjs`).

**Generated exports** (`admission-section/buildojo-admission-section.timeline.json`, `dojo-crane-final-cta/`, `vizually-services-what-we-make/`) use a new general-purpose schema (`vizually.motion-timeline/1`), written for this bundle because those three motions had no prior JSON export. It was built the same way `gen_json.mjs` works (sample a frame-pure `seek(t)` page, turn each element's changing styles into keyframes), but is generic enough to cover anything the Motion Studio schema can't (arbitrary CSS properties, SVG stroke-draw attributes, colours, box-shadow, clip-path), not just transform/opacity. Each file documents its own fields in its `howToRead` key, and the schema is:

```jsonc
{
  "schema": "vizually.motion-timeline/1",
  "motion": "…", "project": "…", "source": "…", "figma": "…",
  "fps": 60, "duration": 8.6, "loop": true,
  "root": "#sec",          // CSS selector the paths below are relative to
  "tracks": [
    {
      "path": "2.1.0",     // child-index path from root (root itself is "root")
      "tag": "div", "id": "…", "name": "…", "class": "…", "text": "…", // whichever exist, for identification
      "props": {
        "x": { "type": "linear", "unit": "px", "keys": [[0, 0], [0.55, 28.4], …] },
        "opacity": { "type": "linear", "unit": "", "keys": [[0, 0], [0.35, 1]] },
        "clip-path": { "type": "linear-template", "template": "inset({} {} {} {} round 6px)", "keys": [[0, [0,0,0,0]], …] },
        "background": { "type": "step", "keys": [[0, "#edf6ff"], [3.67, "#1fc274"]] }
      }
    }
  ]
}
```
`x/y/scaleX/scaleY/rotate` are split out of the element's `transform`. `linear` keys interpolate numbers directly; `linear-template` keys fill the `{}` slots of `template` in order (used for multi-number CSS values like `clip-path`, `box-shadow`, colours); `step` keys hold until the next key. A `null` key value means the property is unset at that time (back to CSS default). Keyframes were simplified with Ramer–Douglas–Peucker from a 30 fps sample, so played back exactly they reproduce the source animation (checked against re-rendered frames, PSNR 35–78 dB — the lower end only on the single fastest-moving frame of the dojo sketch, where sampling lands a hair off the real sub-frame timing).

Regenerate any of the three generated files with `node sample.mjs <spec.json>` if the source HTML changes; the spec files used are kept alongside this bundle's build notes in project memory.
