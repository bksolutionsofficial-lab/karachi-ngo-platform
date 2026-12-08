# UI / UX guidelines

Written after the home page rebuild and the responsive sweep. It records the rules the public
site is built to, and — more usefully — the reasons behind the ones that look odd without them.

## 1. The honesty rule comes before the design

Every visible claim is supplied by the API. The home page does not render:

- a statistic the backend did not return,
- a progress bar computed on the client,
- a testimonial that no editor published,
- a "0" standing in for "not configured yet".

A section with nothing to show is **hidden**, not padded. The one deliberate exception is
photography: the six images under `frontend/public/images/` are used when a CMS field has no
image, because a picture is decoration rather than a claim, and a page of grey rectangles is not
more honest than a page with pictures. Every one is described with real alt text.

This is why `GET /api/v1/public/impact` returns an **array** rather than an object of zeroed
fields. Zeroes would render.

## 2. Colour

| Token                         | Role                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `--brand-primary` `#0f5c4e`   | Structural weight: the impact band, primary buttons, links.                                             |
| `--brand-secondary` `#c9922a` | Spent only on things a visitor should press or notice: the Donate CTA, active nav rule, progress fills. |
| `--surface-page` / `--paper`  | The warm off-white the public site sits on.                                                             |
| `--surface-sunken`            | Alternating sections, so consecutive blocks do not blur together.                                       |

No decorative gradients. Two flat radial tints sit behind the hero and nothing else does; both are
`pointer-events: none` decoration with `aria-hidden`.

Contrast: body copy is `--ink-600` on `--paper` (7.4:1). The muted `--ink-500` is used only for
secondary text at ≥ 15px. `--ink-400` never carries information on its own.

## 3. Type

- Display face: **Fraunces** (`--font-display`) for headings, numerals in the impact band, and
  pull quotes. Optical sizing is on, so the 3.8rem hero and the 1.45rem quote are drawn
  differently rather than scaled.
- Body face: **Inter** (`--font-body`).
- Headings use `text-wrap: balance`; paragraphs `text-wrap: pretty`. Both degrade silently.
- Measure is capped around 62–68 characters. Nothing runs the full container width except the
  impact band, where short labels make a long line harmless.

## 4. Layout

The container is one declaration:

```css
width: 100%;
max-width: var(--container, 78rem);
margin-inline: auto;
padding-inline: clamp(1.25rem, 4vw, 2.75rem);
```

`--container` **must** stay defined. An undefined custom property makes the whole `max-width`
declaration invalid at computed-value time, the width falls back to `auto`, and every page runs
edge-to-edge — which is exactly what happened once. `scripts/check-css-tokens.mjs` guards this and
runs in CI before the build.

### Grids

Every grid track that could hold user content uses a floor capped against the container:

```css
grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
```

`minmax(20rem, 1fr)` never yields a track narrower than 20rem. On a 320px screen the container's
content box is about 17.5rem, so the track overflows and the page scrolls sideways. `min(N, 100%)`
caps the floor at the available width and the track shrinks instead.

Nineteen occurrences of this were found across both shells by:

```bash
grep -rn "grid-template-columns" src | grep -v "min(" | grep -E "[0-9]+rem"
```

That command is a cheap regression check. It should return nothing.

## 5. Responsive

Breakpoints, in the order the page collapses:

| Width  | What changes                                                                                                     |
| ------ | ---------------------------------------------------------------------------------------------------------------- |
| 1024px | Hero, story and transparency go single-column; the hero photograph moves above the copy; section headings stack. |
| 940px  | Detail pages drop their right-hand rail.                                                                         |
| 900px  | Impact page aside un-sticks.                                                                                     |
| 768px  | Nav collapses to the drawer.                                                                                     |
| 720px  | Hero actions stack; impact band goes 2-up; transparency actions stack.                                           |
| 640px  | `.grid-2/3/4` collapse; `.data-table--stack` turns labelled rows into a stack; plain tables keep `40rem` and scroll. |
| 560px  | Two-column forms become one.                                                                                     |
| 480px  | Container gutter drops to 1rem.                                                                                  |
| 420px  | Impact band goes 1-up so long labels never hyphenate; the decorative hero ring is dropped.                       |

Test at **320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920**. 320 is the one that breaks
things; test it first.

Tables scroll inside their own container, never the page. `.table-scroll` is the wrapper for a bare
table; `app-content-list-shell` does it itself. A table that would read badly at 320px gets
`.data-table--stack` and its cells carry `data-label`, which the hidden `<thead>` can no longer
provide — a labelled stack beats four words per line.

Dialogs are capped with `min(…, calc(100vw - 2rem))`.

Any `grid-template-columns` floor is written `min(N, 100%)`, never a bare `Nrem`. A bare floor is
wider than a 320px viewport by definition and the page scrolls sideways; this bug has now been
found in twenty-five places, which is why it is a rule and not a tip.

## 6. Interaction

- Focus is visible everywhere: `box-shadow: var(--focus-ring)`. Anything that sets
  `outline: none` must set that shadow instead.
- Hover never carries meaning on its own. The active nav item has weight, an underline and a
  colour; status is a dot **and** a word.
