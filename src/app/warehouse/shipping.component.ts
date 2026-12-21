import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventoryService } from './inventory.service';
import { OpResult, Shipment, ShipmentLine, remainingToPick, unitsOrdered, unitsPicked } from './models';

@Component({
  selector: 'app-shipping',
  imports: [FormsModule, DatePipe],
  template: `
    <h2>Shipping</h2>
    <div class="tabs">
      <button [class.active]="showTodo()" (click)="showTodo.set(true)">To do</button>
      <button [class.active]="!showTodo()" (click)="showTodo.set(false)">Shipped</button>
    </div>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    @for (s of shipments(); track s.id) {
      <section class="card">
        <div class="row">
          <strong>{{ s.number }}</strong>
          <span class="badge" [attr.data-status]="s.status">{{ s.status }}</span>
          <span class="muted">{{ s.customer }}</span>
        </div>
        <progress [value]="picked(s)" [max]="ordered(s)"></progress>
        <p class="muted">{{ picked(s) }} of {{ ordered(s) }} units picked</p>

        <table>
          <thead><tr><th>SKU</th><th class="num">Picked</th><th class="num">Ordered</th><th></th></tr></thead>
          <tbody>
            @for (l of s.lines; track l.sku) {
              <tr>
                <td>{{ l.sku }}</td>
                <td class="num">{{ l.picked }}</td>
                <td class="num">{{ l.ordered }}</td>
                <td class="actions">
                  @if (s.status === 'Picking' && left(l) > 0) {
                    <button class="link" (click)="pick(s, l, 1)">+1</button>
                    <button class="link" (click)="pickSome(s, l)">Pick…</button>
                    <button class="link" (click)="pick(s, l, left(l))">Pick all</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>

        @switch (s.status) {
          @case ('Picking') { <button (click)="pack(s)">Mark as packed</button> }
          @case ('Packed') {
            <div class="row">
              <select [ngModel]="carrierFor(s)" (ngModelChange)="carriers[s.id] = $event" [name]="'carrier-' + s.id" aria-label="Carrier">
                <option value="">Carrier…</option>
                @for (c of carrierList; track c) { <option [value]="c">{{ c }}</option> }
              </select>
              <input [ngModel]="trackingFor(s)" (ngModelChange)="tracking[s.id] = $event" [name]="'tracking-' + s.id"
                     placeholder="Tracking number" aria-label="Tracking number">
              <button (click)="ship(s)">Ship</button>
            </div>
          }
          @default {
            <p>Shipped with <strong>{{ s.carrier }}</strong>, tracking <strong>{{ s.tracking }}</strong>
              <span class="muted"> · {{ s.shippedAt | date: 'd MMM y, HH:mm' }}</span>
              <button class="link" (click)="copy(s.tracking)">Copy tracking number</button></p>
          }
        }
      </section>
    } @empty {
      <p class="muted">Nothing here.</p>
    }
  `,
})
export class ShippingComponent {
  private service = inject(InventoryService);
  readonly carrierList = ['Blue Dart', 'Delhivery', 'DTDC', 'India Post', 'DHL', 'FedEx'];
  showTodo = signal(true);
  error = signal('');
  carriers: Record<string, string> = {};
  tracking: Record<string, string> = {};

  shipments = computed(() => {
    this.service.revision();
    return this.service.inventory.data.shipments
      .filter(s => (s.status !== 'Shipped') === this.showTodo())
      .sort((a, b) => a.number.localeCompare(b.number));
  });

  ordered = unitsOrdered;
  picked = unitsPicked;
  left = remainingToPick;
  carrierFor = (s: Shipment) => this.carriers[s.id] ?? '';
  trackingFor = (s: Shipment) => this.tracking[s.id] ?? '';

  pick(s: Shipment, line: ShipmentLine, quantity: number) {
    this.report(this.service.inventory.pickUnits(s.id, line.sku, quantity));
  }

  pickSome(s: Shipment, line: ShipmentLine) {
    const text = prompt(`How many ${line.sku} did you take? Up to ${remainingToPick(line)}.`, '1');
    if (text !== null) this.pick(s, line, Number(text));
  }

  pack(s: Shipment) { this.report(this.service.inventory.pack(s.id)); }

  ship(s: Shipment) { this.report(this.service.inventory.ship(s.id, this.carrierFor(s), this.trackingFor(s))); }

  copy(text: string) {
    navigator.clipboard?.writeText(text).catch(() => this.error.set('Could not copy. Select the number and copy it by hand.'));
  }

  private report(result: OpResult) {
    this.error.set(result.ok ? '' : result.error);
  }
}
