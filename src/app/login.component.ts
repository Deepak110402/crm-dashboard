import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { BeltsComponent } from './belts.component';
import { CrmService } from './crm.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, BeltsComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  host: { '[attr.data-step]': 'step()' },
})
export class LoginComponent {
  private crm = inject(CrmService);
  error = signal('');
  pending = signal(false);
  /** The field in use. It sets the color of the page. */
  step = signal<'start' | 'email' | 'password'>('start');
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  private status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  /** Belts speed up when the form is ready, rush while signing in and crawl after an error. */
  speed = computed(() => this.pending() ? 7 : this.error() ? 0.25 : this.status() === 'VALID' ? 2.2 : 1);

  tryDemo() { this.crm.demo.set(true); }

  submit() {
    if (this.pending()) return;
    const { email, password } = this.form.getRawValue();
    this.error.set('');
    this.pending.set(true);
    this.crm.login(email, password).pipe(finalize(() => this.pending.set(false))).subscribe({
      error: e => this.error.set(e.status === 401 ? 'Wrong email or password.' : 'Cannot reach the API.'),
    });
  }
}