- Touch targets are ≥ 44px on coarse pointers, declared in one place in `styles.scss`.
- Transitions animate colour, border and transform only — never layout. All are removed under
  `prefers-reduced-motion: reduce`.

## 7. Images

- Authentic, consented photography only. No image of a child is published without permission.
- `width` and `height` are always set to reserve the box and prevent layout shift.
- The hero uses `fetchpriority="high"`; everything below the fold uses `loading="lazy"`.
- Decorative card images have `alt=""` and sit inside a link with `tabindex="-1" aria-hidden`
  so a screen reader does not hear the same title twice. The link itself carries an `sr-only`
  disambiguator ("Learn more about …").

## 7b. Hero proportions

The hero is two columns: `0.95fr` copy, `1.05fr` photograph, `align-items: center`, gap
`clamp(2rem, 4.5vw, 4rem)`. The photograph is `5:4` and the section pads
`clamp(1.5rem, 3vw, 2.75rem)` above and `clamp(2.5rem, 5vw, 4rem)` below.

Those numbers are not arbitrary. At 1440px the copy column is 544px and about 492px tall
(eyebrow, three headline lines, two body lines, buttons, footnote); the photograph column is
622px, so a 5:4 frame is 497px tall. **A 5px difference.** With `align-items: start` and the
older `1.05fr/0.95fr` split the photograph came out 447px against a 492px copy column — a 45px
step in the layout that no one could name and everyone could see.

The panel below shows what each common viewport produces; keep it current if the type scale
changes.

| Viewport | Copy column | Photo | Photo height | Hero height |
|---|---|---|---|---|
| 1024 | 426px | 470px | 376px | 574px |
| 1280 | 539px | 596px | 476px | 594px |
| 1440 | 544px | 622px | 497px | 604px |
| 1920 | 544px | 622px | 497px | 605px |

Top padding was `clamp(2.5rem, 5vw, 4.5rem)` — 72px at 1560px — and the header adds its own
padding, so the two stacked into a gap that read as a missing element rather than as air. It is
now 44px at the same width.

## 8. Decoration that leaves its box

The homepage carried a 30rem hairline ring at `inset-inline-start: -12rem`. `overflow: clip` on
its parent meant it never caused a scrollbar, so no overflow check ever saw it, and two thirds
of a 480px circle sat against the left edge of the page with nothing on it. **It read as a
graphic bleeding off the layout.** A person spotted it in a screenshot; nothing automated did.

Three things came out of that:

1. **The ring is gone**, not resized. The left column is text; there was nothing for it to do.
2. **The tablet override is gone.** At <=1024px the wash moved to `inset-inline-end: -18%` with
   `inset-block: -6% 55%`, which put a narrow vertical strip of colour outside the viewport. In
   one column the photograph spans the container, so a shape beside it has nowhere to sit.
   The element is `display: none` at that size — not clipped, removed.
3. **`npm run check:layout`** now fails when a shape with a negative rem offset is more than a
   third outside its container. It is blunt, and it is the check that would have caught this.

**Rules for decoration**

- A decorative element must not be positioned so that most of it is outside the box it belongs
  to. A few pixels of bleed is a technique; 40% is a bug.
- Never fix a bleeding shape with `overflow` on a parent that also holds content. Kill the
  shape, or clip it where it is declared.
- Below the grid breakpoint, a side-positioned shape has no space. Remove it rather than
  sliding it off-screen.

## 9. Two carousels, and why they are not one component

The homepage has a hero slideshow and a programmes strip. They look similar and share two
attributes — they scroll horizontally and they have dots — so the tempting move is one
`CarouselComponent`. They are deliberately separate.

| | Hero | Programmes |
| --- | --- | --- |
| Content | One slide at a time, full-bleed | As many cards as fit, peeking |
| Advances | On a 7s timer, pausing on hover/focus | Only when the reader swipes or clicks |
| Fails if it stops | Nothing is lost; it is one slide showing | Nothing is lost; the strip still scrolls |
| A11y weight | Heavy: auto-advancing text is WCAG 2.2.2 territory | Light |

The hero's complexity is almost entirely its pause, resume, reduced-motion and live-region
behaviour. A programmes strip needs none of it. Merging them would put that machinery behind
a flag, and a flag is how a component ends up doing both jobs badly.

**Rules both follow**

- Position is measured from rendered elements, never assumed. `programsPerView` reads the
  card width and container width, so the dots stay truthful at 320px where one card fills
  the screen. Hard-coding 3 was the original bug.
- Dots are 8px with a 44px hit area from a pseudo-element. A dot you cannot tap is decoration.
- Arrows appear on hover/focus, and are hidden on touch where the swipe is the affordance and
  the arrows only cover the content.
- `prefers-reduced-motion` stops the hero timer and disables smooth scrolling.

## 10. Reusable pieces

Two components exist because a pattern had already been written by hand several times.

