import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastOutletComponent } from './shared/components/toast-outlet/toast-outlet.component';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';
import { ProgressBarComponent } from './shared/components/progress-bar/progress-bar.component';

/**
 * Application shell. Holds only the global singletons that must survive route changes: the router
 * outlet, the progress bar, the toast stack and the single confirmation dialog.
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ToastOutletComponent, ConfirmDialogComponent, ProgressBarComponent],
  template: `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <app-progress-bar />
    <router-outlet />
    <app-toast-outlet />
    <app-confirm-dialog />
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }
    `,
  ],
})
export class App {}
