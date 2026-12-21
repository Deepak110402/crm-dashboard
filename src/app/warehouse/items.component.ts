import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { InventoryService } from './inventory.service';
import { Item, isLow } from './models';

@Component({
  selector: 'app-items',
  imports: [ReactiveFormsModule, DecimalPipe],
  template: `
    <h2>Items</h2>

    <form class="card editor" [formGroup]="form" (ngSubmit)="add()">
      <input formControlName="sku" placeholder="SKU" aria-label="SKU">
      <input formControlName="name" placeholder="Name" aria-label="Name">
      <input formControlName="location" placeholder="Shelf" aria-label="Shelf">
      <input formControlName="onHand" type="number" min="0" placeholder="On hand" aria-label="On hand">
      <input formControlName="reorderLevel" type="number" min="0" placeholder="Reorder at" aria-label="Reorder level">
      <input formControlName="price" type="number" min="0" placeholder="Price (₹)" aria-label="Price">
      <button>Add item</button>
    </form>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    <section class="card">
      <div class="toolbar">
        <input class="search" type="search" placeholder="Search SKU, name or shelf" aria-label="Search"
               (input)="query.set($any($event.target).value)">
        <label class="inline"><input type="checkbox" (change)="lowOnly.set($any($event.target).checked)"> Low stock only</label>
      </div>
      <div class="scroll">
        <table>
          <thead><tr><th>SKU</th><th>Name</th><th>Shelf</th><th class="num">On hand</th><th class="num">Reorder at</th><th class="num">Price</th><th></th></tr></thead>
          <tbody>
            @for (i of items(); track i.id) {
              <tr>
                <td>{{ i.sku }}</td>
                <td>{{ i.name }}</td>
                <td>{{ i.location }}</td>
                <td class="num"><span class="badge" [attr.data-status]="low(i) ? 'Low' : 'Ok'">{{ i.onHand }}</span></td>
                <td class="num">{{ i.reorderLevel }}</td>
                <td class="num">₹{{ i.price | number: '1.0-2' : 'en-IN' }}</td>
                <td class="actions">
                  <button class="link" (click)="adjust(i, -10)" aria-label="Remove 10">-10</button>
                  <button class="link" (click)="adjust(i, -1)" aria-label="Remove 1">-1</button>
                  <button class="link" (click)="adjust(i, 1)" aria-label="Add 1">+1</button>
                  <button class="link" (click)="adjust(i, 10)" aria-label="Add 10">+10</button>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="muted">No items match.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class ItemsComponent {
  private service = inject(InventoryService);
  query = signal('');
  lowOnly = signal(false);
  error = signal('');

  items = computed(() => {
    this.service.revision();
    return this.service.inventory.findItems(this.query(), this.lowOnly());
  });

  form = inject(FormBuilder).nonNullable.group({
    sku: [''], name: [''], location: [''], onHand: [0], reorderLevel: [0], price: [0],
  });

  low = isLow;

  add() {
    const v = this.form.getRawValue();
    const result = this.service.inventory.addItem(v.sku, v.name, v.location, Number(v.onHand), Number(v.reorderLevel), Number(v.price));
    if (result.ok) {
      this.error.set('');
      this.form.reset();
    } else {
      this.error.set(result.error);
    }
  }

  adjust(item: Item, delta: number) {
    const result = this.service.inventory.adjustStock(item.id, delta);
    this.error.set(result.ok ? '' : result.error);
  }
}