| Piece | Use it for |
| --- | --- |
| `DetailLayoutComponent` | Any detail page: breadcrumbs above a reading column, a rail carrying the CTA card, facts and back links. Programmes, projects, campaigns, events and articles use it. The campaign's progress card is projected into `[aside]` — it is an exception, and it looks like one. |
| `BreadcrumbComponent` | The trail itself, if you need it outside a detail layout. `Crumb {label, link?}`, last crumb linkless, `aria-current="page"` on it. |
| `.prose` | Any CMS-rendered HTML. It is the only definition of prose typography — do not add a second. |
| `.data-table` | Every admin list. Add `--stack` when cells can be labelled. |
| `hero slides` | Not a component: every enabled `homepage_section` of type `HERO`, in `sort_order`. Adding one is a POST to `/admin/cms/homepage`; the public page reads the type, not a key, so no code change is needed. |
| `app-icon` | Every glyph. `IconName` is a closed union; if you need a new one, add the path to `icon.component.ts` rather than pasting an SVG. |

### Fonts, colours, spacing

Nothing declares a colour. `styles/_tokens.scss` defines 160 tokens; `npm run check:tokens` fails the
build narrative if a `var(--…)` resolves to nothing. The two ladders worth knowing:

- `--sidebar-*` for the admin sidebar on `--surface-inverse`.
- `--footer-*` and `--on-dark-*` for anything light on the forest: the public footer, the hero
  photograph, the CTA band, the auth panel, the home band. Light-on-forest had been written five
  times with five different inks before these existed. The footer's fourth literal failed contrast;
  a ladder catches that, four literals do not.
- `--scrim` / `--scrim-strong` for darkening what is behind a drawer, a sidebar or a modal.
- `--focus-ring-color*` for the ring, at the two weights a field needs.
- `--hero-scrim-*` for the three stops of the photograph gradient.

Gradients are allowed in exactly three places: the page-hero scrim, the CTA band glow, and the
skeleton shimmer. A fourth is a redesign.

## 11. Adding a section

1. Add a `homepage_section` row (type + key) so an editor can control the copy.
2. Add the block to `home.component.html` wrapped in `@if (data.length) { … }`.
3. If the data needs a new endpoint, add it under `/api/v1/public/…` and cache it in
   `PublicContentService`.
4. Run `npm run check:tokens` and `npm run build`.

## 12. Identity: the badge and the site palette are two different things

The organisation's logo is a **circular badge**: its name set around the rim, and inside it the
outline of Sindh filled with a desert scene. The public site is deep teal, warm cream and gold.
These do not contradict each other, and the rule that keeps them apart is worth stating:

**The badge carries its own colours. The site palette is not changed to match it.**

Repainting `site.color_primary` to the badge's blue would recolour every button, link, focus
ring and admin surface on the platform, to make one 42-pixel image look more at home. The
reverse is correct: where the badge lands on a dark ground (the footer) it gets a cream disc
rather than a recolour.

### What exists, and where

| File | Use | Notes |
| --- | --- | --- |
| `frontend/public/brand/badge.svg` | The badge | 1000×1000. Anything above ~90 px. |
| `frontend/public/favicon.svg` / `.ico` | Browser tab | A different drawing — see below. |
| `frontend/public/apple-touch-icon.png` | iOS home screen | 180 px. |
| `docs/brand-exports/*` | Anything that refuses SVG | Word, WhatsApp, Drive preview. |

### The illustration

Inside the province: a graded sky, a low sun with a soft halo and five faint rays, three dunes
in distinct tones, and three camels in silhouette on the middle ridge. Each element exists
because a flat sun on a flat field reads as a shop sign rather than an illustration — the
depth is what separates a badge from a shape with a picture in it.

The dunes are asymmetric on purpose. A symmetrical wave is what water makes; sand piles with a
long windward slope and a short leeward fall.

### Type

Montserrat 800, subset and embedded. A badge set in Arial reads as a form letter; Montserrat's
even widths and flat terminals hold their rhythm when wrapped around a circle.

### The rim lettering is placed, not laid out

Each glyph is positioned and rotated by calculation, not with `<textPath>`. Text on a path is
laid out differently by different renderers — `textLength`, `letter-spacing` and `startOffset`
interact in ways browsers disagree about — and a badge is exactly the case where a few degrees
of drift is visible around a circle. Placing glyphs one at a time removes the question.

The glyphs are rotated by `centre + 90` and **never flipped**. That angle already points each
letter's own "up" radially outward at every position. Adding 180° on the lower half — the
obvious-looking fix — reverses the reading direction and makes the name read backwards.

### The province is real geometry

The outline of Sindh is 115 points from Natural Earth. A hand-drawn province is the first thing
a reader from Sindh notices is wrong, and an outline that is only roughly right undermines
everything else in the mark.

### The tab icon is a different drawing

Below about 90 px the rim lettering stops resolving. At 16 px it is noise. `favicon.svg`
therefore drops the lettering and **enlarges the province to fill the disc** — the outline is
the part that still reads. It is a separate drawing, not the badge scaled down.

### Don't

- Don't recolour the badge on a dark ground — seat it on a cream disc, as the footer does.
- Don't stretch it; the rim lettering distorts before anything else does.
- Don't use the badge below ~90 px and expect the name to be readable.
- Don't replace the province with an approximation. It is the one part of the mark that a
  local reader will check first.
