import { InventoryData, Item } from './models';

/** Formats a date as YYYY-MM-DD in local time, moved by a number of days. */
export function dayOffset(today: string, days: number): string {
  const [y, m, d] = today.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function todayString(now = new Date()): string {
  return dayOffset([now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-'), 0);
}

let counter = 0;
export const newId = () => `id-${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Sample warehouse data, so every page has something to show on first visit. */
export function createSeed(today: string): InventoryData {
  const item = (sku: string, name: string, location: string, onHand: number, reorderLevel: number, price: number): Item =>
    ({ id: newId(), sku, name, location, onHand, reorderLevel, price });
  const rl = (sku: string, expected: number, received = 0) => ({ sku, expected, received });
  const sl = (sku: string, ordered: number, picked = 0) => ({ sku, ordered, picked });

  return {
    items: [
      item('SCN-100', 'Handheld barcode scanner', 'A-01', 24, 10, 8500),
      item('PRN-220', 'Thermal label printer', 'A-02', 6, 8, 18500),
      item('BAT-18', 'Scanner battery pack', 'A-03', 12, 12, 1450),
      item('CBL-USBC', 'USB-C charging cable', 'A-04', 75, 30, 260),
      item('DOCK-5', 'Charging dock, 5 bay', 'A-05', 9, 5, 7200),
      item('LBL-4X6', 'Thermal labels 4x6, roll', 'B-01', 140, 50, 320),
      item('RFID-100', 'RFID tag pack of 100', 'B-02', 35, 20, 2400),
      item('BOX-S', 'Shipping box, small', 'C-01', 400, 150, 28),
      item('BOX-M', 'Shipping box, medium', 'C-02', 260, 100, 42),
      item('BOX-L', 'Shipping box, large', 'C-03', 40, 60, 65),
      item('TAPE-48', 'Packing tape 48 mm', 'C-04', 90, 40, 95),
      item('WRAP-PAL', 'Pallet wrap', 'C-05', 18, 10, 640),
    ],
    receipts: [
      { id: newId(), number: 'RCV-1001', supplier: 'Zebra Distribution', due: dayOffset(today, 1), status: 'Expected',
        lines: [rl('SCN-100', 12), rl('BAT-18', 20)] },
      { id: newId(), number: 'RCV-1002', supplier: 'PackRight Supplies', due: dayOffset(today, 3), status: 'Expected',
        lines: [rl('BOX-L', 100), rl('BOX-M', 50), rl('TAPE-48', 60)] },
      { id: newId(), number: 'RCV-1003', supplier: 'LabelWorks', due: dayOffset(today, -2), status: 'InProgress',
        lines: [rl('LBL-4X6', 200, 80)] },
      { id: newId(), number: 'RCV-0998', supplier: 'Zebra Distribution', due: dayOffset(today, -9), status: 'Received',
        lines: [rl('PRN-220', 4, 4)] },
    ],
    shipments: [
      { id: newId(), number: 'SHP-2001', customer: 'Acme Retail Pvt Ltd', status: 'Picking', carrier: '', tracking: '', shippedAt: '',
        lines: [sl('SCN-100', 6), sl('CBL-USBC', 10), sl('DOCK-5', 2)] },
      { id: newId(), number: 'SHP-2002', customer: 'Northwind Traders', status: 'Picking', carrier: '', tracking: '', shippedAt: '',
        lines: [sl('PRN-220', 2, 2), sl('RFID-100', 5, 5)] },
      { id: newId(), number: 'SHP-2003', customer: 'Contoso Logistics', status: 'Packed', carrier: '', tracking: '', shippedAt: '',
        lines: [sl('LBL-4X6', 20, 20), sl('TAPE-48', 6, 6)] },
      { id: newId(), number: 'SHP-1999', customer: 'Globex Corp', status: 'Shipped', carrier: 'Blue Dart', tracking: 'BD48291055',
        shippedAt: new Date(`${dayOffset(today, -3)}T15:30:00`).toISOString(),
        lines: [sl('BOX-M', 30, 30)] },
    ],
  };
}
