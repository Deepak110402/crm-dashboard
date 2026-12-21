import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventoryService } from './inventory.service';
import { isLow } from './models';

@Component({
  selector: 'app-overview',
  imports: [RouterLink, DecimalPipe],
  template: `
    <h2>Warehouse</h2>
    <section class="tiles">
      <div class="card"><span class="muted">Items</span><strong>{{ s().itemCount }}</strong></div>
      <div class="card"><span class="muted">Low stock</span><strong [class.error]="s().lowStockItems > 0">{{ s().lowStockItems }}</strong></div>
      <div class="card"><span class="muted">Stock value</span><strong>₹{{ s().stockValue | number: '1.0-0' : 'en-IN' }}</strong></div>
      <div class="card"><span class="muted">Units incoming</span><strong>{{ s().unitsIncoming }}</strong></div>
    </section>

    <section class="card">
      <h3>Needs attention</h3>
      <ul class="plain">
        <li><a routerLink="/receiving">{{ s().openReceipts }} open receipts</a>
          @if (s().overdueReceipts > 0) { <span class="badge" data-status="Overdue">{{ s().overdueReceipts }} overdue</span> }</li>
        <li><a routerLink="/shipping">{{ s().shipmentsToPick }} shipments to pick</a></li>
        <li><a routerLink="/shipping">{{ s().shipmentsToShip }} packed and ready to ship</a></li>
      </ul>
    </section>

    <section class="card">
      <h3>Low stock</h3>
      @if (low().length === 0) { <p class="muted">Nothing is below its reorder level.</p> }
      <ul class="plain">
        @for (i of low(); track i.id) {
          <li><a routerLink="/items">{{ i.name }}</a> <span class="muted">{{ i.sku }} · {{ i.onHand }} on hand, reorder at {{ i.reorderLevel }}</span></li>
        }
      </ul>
    </section>

    <p><button class="link" (click)="reset()">Reset demo data</button></p>
  `,
})
export class OverviewComponent {
  private service = inject(InventoryService);
  s = computed(() => { this.service.revision(); return this.service.inventory.summarize(); });
  low = computed(() => { this.service.revision(); return this.service.inventory.data.items.filter(isLow); });

  reset() {
    if (confirm('Put the sample warehouse data back? Your changes will be lost.')) this.service.inventory.resetDemo();
  }
}
