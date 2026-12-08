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

## 8. Two carousels, and why they are not one component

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

## 9. Reusable pieces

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

## 10. Adding a section

1. Add a `homepage_section` row (type + key) so an editor can control the copy.
2. Add the block to `home.component.html` wrapped in `@if (data.length) { … }`.
3. If the data needs a new endpoint, add it under `/api/v1/public/…` and cache it in
   `PublicContentService`.
4. Run `npm run check:tokens` and `npm run build`.
