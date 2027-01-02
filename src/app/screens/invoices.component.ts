import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Invoice, Result, Side } from '../api';
import { day, partnerName } from '../helpers';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

/** Sales invoices and purchase invoices, made from results that have not been invoiced. */
@Component({
  selector: 'app-invoices',
  imports: [FormsModule, DecimalPipe, MessagesComponent],
  template: `
    <h2>{{ sales ? 'Sales invoices' : 'Purchase invoices' }}</h2>
    <app-messages [error]="error" [saved]="saved" />
    <form class="card" (ngSubmit)="save()">
      <div class="editor">
        <label>Order to invoice<select [ngModel]="orderId" (ngModelChange)="pick($event)" name="order">
          <option [ngValue]="0">Choose</option>
          @for (o of orders(); track o.id) { <option [ngValue]="o.id">{{ o.number }} {{ name(o) }}</option> }
        </select></label>
        <label>Invoice date<input type="date" [(ngModel)]="date" name="date"></label>
        <label>Due date<input type="date" [(ngModel)]="dueDate" name="due"></label>
        <label>Tax %<input type="number" min="0" max="100" [(ngModel)]="taxPercent" name="tax"></label>
      </div>
      @if (orderId) {
        @for (r of forOrder(); track r.id) {
          <label class="inline"><input type="checkbox" [(ngModel)]="chosen[r.id]" [name]="'r' + r.id">
            {{ r.number }} on {{ r.date }}: @for (l of r.lines; track $index) { {{ l.movementLine.orderLine.item.sku }} × {{ l.quantity }}{{ $last ? '' : ', ' }} }</label>
        }
        <div class="row buttons">
          <span class="spacer"></span>
          <strong>₹{{ subtotal() * (1 + (taxPercent || 0) / 100) | number: '1.2-2' : 'en-IN' }} with tax</strong>
          <button [disabled]="busy">Create invoice</button>
        </div>
      } @else if (!orders().length) {
        <p class="muted">Everything {{ sales ? 'shipped' : 'received' }} has been invoiced.</p>
      }
    </form>

    <section class="card scroll">
      <table>
        <thead><tr><th>Invoice</th><th>{{ sales ? 'Customer' : 'Supplier' }}</th><th>Date</th><th>Due</th><th>Items</th><th class="num">Tax</th><th class="num">Total</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (i of invoices; track i.id) {
            <tr>
              <td>{{ i.number }}<div class="muted">{{ i.order.number }}</div></td><td>{{ name(i.order) }}</td><td>{{ i.date }}</td><td>{{ i.dueDate }}</td>
              <td>@for (l of i.lines; track $index) { <div>{{ l.item.sku }}: {{ l.quantity }} × ₹{{ l.unitPrice | number: '1.0-2' : 'en-IN' }}</div> }</td>
              <td class="num">₹{{ i.tax | number: '1.2-2' : 'en-IN' }}</td>
              <td class="num">₹{{ i.total | number: '1.2-2' : 'en-IN' }}</td>
              <td><span class="badge" [attr.data-status]="i.status">{{ i.status }}</span></td>
              <td class="actions">@if (i.status === 'Unpaid') {
                <button class="link" (click)="act(i, 'pay')">Mark paid</button>
                <button class="link danger" (click)="act(i, 'cancel')">Cancel</button>
              }</td>
            </tr>
          } @empty { <tr><td colspan="9" class="muted">No invoices yet.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class InvoicesComponent extends Screen {
  side: Side = inject(ActivatedRoute).snapshot.data['side'];
  sales = this.side === 'sales';
  invoices: Invoice[] = [];
  results: Result[] = [];
  orderId = 0;
  date = day();
  dueDate = day(30);
  taxPercent = 18;
  chosen: Record<number, boolean> = {};
  name = partnerName;

  constructor() { super(); this.refresh(); }

  refresh() {
    this.load(this.api.get<Invoice[]>(`${this.side}/invoices`), i => this.invoices = i);
    this.load(this.api.get<Result[]>(`${this.side}/results`), r => this.results = r.filter(x => !x.invoiceId));
  }
  orders() { return [...new Map(this.results.map(r => [r.movement.order.id, r.movement.order])).values()]; }
  forOrder() { return this.results.filter(r => r.movement.order.id === this.orderId); }
  pick(id: number) {
    this.orderId = id;
    this.chosen = Object.fromEntries(this.forOrder().map(r => [r.id, true]));
  }
  subtotal() {
    return this.forOrder().filter(r => this.chosen[r.id])
      .flatMap(r => r.lines).reduce((sum, l) => sum + l.quantity * l.movementLine.orderLine.unitPrice, 0);
  }
  save() {
    const resultIds = this.forOrder().filter(r => this.chosen[r.id]).map(r => r.id);
    const body = { resultIds, date: this.date || null, dueDate: this.dueDate || null, taxPercent: this.taxPercent || 0 };
    this.run(this.api.post<Invoice>(`${this.side}/invoices`, body), i => `${i.number} created.`, () => { this.pick(0); this.refresh(); });
  }
  act(i: Invoice, action: 'pay' | 'cancel') {
    if (action === 'cancel' && !confirm(`Cancel ${i.number}?`)) return;
    this.run(this.api.post(`${this.side}/invoices/${i.id}/${action}`), `${i.number} ${action === 'pay' ? 'marked paid' : 'cancelled'}.`, () => this.refresh());
  }
}
