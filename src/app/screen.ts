import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Directive, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, errorText } from './api';

/** What every screen needs: the API, an error line, a success line and one way to run a request. */
@Directive()
export abstract class Screen {
  protected api = inject(Api);
  private changes = inject(ChangeDetectorRef);
  error = '';
  saved = '';
  busy = false;

  protected load<T>(request: Observable<T>, then: (value: T) => void) {
    request.subscribe({
      next: value => { then(value); this.changes.markForCheck(); },
      error: (e: HttpErrorResponse) => { this.error = errorText(e); this.changes.markForCheck(); },
    });
  }

  protected fail(message: string) { this.error = message; this.changes.markForCheck(); }

  /** For saves: blocks a double click and shows what happened. */
  protected run<T>(request: Observable<T>, message: string | ((value: T) => string), then: (value: T) => void) {
    if (this.busy) return;
    this.busy = true;
    this.error = this.saved = '';
    request.subscribe({
      next: value => {
        this.busy = false;
        this.saved = typeof message === 'string' ? message : message(value);
        then(value);
        this.changes.markForCheck();
      },
      error: (e: HttpErrorResponse) => { this.busy = false; this.error = errorText(e); this.changes.markForCheck(); },
    });
  }
}
