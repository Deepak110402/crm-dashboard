import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { switchMap } from 'rxjs';
import { Count, Item, Location } from '../api';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

@Component({
  selector: 'app-counts',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>Inventory check</h2>
    <form class="card editor" (ngSubmit)="start()">
      <label>Location<select [(ngModel)]="locationId" name="location">
        <option [ngValue]="0">Choose</option>
        @for (l of locations; track l.id) { <option [ngValue]="l.id">{{ l.code }} {{ l.name }}</option> }
      </select></label>
      <label>Notes<input [(ngModel)]="notes" name="notes"></label>
      <div class="row buttons"><button [disabled]="busy">Start check</button></div>
    </form>
    <app-messages [error]="error" [saved]="saved" />

    @for (c of counts; track c.id) {
      <section class="card">
        <div class="row">
          <strong>{{ c.number }}</strong>
          <span class="badge" [attr.data-status]="c.status">{{ c.status }}</span>
          <span class="muted">{{ c.location.code }} on {{ c.date }}. {{ c.notes }}</span>
        </div>
        <div class="scroll"><table>
          <thead><tr><th>Item</th><th class="num">In system</th><th>Counted</th><th class="num">Difference</th></tr></thead>
          <tbody>
            @for (l of c.lines; track l.itemId) {
              <tr>
                <td>{{ l.item.sku }} {{ l.item.name }}</td>
                <td class="num">{{ l.systemQuantity }}</td>
                <td>@if (c.status === 'Open') { <input type="number" min="0" [(ngModel)]="l.countedQuantity" aria-label="Counted quantity"> } @else { {{ l.countedQuantity ?? 'Not counted' }} }</td>
                <td class="num">{{ l.countedQuantity === null ? '' : l.countedQuantity - l.systemQuantity }}</td>
              </tr>
            } @empty { <tr><td colspan="4" class="muted">The system shows no stock here. Add what you find.</td></tr> }
          </tbody>
        </table></div>
        @if (c.status === 'Open') {
          <div class="row buttons">
            <select [ngModel]="0" (ngModelChange)="add(c, $event)" aria-label="Add an item that was found">
              <option [ngValue]="0">Add another item found here</option>
              @for (i of items; track i.id) { <option [ngValue]="i.id">{{ i.sku }} {{ i.name }}</option> }
            </select>
            <span class="spacer"></span>
            <button class="link danger" (click)="cancel(c)">Cancel check</button>
            <button class="link" (click)="save(c)">Save for later</button>
            <button [disabled]="busy" (click)="post(c)">Post differences</button>
          </div>
        }
      </section>
    } @empty { <p class="card muted">No checks yet.</p> }
  `,
})
export class CountsComponent extends Screen {
  counts: Count[] = [];
  locations: Location[] = [];
  items: Item[] = [];
  locationId = 0;
  notes = '';

  constructor() {
    super();
    this.load(this.api.get<Location[]>('locations'), l => this.locations = l.filter(x => x.active));
    this.load(this.api.get<Item[]>('items'), i => this.items = i.filter(x => x.active));
    this.refresh();
  }

  refresh() { this.load(this.api.get<Count[]>('inventory/counts'), c => this.counts = c); }
  start() {
    if (!this.locationId) { this.error = 'Choose a location.'; return; }
    this.run(this.api.post<Count>('inventory/counts', { locationId: this.locationId, notes: this.notes }), c => `${c.number} started.`,
      () => { this.locationId = 0; this.notes = ''; this.refresh(); });
  }
  add(count: Count, itemId: number) {
    const item = this.items.find(i => i.id === itemId);
    if (item && !count.lines.some(l => l.itemId === itemId)) count.lines.push({ itemId, item, systemQuantity: 0, countedQuantity: 0 });
  }
  private lines(c: Count) { return { lines: c.lines.map(l => ({ itemId: l.itemId, countedQuantity: l.countedQuantity })) }; }
  save(c: Count) { this.run(this.api.put(`inventory/counts/${c.id}`, this.lines(c)), `${c.number} saved.`, () => this.refresh()); }
  post(c: Count) {
    if (!confirm(`Change stock to the counted quantities for ${c.number}?`)) return;
    // Save what is on screen, then post it.
    const request = this.api.put(`inventory/counts/${c.id}`, this.lines(c))
      .pipe(switchMap(() => this.api.post(`inventory/counts/${c.id}/post`)));
    this.run(request, `${c.number} posted and stock updated.`, () => this.refresh());
  }
  cancel(c: Count) {
    if (!confirm(`Cancel ${c.number}?`)) return;
    this.run(this.api.post(`inventory/counts/${c.id}/cancel`), `${c.number} cancelled.`, () => this.refresh());
  }
}
