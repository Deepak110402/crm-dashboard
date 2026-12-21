export type ReceiptStatus = 'Expected' | 'InProgress' | 'Received';
export type ShipmentStatus = 'Picking' | 'Packed' | 'Shipped';

export interface Item {
  id: string;
  sku: string;
  name: string;
  location: string;
  onHand: number;
  reorderLevel: number;
  /** Price per unit in rupees. */
  price: number;
}

export interface ReceiptLine { sku: string; expected: number; received: number; }

export interface Receipt {
  id: string;
  number: string;
  supplier: string;
  /** Due date as YYYY-MM-DD. */
  due: string;
  status: ReceiptStatus;
  lines: ReceiptLine[];
}

export interface ShipmentLine { sku: string; ordered: number; picked: number; }

export interface Shipment {
  id: string;
  number: string;
  customer: string;
  status: ShipmentStatus;
  carrier: string;
  tracking: string;
  /** ISO timestamp, empty until the shipment leaves. */
  shippedAt: string;
  lines: ShipmentLine[];
}

export interface InventoryData { items: Item[]; receipts: Receipt[]; shipments: Shipment[]; }

export type OpResult = { ok: true } | { ok: false; error: string };

export interface Summary {
  itemCount: number;
  lowStockItems: number;
  stockValue: number;
  openReceipts: number;
  overdueReceipts: number;
  unitsIncoming: number;
  shipmentsToPick: number;
  shipmentsToShip: number;
}

export const isLow = (item: Item) => item.onHand <= item.reorderLevel;
export const remainingToReceive = (line: ReceiptLine) => line.expected - line.received;
export const remainingToPick = (line: ShipmentLine) => line.ordered - line.picked;
export const unitsExpected = (r: Receipt) => r.lines.reduce((n, l) => n + l.expected, 0);
export const unitsReceived = (r: Receipt) => r.lines.reduce((n, l) => n + l.received, 0);
export const unitsOrdered = (s: Shipment) => s.lines.reduce((n, l) => n + l.ordered, 0);
export const unitsPicked = (s: Shipment) => s.lines.reduce((n, l) => n + l.picked, 0);
