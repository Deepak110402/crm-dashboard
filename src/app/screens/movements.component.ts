import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Location, Movement, Order, OrderLine, Side, Stock } from '../api';
import { day, isOpen, partnerName } from '../helpers';
import { MessagesComponent } from '../messages.component';
import { movementReport, openReport } from '../report';
import { Screen } from '../screen';

interface Draft { line: OrderLine; locationId: number; quantity: number; }

/** Shipping orders (sales) and receiving orders (purchase), made from an open order. */
@Component({
  selector: 'app-movements',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>{{ sales ? 'Shipping orders' : 'Receiving orders' }}</h2>
    <app-messages [error]="error" [saved]="saved" />
    <form class="card" (ngSubmit)="save()">
      <div class="editor">
        <label>{{ sales ? 'Customer order' : 'Purchase order' }}<select [ngModel]="orderId" (ngModelChange)="pick($event)" name="order">
          <option [ngValue]="0">Choose an order</option>
          @for (o of waiting(); track o.id) { <option [ngValue]="o.id">{{ o.number }} {{ name(o) }}</option> }
        </select></label>
        <label>{{ sales ? 'Ship on' : 'Expected on' }}<input type="date" [(ngModel)]="date" name="date"></label>
        <label>Notes<input [(ngModel)]="notes" name="notes"></label>
      </div>
      @if (orderId) {
        <div class="scroll"><table>
          <thead><tr><th>Item</th><th class="num">Left</th><th>{{ sales ? 'Take from' : 'Put into' }}</th><th>Quantity</th></tr></thead>
          <tbody>
            @for (d of draft; track d.line.id) {
              <tr>
                <td>{{ d.line.item.sku }} {{ d.line.item.name }}</td>
                <td class="num">{{ d.line.quantity - d.line.plannedQuantity }}</td>
                <td><select [(ngModel)]="d.locationId" [name]="'loc' + d.line.id" aria-label="Location">
                  <option [ngValue]="0">Choose</option>
                  @for (l of locations; track l.id) { <option [ngValue]="l.id">{{ l.code }}{{ sales ? ' (' + onHand(d.line.itemId, l.id) + ' on hand)' : '' }}</option> }
                </select></td>
                <td><input type="number" min="0" [(ngModel)]="d.quantity" [name]="'qty' + d.line.id" aria-label="Quantity"></td>
              </tr>
            }
          </tbody>
        </table></div>
        <div class="row buttons"><span class="spacer"></span><button [disabled]="busy">Create {{ sales ? 'shipping' : 'receiving' }} order</button></div>
      } @else if (!waiting().length) {
        <p class="muted">Every open order is already covered.</p>
      }
    </form>

    <section class="card scroll">
      <table>
        <thead><tr><th>Number</th><th>Order</th><th>{{ sales ? 'Customer' : 'Supplier' }}</th><th>Date</th><th>Items ({{ sales ? 'shipped' : 'received' }} / asked)</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (m of movements; track m.id) {
            <tr>
              <td>{{ m.number }}</td><td>{{ m.order.number }}</td><td>{{ name(m.order) }}</td><td>{{ m.date }}</td>
              <td>@for (l of m.lines; track l.id) { <div>{{ l.orderLine.item.sku }} at {{ l.location.code }}: {{ l.doneQuantity }} / {{ l.quantity }}</div> }</td>
              <td><span class="badge" [attr.data-status]="m.status">{{ m.status }}</span></td>
              <td class="actions"><button type="button" class="link" (click)="print(m)">Print</button> @if (open(m)) { <button class="link danger" (click)="cancel(m)">Cancel rest</button> }</td>
            </tr>
          } @empty { <tr><td colspan="7" class="muted">Nothing yet.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class MovementsComponent extends Screen {
  side: Side = inject(ActivatedRoute).snapshot.data['side'];
  sales = this.side === 'sales';
  movements: Movement[] = [];
  orders: Order[] = [];
  locations: Location[] = [];
  stock: Stock[] = [];
  orderId = 0;
  date = day();
  notes = '';
  draft: Draft[] = [];
  name = partnerName;
  open = isOpen;

  constructor() {
    super();
    this.load(this.api.get<Location[]>('locations'), l => this.locations = l.filter(x => x.active));
    this.refresh();
  }

  refresh() {
    this.load(this.api.get<Movement[]>(`${this.side}/movements`), m => this.movements = m);
    this.load(this.api.get<Order[]>(`${this.side}/orders`), o => this.orders = o);
    this.load(this.api.get<Stock[]>('inventory/stock'), s => this.stock = s);
  }
  waiting() { return this.orders.filter(o => isOpen(o) && o.lines.some(l => l.quantity > l.plannedQuantity)); }
  onHand(itemId: number, locationId: number) { return this.stock.find(s => s.itemId === itemId && s.locationId === locationId)?.quantity ?? 0; }
  pick(id: number) {
    this.orderId = id;
    const lines = this.orders.find(o => o.id === id)?.lines.filter(l => l.quantity > l.plannedQuantity) ?? [];
    // Suggest the place that already holds the most of the item.
    this.draft = lines.map(line => ({
      line, quantity: line.quantity - line.plannedQuantity,
      locationId: this.stock.filter(s => s.itemId === line.itemId).sort((a, b) => b.quantity - a.quantity)[0]?.locationId ?? 0,
    }));
  }
  save() {
    const chosen = this.draft.filter(d => d.quantity);
    if (chosen.some(d => !d.locationId)) { this.error = 'Choose a location for every line with a quantity.'; return; }
    const body = {
      orderId: this.orderId, date: this.date || null, notes: this.notes,
      lines: chosen.map(d => ({ orderLineId: d.line.id, locationId: d.locationId, quantity: d.quantity })),
    };
    this.run(this.api.post<Movement>(`${this.side}/movements`, body), m => `${m.number} created.`, () => { this.pick(0); this.notes = ''; this.refresh(); });
  }
  print(m: Movement) {
    openReport(movementReport(m, this.sales)).catch(() => this.fail(`Could not make the PDF for ${m.number}.`));
  }
  cancel(m: Movement) {
    if (!confirm(`Cancel what is left on ${m.number}?`)) return;
    this.run(this.api.post(`${this.side}/movements/${m.id}/cancel`), `${m.number} closed.`, () => { this.pick(0); this.refresh(); });
  }
}
