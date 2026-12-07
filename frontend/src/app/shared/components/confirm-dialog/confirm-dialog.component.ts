import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ModalComponent } from '../modal/modal.component';
import { ButtonComponent } from '../button/button.component';

/** Single global confirmation dialog driven by {@link ConfirmService}. */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModalComponent, ButtonComponent],
  template: `
    <app-modal
      [open]="!!confirm.pending()"
      [title]="confirm.pending()?.title ?? ''"
      [description]="confirm.pending()?.message ?? ''"
      size="sm"
      (closed)="confirm.respond(false)"
    >
      <div modal-footer>
        <app-button variant="ghost" (pressed)="confirm.respond(false)">
          {{ confirm.pending()?.cancelLabel ?? 'Cancel' }}
        </app-button>
        <app-button
          [variant]="confirm.pending()?.tone === 'danger' ? 'danger' : 'primary'"
          (pressed)="confirm.respond(true)"
        >
          {{ confirm.pending()?.confirmLabel ?? 'Confirm' }}
        </app-button>
      </div>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);
}
