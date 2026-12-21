import { Injectable, signal } from '@angular/core';
import { Inventory } from './inventory';
import { InventoryData } from './models';
import { createSeed, todayString } from './seed';

const KEY = 'crm-dashboard.warehouse.v1';

function load(): InventoryData {
  try {
    const text = localStorage.getItem(KEY);
    if (text) {
      const data = JSON.parse(text) as InventoryData;
      if (Array.isArray(data.items) && Array.isArray(data.receipts) && Array.isArray(data.shipments)) return data;
    }
  } catch {
    // Private mode or damaged data: start again from the sample data.
  }
  return createSeed(todayString());
}

/**
 * Wraps the warehouse rules for Angular. Pages read `inventory` inside a computed or template
 * after reading `revision()`, which goes up after every successful change.
 */
@Injectable({ providedIn: 'root' })
export class InventoryService {
  /** Changes every time the data changes, so signals that read it update. */
  readonly revision = signal(0);

  readonly inventory = new Inventory(
    load(),
    () => todayString(),
    data => {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
      this.revision.update(n => n + 1);
    },
  );

  readonly today = () => todayString();
}
