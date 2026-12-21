import { Component, computed, inject, signal } from '@angular/core';
import { InventoryService } from './inventory.service';
import { OpResult, Receipt, ReceiptLine, remainingToReceive, unitsExpected, unitsReceived } from './models';

@Component({
  selector: 'app-receiving',
  template: `
    <h2>Receiving</h2>
    <div class="tabs">
      <button [class.active]="showOpen()" (click)="showOpen.set(true)">Open</button>
      <button [class.active]="!showOpen()" (click)="showOpen.set(false)">Received</button>
    </div>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    @for (r of receipts(); track r.id) {
      <section class="card">
        <div class="row">
          <strong>{{ r.number }}</strong>
          <span class="badge" [attr.data-status]="r.status">{{ r.status === 'InProgress' ? 'In progress' : r.status }}</span>
          <span class="muted">{{ r.supplier }}</span>
          <span class="spacer"></span>
          <span [class.error]="overdue(r)" [class.muted]="!overdue(r)">Due {{ r.due }}{{ overdue(r) ? ' · overdue' : '' }}</span>
        </div>
        <progress [value]="received(r)" [max]="expected(r)"></progress>
        <p class="muted">{{ received(r) }} of {{ expected(r) }} units received</p>

        <table>
          <thead><tr><th>SKU</th><th class="num">Received</th><th class="num">Expected</th><th></th></tr></thead>
          <tbody>
            @for (l of r.lines; track l.sku) {
              <tr>
                <td>{{ l.sku }}</td>
                <td class="num">{{ l.received }}</td>
                <td class="num">{{ l.expected }}</td>
                <td class="actions">
                  @if (r.status !== 'Received' && left(l) > 0) {
                    <button class="link" (click)="receive(r, l, 1)">+1</button>
                    <button class="link" (click)="receiveSome(r, l)">Receive…</button>
                    <button class="link" (click)="receive(r, l, left(l))">Receive rest</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        @if (r.status !== 'Received' && received(r) > 0) {
          <button class="link danger" (click)="closeShort(r)">Close as short</button>
        }
      </section>
    } @empty {
      <p class="muted">Nothing here.</p>
    }
  `,
})
export class ReceivingComponent {
  private service = inject(InventoryService);
  showOpen = signal(true);
  error = signal('');

  receipts = computed(() => {
    this.service.revision();
    return this.service.inventory.data.receipts
      .filter(r => (r.status !== 'Received') === this.showOpen())
      .sort((a, b) => a.due.localeCompare(b.due));
  });

  expected = unitsExpected;
  received = unitsReceived;
  left = remainingToReceive;
  overdue = (r: Receipt) => r.status !== 'Received' && r.due < this.service.today();

  receive(r: Receipt, line: ReceiptLine, quantity: number) {
    this.report(this.service.inventory.receiveUnits(r.id, line.sku, quantity));
  }

  receiveSome(r: Receipt, line: ReceiptLine) {
    const text = prompt(`How many ${line.sku} arrived? Up to ${remainingToReceive(line)}.`, '1');
    if (text !== null) this.receive(r, line, Number(text));
  }

  closeShort(r: Receipt) {
    const missing = unitsExpected(r) - unitsReceived(r);
    if (confirm(`${missing} units were not received. Close ${r.number} anyway?`)) {
      this.report(this.service.inventory.closeReceipt(r.id));
    }
  }

  private report(result: OpResult) {
    this.error.set(result.ok ? '' : result.error);
  }
}
