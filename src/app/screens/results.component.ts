import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Movement, MovementLine, Result, Side } from '../api';
import { day, isOpen, partnerName } from '../helpers';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

/** Shipping results (sales) and receiving actuals (purchase). Saving one changes stock. */
@Component({
  selector: 'app-results',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>{{ sales ? 'Shipping results' : 'Receiving actuals' }}</h2>
    <app-messages [error]="error" [saved]="saved" />
    <form class="card" (ngSubmit)="save()">
      <div class="editor">
        <label>{{ sales ? 'Shipping order' : 'Receiving order' }}<select [ngModel]="movementId" (ngModelChange)="pick($event)" name="movement">
          <option [ngValue]="0">Choose</option>
          @for (m of waiting(); track m.id) { <option [ngValue]="m.id">{{ m.number }} {{ name(m.order) }}</option> }
        </select></label>
        <label>{{ sales ? 'Shipped on' : 'Received on' }}<input type="date" [(ngModel)]="date" name="date"></label>
        @if (sales) {
          <label>Carrier<select [(ngModel)]="carrier" name="carrier">
            <option value="">Choose</option>
            @for (c of carriers; track c) { <option [value]="c">{{ c }}</option> }
          </select></label>
        }
        <label>{{ sales ? 'Tracking number' : 'Supplier delivery note' }}<input [(ngModel)]="reference" name="reference"></label>
      </div>
      @if (movementId) {
        <div class="scroll"><table>
          <thead><tr><th>Item</th><th>Location</th><th class="num">Left</th><th>{{ sales ? 'Shipped' : 'Received' }} now</th></tr></thead>
          <tbody>
            @for (d of draft; track d.line.id) {
              <tr>
                <td>{{ d.line.orderLine.item.sku }} {{ d.line.orderLine.item.name }}</td>
                <td>{{ d.line.location.code }}</td>
                <td class="num">{{ d.line.quantity - d.line.doneQuantity }}</td>
                <td><input type="number" min="0" [(ngModel)]="d.quantity" [name]="'qty' + d.line.id" aria-label="Quantity"></td>
              </tr>
            }
          </tbody>
        </table></div>
        <div class="row buttons"><span class="spacer"></span><button [disabled]="busy">{{ sales ? 'Confirm shipment' : 'Confirm receipt' }}</button></div>
      } @else if (!waiting().length) {
        <p class="muted">No {{ sales ? 'shipping' : 'receiving' }} orders are waiting.</p>
      }
    </form>

    <section class="card scroll">
      <table>
        <thead><tr><th>Number</th><th>From</th><th>{{ sales ? 'Customer' : 'Supplier' }}</th><th>Date</th><th>Items</th><th>{{ sales ? 'Carrier and tracking' : 'Delivery note' }}</th><th>Invoice</th></tr></thead>
        <tbody>
          @for (r of results; track r.id) {
            <tr>
              <td>{{ r.number }}</td><td>{{ r.movement.number }}</td><td>{{ name(r.movement.order) }}</td><td>{{ r.date }}</td>
              <td>@for (l of r.lines; track $index) { <div>{{ l.movementLine.orderLine.item.sku }}: {{ l.quantity }}</div> }</td>
              <td>{{ r.carrier }} {{ r.reference }}</td>
              <td><span class="badge" [attr.data-status]="r.invoiceId ? 'Completed' : 'Open'">{{ r.invoiceId ? 'Invoiced' : 'Not yet' }}</span></td>
            </tr>
          } @empty { <tr><td colspan="7" class="muted">Nothing yet.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class ResultsComponent extends Screen {
  side: Side = inject(ActivatedRoute).snapshot.data['side'];
  sales = this.side === 'sales';
  readonly carriers = ['Blue Dart', 'Delhivery', 'DTDC', 'India Post', 'DHL', 'FedEx'];
  results: Result[] = [];
  movements: Movement[] = [];
  movementId = 0;
  date = day();
  carrier = '';
  reference = '';
  draft: { line: MovementLine; quantity: number }[] = [];
  name = partnerName;

  constructor() { super(); this.refresh(); }

  refresh() {
    this.load(this.api.get<Result[]>(`${this.side}/results`), r => this.results = r);
    this.load(this.api.get<Movement[]>(`${this.side}/movements`), m => this.movements = m);
  }
  waiting() { return this.movements.filter(isOpen); }
  pick(id: number) {
    this.movementId = id;
    this.draft = (this.movements.find(m => m.id === id)?.lines ?? [])
      .filter(line => line.quantity > line.doneQuantity)
      .map(line => ({ line, quantity: line.quantity - line.doneQuantity }));
  }
  save() {
    const body = {
      movementId: this.movementId, date: this.date || null, carrier: this.carrier, reference: this.reference,
      lines: this.draft.filter(d => d.quantity).map(d => ({ movementLineId: d.line.id, quantity: d.quantity })),
    };
    this.run(this.api.post<Result>(`${this.side}/results`, body), r => `${r.number} saved and stock updated.`, () => {
      this.pick(0);
      this.carrier = this.reference = '';
      this.refresh();
    });
  }
}
