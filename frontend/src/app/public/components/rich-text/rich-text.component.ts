import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Renders CMS HTML.
 *
 * The content was sanitised server-side by jsoup before storage (allow-list of tags/attributes,
 * no scripts/event handlers/javascript: URLs). This component then sanitises a second time with
 * Angular's DOM sanitiser and binds through `[innerHTML]`, which never executes scripts. Two
 * independent passes mean a compromised database row still cannot inject script into the page.
 */
@Component({
  selector: 'app-rich-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="prose" [innerHTML]="html()"></div>`,
  styles: [':host { display: block; }'],
})
export class RichTextComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input<string | null>(null);

  readonly html = computed<SafeHtml>(
    () => this.sanitizer.sanitize(1 /* SecurityContext.HTML */, this.content() ?? '') ?? '',
  );
}
