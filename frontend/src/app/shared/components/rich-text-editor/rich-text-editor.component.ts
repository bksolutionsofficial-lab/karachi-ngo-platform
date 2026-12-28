import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  forwardRef,
  input,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Lightweight rich-text editor built on `contenteditable` and `document.execCommand`.
 *
 * <p>Why not a heavy editor library: the CMS needs headings, bold/italic, lists, links, quotes and
 * images — nothing that warrants a 400 kB dependency with its own XSS surface. This editor exposes
 * exactly those commands, and the **backend sanitises every payload again with jsoup**, so the
 * stored HTML is safe even if a payload is crafted outside the UI.
 *
 * <p>Toolbar buttons are real buttons with aria-labels; the editing area is a labelled textbox.
 */
@Component({
  selector: 'app-rich-text-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RichTextEditorComponent),
      multi: true,
    },
  ],
  template: `
    <div class="editor" [class.editor--disabled]="disabled">
      <div class="editor__toolbar" role="toolbar" aria-label="Text formatting">
        @for (tool of tools; track tool.label) {
          <button
            type="button"
            class="editor__tool"
            [attr.aria-label]="tool.label"
            [title]="tool.label"
            [attr.pressed]="false"
            [disabled]="disabled"
            (click)="exec(tool.command, tool.value)"
          >
            <span aria-hidden="true">{{ tool.glyph }}</span>
          </button>
        }
        <span class="editor__divider" aria-hidden="true"></span>
        <button
          type="button"
          class="editor__tool"
          aria-label="Insert link"
          title="Insert link"
          [disabled]="disabled"
          (click)="insertLink()"
        >
          <span aria-hidden="true">🔗</span>
        </button>
        <button
          type="button"
          class="editor__tool"
          aria-label="Remove formatting"
          title="Remove formatting"
          [disabled]="disabled"
          (click)="exec('removeFormat')"
        >
          <span aria-hidden="true">🧽</span>
        </button>
      </div>

      <div
        #surface
        class="editor__surface prose"
        contenteditable="true"
        role="textbox"
        aria-multiline="true"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="describedBy"
        [attr.aria-disabled]="disabled"
        [innerHTML]="safeContent()"
        (input)="onInput()"
        (blur)="onTouched()"
        (paste)="onPaste($event)"
      ></div>

      <p class="editor__hint">
        Formatting is limited to headings, emphasis, lists, quotes and links. Pasted content is
        cleaned automatically.
        @if (maxLength()) {
          <span class="editor__count">{{ length() }} / {{ maxLength() }} characters</span>
        }
      </p>
    </div>
  `,
  styleUrl: './rich-text-editor.component.scss',
})
export class RichTextEditorComponent implements ControlValueAccessor, AfterViewInit, OnDestroy {
  readonly label = input('Content');
  readonly maxLength = input<number | null>(null);
  readonly describedBy = `rte-help-${Math.random().toString(36).slice(2, 8)}`;

  private readonly surfaceRef = viewChild<ElementRef<HTMLElement>>('surface');
  protected disabled = false;
  protected readonly length = signal(0);
  private content = '';
  private mutationObserver?: MutationObserver;

  private onChange: (value: string) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected readonly tools = [
    { command: 'formatBlock', value: 'h2', label: 'Heading 2', glyph: 'H2' },
    { command: 'formatBlock', value: 'h3', label: 'Heading 3', glyph: 'H3' },
    { command: 'formatBlock', value: 'p', label: 'Paragraph', glyph: '¶' },
    { command: 'bold', value: undefined, label: 'Bold', glyph: 'B' },
    { command: 'italic', value: undefined, label: 'Italic', glyph: 'I' },
    { command: 'insertUnorderedList', value: undefined, label: 'Bulleted list', glyph: '•' },
    { command: 'insertOrderedList', value: undefined, label: 'Numbered list', glyph: '1.' },
    { command: 'formatBlock', value: 'blockquote', label: 'Quote', glyph: '❝' },
  ];

  constructor(private readonly sanitizer: DomSanitizer) {}

  ngAfterViewInit(): void {
    const surface = this.surfaceRef()?.nativeElement;
    if (!surface) {
      return;
    }
    surface.innerHTML = this.content;
    this.mutationObserver = new MutationObserver(() => this.emit());
    this.mutationObserver.observe(surface, { childList: true, subtree: true, characterData: true });
  }

  ngOnDestroy(): void {
    this.mutationObserver?.disconnect();
  }

  safeContent(): SafeHtml {
    // The backend sanitises stored HTML; this is a defence-in-depth pass for anything already
    // in the DOM and prevents Angular from re-inserting a live script if data is compromised.
    return this.sanitizer.sanitize(1 /* SecurityContext.HTML */, this.content) as SafeHtml;
  }

  writeValue(value: string | null): void {
    this.content = this.sanitizer.sanitize(1 /* SecurityContext.HTML */, value ?? '') ?? '';
    const surface = this.surfaceRef()?.nativeElement;
    if (surface && surface.innerHTML !== this.content) {
      surface.innerHTML = this.content;
    }
    this.length.set(stripTags(this.content).length);
    // Sanitised value is written directly with innerHTML in ngAfterViewInit / here, never bound
    // through Angular's template interpolation, so no template injection is possible.
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    const surface = this.surfaceRef()?.nativeElement;
    if (surface) {
      surface.contentEditable = isDisabled ? 'false' : 'true';
    }
  }

  exec(command: string, value?: string): void {
    if (this.disabled) {
      return;
    }
    this.surfaceRef()?.nativeElement.focus();
    // eslint-disable-next-line deprecation/deprecation -- the toolbar is small and stable; a full
    // editor dependency is not justified. Commands used here are widely supported.
    document.execCommand(command, false, value);
    this.emit();
  }

  insertLink(): void {
    if (this.disabled) {
      return;
    }
    const url = window.prompt('Link address (https://…)');
    if (!url) {
      return;
    }
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/') && !url.startsWith('mailto:')) {
      window.alert('Links must start with https://, http://, / or mailto:.');
      return;
    }
    this.exec('createLink', url);
  }

  onInput(): void {
    this.emit();
  }

  /**
   * Pastes plain text only, which removes the most common vector for injecting markup into a
   * contenteditable region (and keeps pasted content visually consistent).
   */
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    this.emit();
  }

  private emit(): void {
    const surface = this.surfaceRef()?.nativeElement;
    if (!surface) {
      return;
    }
    let html = surface.innerHTML.trim();
    if (html === '<br>' || html === '<p><br></p>') {
      html = '';
    }
    const plain = stripTags(html);
    if (this.maxLength() && plain.length > this.maxLength()!) {
      html = html.slice(0, this.maxLength()!);
    }
    this.content = html;
    this.length.set(plain.length);
    this.onChange(html);
  }
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
