import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The icons the application uses in its own chrome — alerts, admin navigation, empty
 * states and status chips.
 *
 * WHY NOT AN ICON FONT OR A PACKAGE
 * ---------------------------------
 * An icon font downloads a whole typeface to draw twelve glyphs, and a package like
 * `lucide-angular` adds a component and a tree-shaking caveat per icon. These are twenty-four
 * line paths in one switch: no request, no runtime lookup, and the bundle grows by a few
 * hundred bytes.
 *
 * WHY NAMED RATHER THAN EMOJI
 * ---------------------------
 * The application previously used emoji as icons. Emoji render as a different picture on every
 * platform, cannot take a colour, ignore `currentColor`, and sit on their own baseline — next to
 * licensed photography and a serif display face, that reads as unfinished. Every glyph here
 * inherits the surrounding colour and stroke weight.
 *
 * All paths are 24×24, 1.5 stroke, round caps and joins, matching the illustration style already
 * used by the empty state and the homepage feature icons.
 */
export type IconName =
  | 'alert'
  | 'bell'
  | 'book'
  | 'box'
  | 'calendar'
  | 'camera'
  | 'chart'
  | 'check'
  | 'check-circle'
  | 'chevron-down'
  | 'chevron-right'
  | 'clipboard'
  | 'clock'
  | 'compass'
  | 'dashboard'
  | 'document'
  | 'download'
  | 'external'
  | 'gallery'
  | 'heart'
  | 'image'
  | 'info'
  | 'inbox'
  | 'lock'
  | 'mail'
  | 'menu'
  | 'news'
  | 'phone'
  | 'pause'
  | 'play'
  | 'plus'
  | 'question'
  | 'receipt'
  | 'search'
  | 'settings'
  | 'shield'
  | 'sliders'
  | 'tag'
  | 'user'
  | 'users'
  | 'wallet'
  | 'x';

/**
 * Each entry is one or more SVG path `d` strings. Multiple entries render as
 * multiple <path> elements, which keeps the shapes readable rather than packed
 * into one string.
 */
