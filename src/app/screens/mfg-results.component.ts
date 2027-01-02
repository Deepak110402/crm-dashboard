import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MfgOrder, MfgResult } from '../api';
import { day, isOpen } from '../helpers';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

@Component({
  selector: 'app-mfg-results',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>Manufacturing results</h2>
    <app-messages [error]="error" [saved]="saved" />
    <form class="card" (ngSubmit)="save()">
      <div class="editor">
        <label>Manufacturing order<select [ngModel]="orderId" (ngModelChange)="pick($event)" name="order">
          <option [ngValue]="0">Choose</option>
          @for (o of waiting(); track o.id) { <option [ngValue]="o.id">{{ o.number }} {{ o.item.sku }} ({{ o.quantity - o.producedQuantity }} left)</option> }
        </select></label>
        <label>Date<input type="date" [(ngModel)]="date" name="date"></label>
        <label>Good quantity<input type="number" min="0" [(ngModel)]="good" name="good"></label>
        <label>Scrap quantity<input type="number" min="0" [(ngModel)]="scrap" name="scrap"></label>
        <label>Notes<input [(ngModel)]="notes" name="notes"></label>
      </div>
      @if (order(); as o) {
        <p class="muted">Stock that will be used from {{ o.sourceLocation.code }}</p>
        <ul class="plain">@for (c of o.components; track c.itemId) { <li>{{ c.item.sku }} {{ c.item.name }}: {{ c.quantityPer * ((good || 0) + (scrap || 0)) }}</li> }</ul>
      }
      <div class="row buttons"><span class="spacer"></span><button [disabled]="busy || !orderId">Save result</button></div>
    </form>
    <section class="card scroll">
      <table>
        <thead><tr><th>Result</th><th>Order</th><th>Product</th><th>Date</th><th class="num">Good</th><th class="num">Scrap</th><th>Notes</th></tr></thead>
        <tbody>
          @for (r of results; track r.id) {
            <tr><td>{{ r.number }}</td><td>{{ r.mfgOrder.number }}</td><td>{{ r.mfgOrder.item.sku }}</td><td>{{ r.date }}</td>
              <td class="num">{{ r.goodQuantity }}</td><td class="num">{{ r.scrapQuantity }}</td><td>{{ r.notes }}</td></tr>
          } @empty { <tr><td colspan="7" class="muted">No results yet.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class MfgResultsComponent extends Screen {
  orders: MfgOrder[] = [];
  results: MfgResult[] = [];
  orderId = 0;
  date = day();
  good = 0;
  scrap = 0;
  notes = '';

  constructor() { super(); this.refresh(); }

  refresh() {
    this.load(this.api.get<MfgOrder[]>('mfg/orders'), o => this.orders = o);
    this.load(this.api.get<MfgResult[]>('mfg/results'), r => this.results = r);
  }
  waiting() { return this.orders.filter(isOpen); }
  order() { return this.orders.find(o => o.id === this.orderId); }
  pick(id: number) {
    this.orderId = id;
    const o = this.order();
    this.good = o ? o.quantity - o.producedQuantity : 0;
    this.scrap = 0;
  }
  save() {
    const body = { mfgOrderId: this.orderId, date: this.date || null, goodQuantity: this.good || 0, scrapQuantity: this.scrap || 0, notes: this.notes };
    this.run(this.api.post('mfg/results', body), 'Result saved and stock updated.', () => { this.pick(0); this.notes = ''; this.refresh(); });
  }
}
