import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BomLine, Item } from '../api';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

@Component({
  selector: 'app-bom',
  imports: [FormsModule, MessagesComponent],
  template: `
    <h2>Bill of materials</h2>
    <app-messages [error]="error" [saved]="saved" />
    <form class="card" (ngSubmit)="save()">
      <label>Finished good
        <select [ngModel]="itemId" (ngModelChange)="pick($event)" name="item">
          <option [ngValue]="0">Choose an item</option>
          @for (i of products(); track i.id) { <option [ngValue]="i.id">{{ i.sku }} {{ i.name }}</option> }
        </select>
      </label>
      @if (itemId) {
        <p class="muted">Components needed to make one unit</p>
        @for (l of lines; track $index) {
          <div class="row line">
            <select [(ngModel)]="l.componentId" [name]="'c' + $index" aria-label="Component">
              <option [ngValue]="0">Choose a component</option>
              @for (i of items; track i.id) { @if (i.id !== itemId) { <option [ngValue]="i.id">{{ i.sku }} {{ i.name }}</option> } }
            </select>
            <input type="number" min="1" [(ngModel)]="l.quantity" [name]="'q' + $index" aria-label="Quantity">
            <button type="button" class="link danger" (click)="lines.splice($index, 1)">Remove</button>
          </div>
        }
        <div class="row buttons">
          <button type="button" class="link" (click)="lines.push({ componentId: 0, quantity: 1 })">Add component</button>
          <span class="spacer"></span>
          <button [disabled]="busy">Save</button>
        </div>
      }
    </form>
  `,
})
export class BomComponent extends Screen {
  items: Item[] = [];
  boms: BomLine[] = [];
  itemId = 0;
  lines: { componentId: number; quantity: number }[] = [];

  constructor() {
    super();
    this.load(this.api.get<Item[]>('items'), i => this.items = i);
    this.refresh();
  }

  products() { return this.items.filter(i => i.type === 'FinishedGood'); }
  refresh() { this.load(this.api.get<BomLine[]>('boms'), b => { this.boms = b; if (this.itemId) this.pick(this.itemId); }); }
  pick(id: number) {
    this.itemId = id;
    this.lines = this.boms.filter(b => b.itemId === id).map(b => ({ componentId: b.componentId, quantity: b.quantity }));
  }
  save() {
    this.run(this.api.put(`boms/${this.itemId}`, { components: this.lines.filter(l => l.componentId) }), 'Saved.', () => this.refresh());
  }
}