const PATHS: Record<IconName, string[]> = {
  alert: [
    'M12 9v4',
    'M12 17h.01',
    'M10.3 3.9 2.4 17.4A2 2 0 0 0 4.1 20.4h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
  ],
  bell: ['M18 8a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6', 'M13.7 20a2 2 0 0 1-3.4 0'],
  book: [
    'M4 19.5A2.5 2.5 0 0 1 6.5 17H20',
    'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z',
  ],
  box: [
    'M21 8v8a2 2 0 0 1-1 1.7l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.7l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8Z',
    'M3.3 7.3 12 12l8.7-4.7',
    'M12 12v9.5',
  ],
  calendar: [
    'M8 2v4',
    'M16 2v4',
    'M3.5 9.5h17',
    'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  ],
  camera: [
    'M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z',
    'M12 10.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  ],
  chart: ['M3 21h18', 'M7 21V11', 'M12 21V4', 'M17 21v-6'],
  check: ['M20 6 9 17l-5-5'],
  'check-circle': ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'm8.5 12.2 2.4 2.4 4.6-5'],
  'chevron-down': ['m6 9 6 6 6-6'],
  'chevron-right': ['m9 6 6 6-6 6'],
  clipboard: [
    'M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1Z',
    'M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2',
    'M9 12h6',
    'M9 16h4',
  ],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7.5V12l3 2'],
  compass: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'm15.5 8.5-2 5-5 2 2-5 5-2Z'],
  dashboard: ['M3.5 3.5h7v7h-7z', 'M13.5 3.5h7v4h-7z', 'M13.5 11.5h7v9h-7z', 'M3.5 14.5h7v6h-7z'],
  document: ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z', 'M14 3v5h5'],
  download: ['M12 3v12', 'm7.5 10.5 4.5 4.5 4.5-4.5', 'M4 21h16'],
  external: [
    'M14 4h6v6',
    'M20 4 11 13',
    'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  ],
  gallery: [
    'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
    'M8.5 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
    'm3.5 17 5-5 4 4 3-3 5 5',
  ],
  heart: [
    'M20.8 5.6a5.4 5.4 0 0 0-7.6 0L12 6.8l-1.2-1.2a5.4 5.4 0 1 0-7.6 7.6L12 22l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z',
  ],
  image: [
    'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
    'M16.5 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
    'm3.5 17 5-5 4 4 3-3 5 5',
  ],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 11v5', 'M12 8h.01'],
  inbox: [
    'M21 12v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6',
    'm3 12 3-7h12l3 7',
    'M3 12h5l1.5 3h5L16 12h5',
  ],
  lock: [
    'M7 10V7a5 5 0 0 1 10 0v3',
    'M5.5 10h13a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-8A1.5 1.5 0 0 1 5.5 10Z',
  ],
  mail: [
    'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
    'm3.5 6.5 8.5 6 8.5-6',
  ],
  menu: ['M3 6h18', 'M3 12h18', 'M3 18h18'],
  news: [
    'M4 5h13a2 2 0 0 1 2 2v11.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5V5Z',
    'M4 5v13.5',
    'M7.5 9h7',
    'M7.5 12.5h7',
    'M7.5 16h4',
  ],
  phone: [
    'M21 16.9v2.6a1.4 1.4 0 0 1-1.5 1.4 17.8 17.8 0 0 1-7.8-2.8 17.5 17.5 0 0 1-5.4-5.4A17.8 17.8 0 0 1 3.5 5 1.4 1.4 0 0 1 4.9 3.5H7.5a1.4 1.4 0 0 1 1.4 1.2c.1.7.3 1.4.5 2a1.4 1.4 0 0 1-.3 1.5L8 9.3a14 14 0 0 0 5.4 5.4l1.1-1.1a1.4 1.4 0 0 1 1.5-.3c.6.2 1.3.4 2 .5a1.4 1.4 0 0 1 1.2 1.4Z',
  ],
  pause: ['M9 5v14', 'M15 5v14'],
  play: ['M8 5v14l11-7Z'],
  plus: ['M12 5v14', 'M5 12h14'],
  question: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
    'M9.6 9.2a2.5 2.5 0 0 1 4.8.9c0 1.6-2.4 2-2.4 3.4',
    'M12 17h.01',
  ],
  receipt: [
    'M6 2h12a1 1 0 0 1 1 1v18l-3-2-2 2-2-2-2 2-3-2V3a1 1 0 0 1 1-1Z',
    'M9 7h6',
    'M9 11h6',
    'M9 15h3',
  ],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z', 'm16.2 16.2 4.3 4.3'],
  settings: [
    'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z',
    'M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z',
  ],
  shield: [
    'M12 2.5 3.5 6v5.5c0 5 3.6 9.5 8.5 11 4.9-1.5 8.5-6 8.5-11V6L12 2.5Z',
    'm8.6 11.8 2.4 2.4 4.4-4.6',
  ],
  sliders: [
    'M4 6h10',
    'M18 6h2',
    'M4 12h4',
    'M12 12h8',
    'M4 18h10',
    'M18 18h2',
    'M16 4v4',
    'M10 10v4',
    'M16 16v4',
  ],
  tag: ['M20.6 12.6 12 21.2 2.8 12V3.8h8.2l9.6 9.6a1.7 1.7 0 0 1 0-.8Z', 'M7.5 7.5h.01'],
  user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
  users: [
    'M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    'M22 21v-2a4 4 0 0 0-3-3.87',
    'M16 3.13a4 4 0 0 1 0 7.75',
  ],
  wallet: [
    'M3 7.5A2.5 2.5 0 0 1 5.5 5H19a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 18.5v-11Z',
    'M3 7.5h16',
    'M16.5 14h.01',
  ],
  x: ['M18 6 6 18', 'm6 6 12 12'],
};

/**
 * One inline icon.
 *
 * Decorative by default: the surrounding label is the accessible name, so a screen reader
 * announcing "check" before "Saved" would only add noise. Pass `label` when the icon is the
 * only content — a bare close button, for example — and it becomes the accessible name.
 */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="0 0 24 24"
      [attr.width]="size()"
      [attr.height]="size()"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="round"
      stroke-linejoin="round"
      [attr.aria-hidden]="label() ? null : 'true'"
      [attr.role]="label() ? 'img' : null"
      [attr.aria-label]="label() || null"
      focusable="false"
    >
      @for (d of paths(); track d) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        line-height: 0;
      }

      svg {
        display: block;
      }
    `,
  ],
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input(20);
  readonly strokeWidth = input(1.5);
  readonly label = input('');

  protected readonly paths = computed(() => PATHS[this.name()] ?? PATHS.info);
}
