import { CanDeactivateFn } from '@angular/router';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/**
 * Prevents accidental loss of edits in long forms. The component decides whether it currently has
 * unsaved work; the guard only asks.
 */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component || typeof component.hasUnsavedChanges !== 'function') {
    return true;
  }
  return component.hasUnsavedChanges()
    ? window.confirm('You have unsaved changes. Leave this page and discard them?')
    : true;
};
