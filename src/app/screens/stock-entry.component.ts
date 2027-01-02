import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Item, Location, Stock } from '../api';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

/** Stock in and stock out, for movements that do not come from an order. */
@Component({
  selector: 'app-stock-entry',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>{{ isIn ? 'Stock in' : 'Stock out' }}</h2>
    <form class="card editor" (ngSubmit)="save()">
      <label>Item<select [(ngModel)]="itemId" name="item">
        <option [ngValue]="0">Choose</option>
        @for (i of items; track i.id) { <option [ngValue]="i.id">{{ i.sku }} {{ i.name }}</option> }
      </select></label>
      <label>Location<select [(ngModel)]="locationId" name="location">
        <option [ngValue]="0">Choose</option>
        @for (l of locations; track l.id) { <option [ngValue]="l.id">{{ l.code }} {{ l.name }}</option> }
      </select></label>
      <label>Quantity<input type="number" min="1" [(ngModel)]="quantity" name="quantity"></label>
      <label>Reason<input [(ngModel)]="note" name="note"></label>
      <div class="row buttons"><button [disabled]="busy">{{ isIn ? 'Add stock' : 'Remove stock' }}</button></div>
    </form>
    <app-messages [error]="error" [saved]="saved" />
    <section class="card scroll">
      <h3>Stock on hand{{ itemId ? ' for the chosen item' : '' }}</h3>
      <table>
        <thead><tr><th>SKU</th><th>Name</th><th>Location</th><th class="num">On hand</th></tr></thead>
        <tbody>
          @for (s of shown(); track s.itemId + '-' + s.locationId) {
            <tr><td>{{ s.item.sku }}</td><td>{{ s.item.name }}</td><td>{{ s.location.code }}</td><td class="num">{{ s.quantity }}</td></tr>
          } @empty { <tr><td colspan="4" class="muted">No stock.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class StockEntryComponent extends Screen {
  isIn: boolean = inject(ActivatedRoute).snapshot.data['in'];
  items: Item[] = [];
  locations: Location[] = [];
  stock: Stock[] = [];
  itemId = 0;
  locationId = 0;
  quantity = 1;
  note = '';

  constructor() {
    super();
    this.load(this.api.get<Item[]>('items'), i => this.items = i.filter(x => x.active));
    this.load(this.api.get<Location[]>('locations'), l => this.locations = l.filter(x => x.active));
    this.refresh();
  }

  refresh() { this.load(this.api.get<Stock[]>('inventory/stock'), s => this.stock = s); }
  shown() { return this.stock.filter(s => !this.itemId || s.itemId === this.itemId); }
  save() {
    if (!this.itemId || !this.locationId) { this.error = 'Choose an item and a location.'; return; }
    const body = { itemId: this.itemId, locationId: this.locationId, quantity: this.quantity, note: this.note };
    this.run(this.api.post(`inventory/${this.isIn ? 'in' : 'out'}`, body), this.isIn ? 'Stock added.' : 'Stock removed.', () => {
      this.quantity = 1;
      this.note = '';
      this.refresh();
    });
  }
}
