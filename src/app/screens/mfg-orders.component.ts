import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BomLine, Item, Location, MfgOrder, Stock } from '../api';
import { day, isOpen } from '../helpers';
import { MessagesComponent } from '../messages.component';
import { mfgReport, openReport } from '../report';
import { Screen } from '../screen';

@Component({
  selector: 'app-mfg-orders',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>Manufacturing orders</h2>
    <app-messages [error]="error" [saved]="saved" />
    <form class="card" (ngSubmit)="save()">
      <div class="editor">
        <label>Product<select [(ngModel)]="form.itemId" name="item">
          <option [ngValue]="0">Choose</option>
          @for (i of products(); track i.id) { <option [ngValue]="i.id">{{ i.sku }} {{ i.name }}</option> }
        </select></label>
        <label>Quantity<input type="number" min="1" [(ngModel)]="form.quantity" name="quantity"></label>
        <label>Take components from<select [(ngModel)]="form.sourceLocationId" name="source">
          <option [ngValue]="0">Choose</option>
          @for (l of locations; track l.id) { <option [ngValue]="l.id">{{ l.code }} {{ l.name }}</option> }
        </select></label>
        <label>Put finished goods into<select [(ngModel)]="form.outputLocationId" name="output">
          <option [ngValue]="0">Choose</option>
          @for (l of locations; track l.id) { <option [ngValue]="l.id">{{ l.code }} {{ l.name }}</option> }
        </select></label>
        <label>Start date<input type="date" [(ngModel)]="form.date" name="date"></label>
        <label>Due date<input type="date" [(ngModel)]="form.dueDate" name="due"></label>
        <label>Notes<input [(ngModel)]="form.notes" name="notes"></label>
      </div>
      @if (form.itemId) {
        <p class="muted">Components needed</p>
        <ul class="plain">
          @for (c of needed(); track c.componentId) {
            <li>{{ c.component.sku }} {{ c.component.name }}: {{ c.quantity * form.quantity }}
              @if (form.sourceLocationId) { <span class="badge" [attr.data-status]="have(c.componentId) < c.quantity * form.quantity ? 'Low' : 'Ok'">{{ have(c.componentId) }} on hand</span> }</li>
          } @empty { <li class="error">No bill of materials. Add one under Master.</li> }
        </ul>
      }
      <div class="row buttons">
        <span class="spacer"></span>
        @if (id) { <button type="button" class="link" (click)="clear()">Stop changing</button> }
        <button [disabled]="busy">{{ id ? 'Update order' : 'Save order' }}</button>
      </div>
    </form>
    <section class="card scroll">
      <table>
        <thead><tr><th>Order</th><th>Product</th><th class="num">Made / ordered</th><th class="num">Scrap</th><th>From and to</th><th>Due</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (o of orders; track o.id) {
            <tr>
              <td>{{ o.number }}</td><td>{{ o.item.sku }} {{ o.item.name }}</td><td class="num">{{ o.producedQuantity }} / {{ o.quantity }}</td>
              <td class="num">{{ o.scrapQuantity }}</td><td>{{ o.sourceLocation.code }} to {{ o.outputLocation.code }}</td><td>{{ o.dueDate }}</td>
              <td><span class="badge" [attr.data-status]="o.status">{{ o.status }}</span></td>
              <td class="actions">
                <button type="button" class="link" (click)="print(o)">Print</button>
                @if (o.status === 'Open') { <button class="link" (click)="edit(o)">Edit</button> }
                @if (open(o)) { <button class="link danger" (click)="cancel(o)">{{ o.status === 'Open' ? 'Cancel' : 'Close' }}</button> }
              </td>
            </tr>
          } @empty { <tr><td colspan="8" class="muted">No manufacturing orders yet.</td></tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class MfgOrdersComponent extends Screen {
  orders: MfgOrder[] = [];
  items: Item[] = [];
  locations: Location[] = [];
  boms: BomLine[] = [];
  stock: Stock[] = [];
  id = 0;
  form = this.blank();
  open = isOpen;

  constructor() {
    super();
    this.load(this.api.get<Item[]>('items'), i => this.items = i);
    this.load(this.api.get<Location[]>('locations'), l => this.locations = l.filter(x => x.active));
    this.load(this.api.get<BomLine[]>('boms'), b => this.boms = b);
    this.load(this.api.get<Stock[]>('inventory/stock'), s => this.stock = s);
    this.refresh();
  }

  blank() { return { itemId: 0, quantity: 1, sourceLocationId: 0, outputLocationId: 0, date: day(), dueDate: day(7), notes: '' }; }
  refresh() { this.load(this.api.get<MfgOrder[]>('mfg/orders'), o => this.orders = o); }
  products() { return this.items.filter(i => i.type === 'FinishedGood' && i.active); }
  needed() { return this.boms.filter(b => b.itemId === this.form.itemId); }
  have(itemId: number) { return this.stock.find(s => s.itemId === itemId && s.locationId === this.form.sourceLocationId)?.quantity ?? 0; }
  edit(o: MfgOrder) {
    this.id = o.id;
    this.form = { itemId: o.itemId, quantity: o.quantity, sourceLocationId: o.sourceLocationId, outputLocationId: o.outputLocationId,
      date: o.date, dueDate: o.dueDate, notes: o.notes ?? '' };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  clear() { this.id = 0; this.form = this.blank(); }
  save() {
    if (!this.form.itemId || !this.form.sourceLocationId || !this.form.outputLocationId) { this.error = 'Choose a product and both locations.'; return; }
    const body = { ...this.form, date: this.form.date || null, dueDate: this.form.dueDate || null };
    const request = this.id ? this.api.put<MfgOrder>(`mfg/orders/${this.id}`, body) : this.api.post<MfgOrder>('mfg/orders', body);
    this.run(request, o => `${o.number} saved.`, () => { this.clear(); this.refresh(); });
  }
  print(o: MfgOrder) {
    openReport(mfgReport(o)).catch(() => this.fail(`Could not make the PDF for ${o.number}.`));
  }
  cancel(o: MfgOrder) {
    if (!confirm(`${o.status === 'Open' ? 'Cancel' : 'Close'} ${o.number}?`)) return;
    this.run(this.api.post(`mfg/orders/${o.id}/cancel`), `${o.number} closed.`, () => this.refresh());
  }
}
