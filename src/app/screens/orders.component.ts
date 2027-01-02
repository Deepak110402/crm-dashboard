import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Item, Order, Partner, Side } from '../api';
import { day, partnerName, total } from '../helpers';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

interface Line { itemId: number; quantity: number; unitPrice: number; }

/** Customer orders (sales) and purchase orders (purchase). */
@Component({
  selector: 'app-orders',
  imports: [FormsModule, DecimalPipe, MessagesComponent],
  template: `
    <h2>{{ sales ? 'Customer orders' : 'Purchase orders' }}</h2>
    <app-messages [error]="error" [saved]="saved" />
    <form class="card" (ngSubmit)="save()">
      <h3>{{ id ? 'Change order' : 'New order' }}</h3>
      <div class="editor">
        <label>{{ sales ? 'Customer' : 'Supplier' }}<select [(ngModel)]="partnerId" name="partner">
          <option [ngValue]="0">Choose</option>
          @for (p of partners; track p.id) { <option [ngValue]="p.id">{{ p.name }}</option> }
        </select></label>
        <label>Order date<input type="date" [(ngModel)]="date" name="date"></label>
        <label>Due date<input type="date" [(ngModel)]="dueDate" name="due"></label>
        <label>Notes<input [(ngModel)]="notes" name="notes"></label>
      </div>
      @for (l of lines; track l) {
        <div class="row line">
          <label class="grow">Item<select [ngModel]="l.itemId" (ngModelChange)="choose(l, $event)" [name]="'item' + $index">
            <option [ngValue]="0">Choose an item</option>
            @for (i of items; track i.id) { <option [ngValue]="i.id">{{ i.sku }} {{ i.name }}</option> }
          </select></label>
          <label>Quantity<input type="number" min="1" [(ngModel)]="l.quantity" [name]="'qty' + $index"></label>
          <label>Price (₹)<input type="number" min="0" step="0.01" [(ngModel)]="l.unitPrice" [name]="'price' + $index"></label>
          @if (lines.length > 1) { <button type="button" class="link danger" (click)="lines.splice($index, 1)">Remove</button> }
        </div>
      }
      <div class="row buttons">
        <button type="button" class="link" (click)="addLine()">Add line</button>
        <span class="spacer"></span>
        <strong>₹{{ sum(lines) | number: '1.0-2' : 'en-IN' }}</strong>
        @if (id) { <button type="button" class="link" (click)="clear()">Stop changing</button> }
        <button [disabled]="busy">{{ id ? 'Update order' : 'Save order' }}</button>
      </div>
    </form>

    <section class="card scroll">
      <table>
        <thead><tr><th>Order</th><th>{{ sales ? 'Customer' : 'Supplier' }}</th><th>Due</th><th>Items ({{ sales ? 'shipped' : 'received' }} / ordered)</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (o of orders; track o.id) {
            <tr>
              <td>{{ o.number }}</td><td>{{ name(o) }}</td><td>{{ o.dueDate }}</td>
              <td>@for (l of o.lines; track l.id) { <div>{{ l.item.sku }}: {{ l.doneQuantity }} / {{ l.quantity }}</div> }</td>
              <td class="num">₹{{ sum(o.lines) | number: '1.0-2' : 'en-IN' }}</td>
              <td><span class="badge" [attr.data-status]="o.status">{{ o.status }}</span></td>
              <td class="actions">
                @if (editable(o)) {
                  <button class="link" (click)="edit(o)">Edit</button>
                  <button class="link danger" (click)="cancel(o)">Cancel</button>
                }
                @if (closable(o)) { <button class="link danger" (click)="close(o)">Close short</button> }
              </td>
            </tr>
          } @empty { <tr><td colspan="7" class="muted">No orders yet.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class OrdersComponent extends Screen {
  side: Side = inject(ActivatedRoute).snapshot.data['side'];
  sales = this.side === 'sales';
  orders: Order[] = [];
  partners: Partner[] = [];
  items: Item[] = [];
  id = 0;
  partnerId = 0;
  date = day();
  dueDate = day(7);
  notes = '';
  lines: Line[] = [{ itemId: 0, quantity: 1, unitPrice: 0 }];
  name = partnerName;
  sum = total;

  constructor() {
    super();
    this.load(this.api.get<Partner[]>(this.sales ? 'customer-options' : 'suppliers'), p => this.partners = p.filter(x => x.active !== false));
    this.load(this.api.get<Item[]>('items'), i => this.items = i.filter(x => x.active));
    this.refresh();
  }

  refresh() { this.load(this.api.get<Order[]>(`${this.side}/orders`), o => this.orders = o); }
  editable(o: Order) { return o.status === 'Open' && o.lines.every(l => l.plannedQuantity === 0); }
  closable(o: Order) { return o.status === 'Partial' && o.lines.every(l => l.plannedQuantity === l.doneQuantity); }
  addLine() { this.lines.push({ itemId: 0, quantity: 1, unitPrice: 0 }); }
  choose(line: Line, id: number) {
    const item = this.items.find(i => i.id === id);
    line.itemId = id;
    line.unitPrice = (this.sales ? item?.salePrice : item?.purchasePrice) ?? 0;
  }
  edit(o: Order) {
    this.id = o.id;
    this.partnerId = (o.customerId ?? o.supplierId)!;
    this.date = o.date;
    this.dueDate = o.dueDate;
    this.notes = o.notes ?? '';
    this.lines = o.lines.map(l => ({ itemId: l.itemId, quantity: l.quantity, unitPrice: l.unitPrice }));
    this.error = this.saved = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  clear() {
    this.id = this.partnerId = 0;
    this.date = day();
    this.dueDate = day(7);
    this.notes = '';
    this.lines = [{ itemId: 0, quantity: 1, unitPrice: 0 }];
  }
  save() {
    if (!this.partnerId) { this.error = `Choose a ${this.sales ? 'customer' : 'supplier'}.`; return; }
    if (this.lines.some(l => !l.itemId)) { this.error = 'Choose an item on every line.'; return; }
    const body = { partnerId: this.partnerId, date: this.date || null, dueDate: this.dueDate || null, notes: this.notes, lines: this.lines };
    const request = this.id ? this.api.put<Order>(`${this.side}/orders/${this.id}`, body) : this.api.post<Order>(`${this.side}/orders`, body);
    this.run(request, o => `${o.number} saved.`, () => { this.clear(); this.refresh(); });
  }
  close(o: Order) {
    if (!confirm(`Close ${o.number}? The rest will not be ${this.sales ? 'shipped' : 'received'}.`)) return;
    this.run(this.api.post(`${this.side}/orders/${o.id}/cancel`), `${o.number} closed.`, () => this.refresh());
  }
  cancel(o: Order) {
    if (!confirm(`Cancel ${o.number}?`)) return;
    this.run(this.api.post(`${this.side}/orders/${o.id}/cancel`), `${o.number} cancelled.`, () => this.refresh());
  }
}
