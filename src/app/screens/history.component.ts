import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { History, Item, Location } from '../api';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

@Component({
  selector: 'app-history',
  imports: [FormsModule, DatePipe, MessagesComponent],
  template: `
    <h2>Inventory history</h2>
    <div class="card editor">
      <label>Item<select [(ngModel)]="itemId" (ngModelChange)="refresh()">
        <option [ngValue]="0">All items</option>
        @for (i of items; track i.id) { <option [ngValue]="i.id">{{ i.sku }} {{ i.name }}</option> }
      </select></label>
      <label>Location<select [(ngModel)]="locationId" (ngModelChange)="refresh()">
        <option [ngValue]="0">All locations</option>
        @for (l of locations; track l.id) { <option [ngValue]="l.id">{{ l.code }}</option> }
      </select></label>
      <label>Type<select [(ngModel)]="type" (ngModelChange)="refresh()">
        <option value="">All types</option>
        @for (t of types; track t[0]) { <option [value]="t[0]">{{ t[1] }}</option> }
      </select></label>
    </div>
    <app-messages [error]="error" />
    <section class="card scroll">
      <table>
        <thead><tr><th>When</th><th>Type</th><th>Item</th><th>Location</th><th class="num">Change</th><th class="num">Balance</th><th>Document</th><th>Note</th><th>By</th></tr></thead>
        <tbody>
          @for (h of rows; track h.id) {
            <tr>
              <td>{{ h.at + 'Z' | date: 'd MMM y, HH:mm' }}</td><td>{{ label(h.type) }}</td><td>{{ h.item.sku }}</td><td>{{ h.location.code }}</td>
              <td class="num">{{ h.quantity > 0 ? '+' : '' }}{{ h.quantity }}</td><td class="num">{{ h.balanceAfter }}</td>
              <td>{{ h.reference }}</td><td>{{ h.note }}</td><td>{{ h.userEmail }}</td>
            </tr>
          } @empty { <tr><td colspan="9" class="muted">No movements match.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class HistoryComponent extends Screen {
  readonly types = [['StockIn', 'Stock in'], ['StockOut', 'Stock out'], ['CountAdjust', 'Inventory check'], ['Receipt', 'Receipt'],
    ['Shipment', 'Shipment'], ['MfgConsume', 'Used in manufacturing'], ['MfgOutput', 'Manufactured']];
  rows: History[] = [];
  items: Item[] = [];
  locations: Location[] = [];
  itemId = 0;
  locationId = 0;
  type = '';

  constructor() {
    super();
    this.load(this.api.get<Item[]>('items'), i => this.items = i);
    this.load(this.api.get<Location[]>('locations'), l => this.locations = l);
    this.refresh();
  }

  label(type: string) { return this.types.find(t => t[0] === type)?.[1] ?? type; }
  refresh() {
    const filter = [this.itemId && `itemId=${this.itemId}`, this.locationId && `locationId=${this.locationId}`, this.type && `type=${this.type}`]
      .filter(Boolean).join('&');
    this.load(this.api.get<History[]>(`inventory/history?${filter}`), r => this.rows = r);
  }
}
