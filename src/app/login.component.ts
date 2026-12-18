import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CrmService } from './crm.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <form class="card login" [formGroup]="form" (ngSubmit)="submit()">
      <h1>CRM Dashboard</h1>
      <p class="muted">Sign in to manage your customers</p>
      <label>Email <input formControlName="email" type="email" autocomplete="username"></label>
      <label>Password <input formControlName="password" type="password" autocomplete="current-password"></label>
      @if (error()) { <p class="error">{{ error() }}</p> }
      <button [disabled]="form.invalid">Sign in</button>
    </form>
  `,
})
export class LoginComponent {
  private crm = inject(CrmService);
  error = signal('');
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit() {
    const { email, password } = this.form.getRawValue();
    this.error.set('');
    this.crm.login(email, password).subscribe({
      error: e => this.error.set(e.status === 401 ? 'Wrong email or password.' : 'Cannot reach the API.'),
    });
  }
}
