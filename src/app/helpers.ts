import { Order } from './api';

/** Today as YYYY-MM-DD in local time, moved by a number of days. */
export function day(offset = 0, now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

export const total = (lines: { quantity: number | null; unitPrice: number | null }[]) =>
  lines.reduce((sum, l) => sum + (l.quantity ?? 0) * (l.unitPrice ?? 0), 0);

export const partnerName = (o: Order) => o.customer?.name ?? o.supplier?.name ?? '';
export const isOpen = (d: { status: string }) => d.status === 'Open' || d.status === 'Partial';
