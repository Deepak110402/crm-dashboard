import {
  InventoryData, Item, OpResult, Receipt, Shipment, Summary,
  isLow, remainingToPick, remainingToReceive, unitsExpected, unitsReceived,
} from './models';
import { createSeed, newId } from './seed';

const ok: OpResult = { ok: true };
const fail = (error: string): OpResult => ({ ok: false, error });
const sameSku = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * The rules of the warehouse pages: items, receiving and shipping.
 * It knows nothing about Angular or the browser, so every rule can be tested directly.
 * It is the same set of rules as the CrmMobile.Core library in the crm-mobile app.
 */
export class Inventory {
  constructor(
    public data: InventoryData,
    private readonly today: () => string,
    private readonly saved: (data: InventoryData) => void = () => {},
    private readonly now: () => Date = () => new Date(),
  ) {}

  // ---- reading ---------------------------------------------------------------------------

  item(id: string) { return this.data.items.find(i => i.id === id); }
  itemBySku(sku: string) { return this.data.items.find(i => sameSku(i.sku, sku)); }
  receipt(id: string) { return this.data.receipts.find(r => r.id === id); }
  shipment(id: string) { return this.data.shipments.find(s => s.id === id); }

  findItems(text: string, lowStockOnly = false): Item[] {
    const query = text.trim().toLowerCase();
    return this.data.items
      .filter(i => !lowStockOnly || isLow(i))
      .filter(i => !query || [i.name, i.sku, i.location].some(v => v.toLowerCase().includes(query)))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  }

  summarize(): Summary {
    const open = this.data.receipts.filter(r => r.status !== 'Received');
    const today = this.today();
    return {
      itemCount: this.data.items.length,
      lowStockItems: this.data.items.filter(isLow).length,
      stockValue: this.data.items.reduce((sum, i) => sum + i.onHand * i.price, 0),
      openReceipts: open.length,
      overdueReceipts: open.filter(r => r.due < today).length,
      unitsIncoming: open.reduce((n, r) => n + unitsExpected(r) - unitsReceived(r), 0),
      shipmentsToPick: this.data.shipments.filter(s => s.status === 'Picking').length,
      shipmentsToShip: this.data.shipments.filter(s => s.status === 'Packed').length,
    };
  }

  // ---- items -----------------------------------------------------------------------------

  addItem(sku: string, name: string, location: string, onHand: number, reorderLevel: number, price: number): OpResult {
    sku = sku.trim();
    name = name.trim();
    if (!sku) return fail('Enter a SKU.');
    if (!name) return fail('Enter a name.');
    if (this.itemBySku(sku)) return fail(`SKU ${sku} already exists.`);
    if (!Number.isInteger(onHand) || onHand < 0) return fail('Stock on hand must be a whole number, zero or more.');
    if (!Number.isInteger(reorderLevel) || reorderLevel < 0) return fail('Reorder level must be a whole number, zero or more.');
    if (!Number.isFinite(price) || price < 0) return fail('Price cannot be negative.');

    this.data.items.push({ id: newId(), sku, name, location: location.trim(), onHand, reorderLevel, price });
    return this.commit();
  }

  /** Adds or removes units after a count or a correction. */
  adjustStock(itemId: string, delta: number): OpResult {
    const item = this.item(itemId);
    if (!item) return fail('Item not found.');
    if (item.onHand + delta < 0) return fail(`Only ${item.onHand} in stock.`);
    item.onHand += delta;
    return this.commit();
  }

  // ---- receiving -------------------------------------------------------------------------

  receiveUnits(receiptId: string, sku: string, quantity: number): OpResult {
    const receipt = this.receipt(receiptId);
    if (!receipt) return fail('Receipt not found.');
    if (receipt.status === 'Received') return fail('This receipt is already closed.');
    if (!Number.isInteger(quantity) || quantity <= 0) return fail('Quantity must be at least 1.');

    const line = receipt.lines.find(l => sameSku(l.sku, sku));
    if (!line) return fail(`${sku} is not on this receipt.`);
    const left = remainingToReceive(line);
    if (quantity > left) return fail(`Only ${left} more of ${line.sku} ${left === 1 ? 'is' : 'are'} expected.`);

    const item = this.itemBySku(line.sku);
    if (!item) return fail(`${line.sku} is not in the item list.`);

    line.received += quantity;
    item.onHand += quantity;
    receipt.status = receipt.lines.every(l => remainingToReceive(l) <= 0) ? 'Received' : 'InProgress';
    return this.commit();
  }

  /** Closes a receipt that arrived short. Whatever was received stays in stock. */
  closeReceipt(receiptId: string): OpResult {
    const receipt = this.receipt(receiptId);
    if (!receipt) return fail('Receipt not found.');
    if (receipt.status === 'Received') return fail('This receipt is already closed.');
    if (unitsReceived(receipt) === 0) return fail('Nothing has been received yet.');
    receipt.status = 'Received';
    return this.commit();
  }

  // ---- shipping --------------------------------------------------------------------------

  /** Takes units off the shelf for a shipment. */
  pickUnits(shipmentId: string, sku: string, quantity: number): OpResult {
    const shipment = this.shipment(shipmentId);
    if (!shipment) return fail('Shipment not found.');
    if (shipment.status !== 'Picking') return fail('This shipment is no longer being picked.');
    if (!Number.isInteger(quantity) || quantity <= 0) return fail('Quantity must be at least 1.');

    const line = shipment.lines.find(l => sameSku(l.sku, sku));
    if (!line) return fail(`${sku} is not on this shipment.`);
    const left = remainingToPick(line);
    if (quantity > left) return fail(`Only ${left} more of ${line.sku} ${left === 1 ? 'is' : 'are'} needed.`);

    const item = this.itemBySku(line.sku);
    if (!item) return fail(`${line.sku} is not in the item list.`);
    if (item.onHand < quantity) return fail(`Only ${item.onHand} of ${line.sku} in stock.`);

    line.picked += quantity;
    item.onHand -= quantity;
    return this.commit();
  }

  pack(shipmentId: string): OpResult {
    const shipment = this.shipment(shipmentId);
    if (!shipment) return fail('Shipment not found.');
    if (shipment.status !== 'Picking') return fail('This shipment is already packed.');
    if (shipment.lines.some(l => remainingToPick(l) > 0)) return fail('Pick every line before packing.');
    shipment.status = 'Packed';
    return this.commit();
  }

  ship(shipmentId: string, carrier: string, tracking: string): OpResult {
    const shipment = this.shipment(shipmentId);
    if (!shipment) return fail('Shipment not found.');
    if (shipment.status === 'Shipped') return fail('This shipment has already shipped.');
    if (shipment.status !== 'Packed') return fail('Pack the shipment first.');

    carrier = carrier.trim();
    tracking = tracking.trim();
    if (!carrier) return fail('Choose a carrier.');
    if (tracking.length < 5) return fail('Enter a tracking number (at least 5 characters).');

    shipment.carrier = carrier;
    shipment.tracking = tracking;
    shipment.shippedAt = this.now().toISOString();
    shipment.status = 'Shipped';
    return this.commit();
  }

  // ---- demo ------------------------------------------------------------------------------

  /** Puts the sample data back, for demos. */
  resetDemo(): void {
    this.data = createSeed(this.today());
    this.commit();
  }

  private commit(): OpResult {
    this.saved(this.data);
    return ok;
  }
}

export type { Receipt, Shipment };
