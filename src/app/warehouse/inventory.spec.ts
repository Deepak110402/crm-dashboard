import { Inventory } from './inventory';
import { InventoryData } from './models';
import { createSeed, dayOffset } from './seed';

const TODAY = '2026-03-10';

function make() {
  const saves: InventoryData[] = [];
  const inv = new Inventory(createSeed(TODAY), () => TODAY, d => saves.push(d), () => new Date('2026-03-10T09:00:00Z'));
  return { inv, saves };
}

const id = {
  receipt: (inv: Inventory, n: string) => inv.data.receipts.find(r => r.number === n)!.id,
  shipment: (inv: Inventory, n: string) => inv.data.shipments.find(s => s.number === n)!.id,
};
const stock = (inv: Inventory, sku: string) => inv.itemBySku(sku)!.onHand;

describe('Inventory', () => {
  it('sample data only refers to items that exist', () => {
    const { inv } = make();
    const skus = [
      ...inv.data.receipts.flatMap(r => r.lines.map(l => l.sku)),
      ...inv.data.shipments.flatMap(s => s.lines.map(l => l.sku)),
    ];
    for (const sku of skus) expect(inv.itemBySku(sku)).withContext(sku).toBeDefined();
  });

  it('dayOffset moves across month ends', () => {
    expect(dayOffset('2026-03-31', 1)).toBe('2026-04-01');
    expect(dayOffset('2026-03-01', -1)).toBe('2026-02-28');
  });

  describe('items', () => {
    const bad: [string, string, number, number, number][] = [
      ['', 'Name', 1, 1, 1],
      ['NEW-1', '  ', 1, 1, 1],
      ['SCN-100', 'Duplicate', 1, 1, 1],
      ['scn-100', 'Duplicate, other case', 1, 1, 1],
      ['NEW-1', 'Name', -1, 1, 1],
      ['NEW-1', 'Name', 1.5, 1, 1],
      ['NEW-1', 'Name', 1, -1, 1],
      ['NEW-1', 'Name', 1, 1, -5],
    ];
    for (const [sku, name, onHand, reorder, price] of bad) {
      it(`rejects ${JSON.stringify([sku, name, onHand, reorder, price])}`, () => {
        const { inv, saves } = make();
        const before = inv.data.items.length;
        expect(inv.addItem(sku, name, 'Z-01', onHand, reorder, price).ok).toBeFalse();
        expect(inv.data.items.length).toBe(before);
        expect(saves.length).toBe(0);
      });
    }

    it('adds an item that can be found by any part of its text', () => {
      const { inv, saves } = make();
      expect(inv.addItem(' NEW-1 ', ' Rugged tablet ', 'Z-09', 5, 2, 24000).ok).toBeTrue();
      expect(saves.length).toBe(1);
      expect(inv.findItems('rugged').map(i => i.sku)).toEqual(['NEW-1']);
      expect(inv.findItems('z-09').map(i => i.sku)).toEqual(['NEW-1']);
      expect(inv.findItems('new-1').length).toBe(1);
    });

    it('can show only low stock', () => {
      const { inv } = make();
      const low = inv.findItems('', true).map(i => i.sku).sort();
      expect(low).toEqual(['BAT-18', 'BOX-L', 'PRN-220']);
    });

    it('cannot take stock below zero', () => {
      const { inv } = make();
      const item = inv.itemBySku('PRN-220')!;
      expect(inv.adjustStock(item.id, -7).ok).toBeFalse();
      expect(item.onHand).toBe(6);
      expect(inv.adjustStock(item.id, -6).ok).toBeTrue();
      expect(item.onHand).toBe(0);
    });
  });

  describe('receiving', () => {
    it('adds stock and moves the receipt along', () => {
      const { inv } = make();
      const rcv = id.receipt(inv, 'RCV-1001');
      expect(inv.receiveUnits(rcv, 'SCN-100', 5).ok).toBeTrue();
      expect(stock(inv, 'SCN-100')).toBe(29);
      expect(inv.receipt(rcv)!.status).toBe('InProgress');
    });

    it('refuses more than expected, nothing, and unknown lines', () => {
      const { inv, saves } = make();
      const rcv = id.receipt(inv, 'RCV-1001');
      expect(inv.receiveUnits(rcv, 'SCN-100', 13).ok).toBeFalse();
      expect(inv.receiveUnits(rcv, 'SCN-100', 0).ok).toBeFalse();
      expect(inv.receiveUnits(rcv, 'BOX-S', 1).ok).toBeFalse();
      expect(stock(inv, 'SCN-100')).toBe(24);
      expect(saves.length).toBe(0);
    });

    it('closes by itself when every line is complete', () => {
      const { inv } = make();
      const rcv = id.receipt(inv, 'RCV-1001');
      inv.receiveUnits(rcv, 'SCN-100', 12);
      expect(inv.receipt(rcv)!.status).toBe('InProgress');
      inv.receiveUnits(rcv, 'BAT-18', 20);
      expect(inv.receipt(rcv)!.status).toBe('Received');
      expect(inv.receiveUnits(rcv, 'BAT-18', 1).ok).toBeFalse();
    });

    it('can be closed short only once something arrived', () => {
      const { inv } = make();
      const fresh = id.receipt(inv, 'RCV-1002');
      expect(inv.closeReceipt(fresh).ok).toBeFalse();
      const partly = id.receipt(inv, 'RCV-1003');
      expect(inv.closeReceipt(partly).ok).toBeTrue();
      expect(inv.receipt(partly)!.status).toBe('Received');
      expect(stock(inv, 'LBL-4X6')).toBe(140);
      expect(inv.closeReceipt(partly).ok).toBeFalse();
    });
  });

  describe('shipping', () => {
    it('picking takes stock off the shelf and refuses what is not there', () => {
      const { inv } = make();
      const shp = id.shipment(inv, 'SHP-2001');
      expect(inv.pickUnits(shp, 'SCN-100', 6).ok).toBeTrue();
      expect(stock(inv, 'SCN-100')).toBe(18);
      expect(inv.pickUnits(shp, 'SCN-100', 1).ok).toBeFalse();   // already picked all 6

      const dock = inv.itemBySku('DOCK-5')!;
      inv.adjustStock(dock.id, -8);                                // leave 1 on the shelf
      expect(inv.pickUnits(shp, 'DOCK-5', 2).ok).toBeFalse();
      expect(dock.onHand).toBe(1);
    });

    it('packing needs every line picked', () => {
      const { inv } = make();
      expect(inv.pack(id.shipment(inv, 'SHP-2001')).ok).toBeFalse();
      expect(inv.pack(id.shipment(inv, 'SHP-2002')).ok).toBeTrue();
      expect(inv.shipment(id.shipment(inv, 'SHP-2002'))!.status).toBe('Packed');
    });

    it('shipping needs a packed shipment, a carrier and a tracking number', () => {
      const { inv } = make();
      expect(inv.ship(id.shipment(inv, 'SHP-2001'), 'DTDC', 'ABCDE12345').ok).toBeFalse();
      const packed = id.shipment(inv, 'SHP-2003');
      expect(inv.ship(packed, '', 'ABCDE12345').ok).toBeFalse();
      expect(inv.ship(packed, 'DTDC', 'abc').ok).toBeFalse();
      expect(inv.ship(packed, '  DTDC ', ' ABCDE12345 ').ok).toBeTrue();
      const shipped = inv.shipment(packed)!;
      expect(shipped.carrier).toBe('DTDC');
      expect(shipped.tracking).toBe('ABCDE12345');
      expect(shipped.shippedAt).toBe('2026-03-10T09:00:00.000Z');
      expect(inv.ship(packed, 'DTDC', 'ABCDE12345').ok).toBeFalse();
    });

    it('a shipment goes from picking to shipped', () => {
      const { inv } = make();
      const shp = id.shipment(inv, 'SHP-2001');
      for (const l of inv.shipment(shp)!.lines) expect(inv.pickUnits(shp, l.sku, l.ordered).ok).toBeTrue();
      expect(inv.pack(shp).ok).toBeTrue();
      expect(inv.ship(shp, 'Blue Dart', 'BD00112233').ok).toBeTrue();
      expect(inv.shipment(shp)!.status).toBe('Shipped');
    });
  });

  it('saves only after a successful change', () => {
    const { inv, saves } = make();
    inv.adjustStock('missing', 1);
    expect(saves.length).toBe(0);
    inv.adjustStock(inv.itemBySku('BOX-S')!.id, 1);
    expect(saves.length).toBe(1);
  });

  it('summarizes what needs attention', () => {
    const { inv } = make();
    expect(inv.summarize()).toEqual({
      itemCount: 12,
      lowStockItems: 3,
      stockValue: inv.data.items.reduce((s, i) => s + i.onHand * i.price, 0),
      openReceipts: 3,
      overdueReceipts: 1,
      unitsIncoming: 362,
      shipmentsToPick: 2,
      shipmentsToShip: 1,
    });
  });

  it('resetDemo restores the sample data', () => {
    const { inv, saves } = make();
    inv.adjustStock(inv.itemBySku('SCN-100')!.id, 100);
    inv.resetDemo();
    expect(stock(inv, 'SCN-100')).toBe(24);
    expect(saves.length).toBe(2);
  });
});
