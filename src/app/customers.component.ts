import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CrmService, Customer, Status, Summary } from './crm.service';

@Component({
  selector: 'app-customers',
  imports: [ReactiveFormsModule],
  templateUrl: './customers.component.html',
})
export class CustomersComponent implements OnInit {
  crm = inject(CrmService);
  customers = signal<Customer[]>([]);
  summary = signal<Summary | null>(null);
  total = signal(0);
  page = signal(1);
  pages = computed(() => Math.max(1, Math.ceil(this.total() / 10)));
  editing = signal<number | undefined>(undefined);
  error = signal('');
  private search = '';

  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.maxLength(20)],
    company: ['', Validators.maxLength(100)],
    status: ['Lead' as Status],
  });

  ngOnInit() { if (this.crm.session()) this.load(); }

  load() {
    this.crm.list(this.search, this.page()).subscribe({
      next: r => { this.customers.set(r.items); this.total.set(r.total); },
      error: () => this.error.set('Could not load customers.'),
    });
    this.crm.summary().subscribe(s => this.summary.set(s));
  }

  find(value: string) { this.search = value; this.page.set(1); this.load(); }
  go(step: number) { this.page.update(p => p + step); this.load(); }

  edit(c: Customer) {
    this.editing.set(c.id);
    this.form.reset({ name: c.name, email: c.email, phone: c.phone ?? '', company: c.company ?? '', status: c.status });
  }

  cancel() { this.editing.set(undefined); this.error.set(''); this.form.reset(); }

  save() {
    this.crm.save(this.form.getRawValue(), this.editing()).subscribe({
      next: () => { this.cancel(); this.load(); },
      error: e => this.error.set(e.status === 409 ? 'That email is already used.' : 'Could not save.'),
    });
  }

  remove(c: Customer) {
    if (!confirm(`Delete ${c.name}?`)) return;
    this.crm.remove(c.id).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Could not delete.'),
    });
  }
}
