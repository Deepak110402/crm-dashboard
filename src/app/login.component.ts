import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CrmService } from './crm.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <form class="card login" [formGroup]="form" (ngSubmit)="submit()">
      <h1>CRM Dashboard</h1>
      <p class="muted">Sign in to manage your customers, or try the warehouse pages without the API</p>
      <label>Email <input formControlName="email" type="email" autocomplete="username"></label>
      <label>Password <input formControlName="password" type="password" autocomplete="current-password"></label>
      @if (error()) { <p class="error">{{ error() }}</p> }
      <button [disabled]="form.invalid">Sign in</button>
      <button type="button" class="link" (click)="tryDemo()">Try the warehouse pages in demo mode</button>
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

  tryDemo() { this.crm.demo.set(true); }

  submit() {
    const { email, password } = this.form.getRawValue();
    this.error.set('');
    this.crm.login(email, password).subscribe({
      error: e => this.error.set(e.status === 401 ? 'Wrong email or password.' : 'Cannot reach the API.'),
    });
  }
}
