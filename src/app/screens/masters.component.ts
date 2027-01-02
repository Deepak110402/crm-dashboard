import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

export interface Field { key: string; label: string; type?: 'number' | 'check' | 'select'; options?: [string, string][]; }
export interface MasterConfig { title: string; one: string; url: string; fields: Field[]; blank: Record<string, unknown>; }

export const MASTERS: Record<'items' | 'locations' | 'suppliers', MasterConfig> = {
  items: {
    title: 'Items', one: 'item', url: 'items',
    blank: { sku: '', name: '', type: 'Trading', unit: 'pcs', salePrice: 0, purchasePrice: 0, reorderLevel: 0, active: true },
    fields: [
      { key: 'sku', label: 'SKU' }, { key: 'name', label: 'Name' },
      { key: 'type', label: 'Type', type: 'select', options: [['RawMaterial', 'Raw material'], ['FinishedGood', 'Finished good'], ['Trading', 'Trading']] },
      { key: 'unit', label: 'Unit' }, { key: 'salePrice', label: 'Sale price', type: 'number' },
      { key: 'purchasePrice', label: 'Purchase price', type: 'number' }, { key: 'reorderLevel', label: 'Reorder level', type: 'number' },
      { key: 'active', label: 'Active', type: 'check' },
    ],
  },
  locations: {
    title: 'Locations', one: 'location', url: 'locations', blank: { code: '', name: '', active: true },
    fields: [{ key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'active', label: 'Active', type: 'check' }],
  },
  suppliers: {
    title: 'Suppliers', one: 'supplier', url: 'suppliers', blank: { name: '', email: '', phone: '', address: '', active: true },
    fields: [
      { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' },
      { key: 'address', label: 'Address' }, { key: 'active', label: 'Active', type: 'check' },
    ],
  },
};

type Row = Record<string, any>;

/** One screen for the simple master tables; the fields come from MASTERS. */
@Component({
  selector: 'app-masters',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>{{ config.title }}</h2>
    <form class="card editor" (ngSubmit)="save()">
      @for (f of config.fields; track f.key) {
        @switch (f.type) {
          @case ('select') {
            <label>{{ f.label }}<select [(ngModel)]="form[f.key]" [name]="f.key">
              @for (o of f.options; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
            </select></label>
          }
          @case ('check') { <label class="inline"><input type="checkbox" [(ngModel)]="form[f.key]" [name]="f.key"> {{ f.label }}</label> }
          @case ('number') { <label>{{ f.label }}<input type="number" min="0" [(ngModel)]="form[f.key]" [name]="f.key"></label> }
          @default { <label>{{ f.label }}<input [(ngModel)]="form[f.key]" [name]="f.key"></label> }
        }
      }
      <div class="row buttons">
        <button [disabled]="busy">{{ form['id'] ? 'Update ' : 'Add ' }}{{ config.one }}</button>
        @if (form['id']) { <button type="button" class="link" (click)="clear()">Cancel</button> }
      </div>
    </form>
    <app-messages [error]="error" [saved]="saved" />
    <section class="card">
      <input class="search" type="search" placeholder="Search" aria-label="Search" [(ngModel)]="search">
      <div class="scroll">
        <table>
          <thead><tr>@for (f of config.fields; track f.key) { <th>{{ f.label }}</th> }<th></th></tr></thead>
          <tbody>
            @for (r of shown(); track r['id']) {
              <tr>
                @for (f of config.fields; track f.key) { <td>{{ show(r, f) }}</td> }
                <td class="actions"><button class="link" (click)="edit(r)">Edit</button></td>
              </tr>
            } @empty { <tr><td class="muted" [attr.colspan]="config.fields.length + 1">Nothing to show yet.</td></tr> }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class MastersComponent extends Screen {
  config = MASTERS[inject(ActivatedRoute).snapshot.data['master'] as keyof typeof MASTERS];
  rows: Row[] = [];
  form: Row = { ...this.config.blank };
  search = '';

  constructor() { super(); this.refresh(); }

  refresh() { this.load(this.api.get<Row[]>(this.config.url), rows => this.rows = rows); }
  shown() {
    const q = this.search.toLowerCase();
    return this.rows.filter(r => this.config.fields.some(f => String(r[f.key] ?? '').toLowerCase().includes(q)));
  }
  show(r: Row, f: Field) {
    if (f.type === 'check') return r[f.key] ? 'Yes' : 'No';
    return f.options?.find(o => o[0] === r[f.key])?.[1] ?? r[f.key];
  }
  edit(r: Row) { this.form = { ...r }; this.error = this.saved = ''; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  clear() { this.form = { ...this.config.blank }; this.error = ''; }
  save() {
    const id = this.form['id'];
    const request = id ? this.api.put(`${this.config.url}/${id}`, this.form) : this.api.post(this.config.url, this.form);
    this.run(request, 'Saved.', () => { this.clear(); this.refresh(); });
  }
}
