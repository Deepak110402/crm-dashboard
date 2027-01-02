import { Movement, MfgOrder } from './api';
import { partnerName } from './helpers';

/** One printable warehouse document. The scanner app reads the QR code, which holds "CRM:" plus the number. */
export interface Report {
  title: string;
  number: string;
  facts: [string, string][];
  /** Column headings with their widths in millimetres (182 in total). */
  columns: [string, number][];
  rows: string[][];
}

export const qrText = (number: string) => `CRM:${number}`;

export function movementReport(m: Movement, sales: boolean): Report {
  return {
    title: sales ? 'Shipping order' : 'Receiving order',
    number: m.number,
    facts: [
      [sales ? 'Customer order' : 'Purchase order', m.order.number],
      [sales ? 'Customer' : 'Supplier', partnerName(m.order)],
      [sales ? 'Ship on' : 'Expected on', m.date],
      ['Status', m.status],
      ['Notes', m.notes ?? ''],
    ],
    columns: [['SKU', 28], ['Item', 64], [sales ? 'Take from' : 'Put into', 30], ['Quantity', 22], [sales ? 'Shipped' : 'Received', 18], ['Actual', 20]],
    rows: m.lines.map(l => [l.orderLine.item.sku, l.orderLine.item.name, l.location.code, String(l.quantity), String(l.doneQuantity), '']),
  };
}

export function mfgReport(o: MfgOrder): Report {
  return {
    title: 'Manufacturing order',
    number: o.number,
    facts: [
      ['Product', `${o.item.sku} ${o.item.name}`],
      ['Quantity', `${o.quantity} (made ${o.producedQuantity}, scrap ${o.scrapQuantity})`],
      ['Take from', o.sourceLocation.code],
      ['Put into', o.outputLocation.code],
      ['Start and due', `${o.date} to ${o.dueDate}`],
      ['Status', o.status],
      ['Notes', o.notes ?? ''],
    ],
    columns: [['SKU', 34], ['Component', 94], ['Per unit', 22], ['Needed', 32]],
    rows: o.components.map(c => [c.item.sku, c.item.name, String(c.quantityPer), String(c.quantityPer * o.quantity)]),
  };
}

export async function buildPdf(report: Report) {
  // Loaded on first use so the screens stay quick to open.
  const [{ jsPDF }, QR] = await Promise.all([import('jspdf'), import('qrcode')]);
  const toDataURL = QR.toDataURL ?? (QR as unknown as { default: typeof QR }).default.toDataURL;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const left = 14, right = 196, bottom = 280;
  let y = 20;

  pdf.addImage(await toDataURL(qrText(report.number), { margin: 2, width: 400 }), 'PNG', right - 42, 12, 42, 42);
  pdf.setFont('helvetica', 'normal').setFontSize(9).text(report.number, right - 21, 58, { align: 'center' });

  pdf.setFont('helvetica', 'bold').setFontSize(18).text(report.title, left, y);
  pdf.setFontSize(26).text(report.number, left, (y += 12));
  y += 11;
  pdf.setFontSize(10);
  for (const [label, value] of report.facts.filter(f => f[1])) {
    const lines: string[] = pdf.setFont('helvetica', 'normal').splitTextToSize(value, 100);
    pdf.setFont('helvetica', 'bold').text(label, left, y);
    pdf.setFont('helvetica', 'normal').text(lines, left + 34, y);
    y += 6 * lines.length;
  }
  y = Math.max(y, 62) + 4;

  const row = (cells: string[], head: boolean) => {
    pdf.setFont('helvetica', head ? 'bold' : 'normal').setFontSize(10);
    const wrapped: string[][] = cells.map((c, i) => pdf.splitTextToSize(c, report.columns[i][1] - 4));
    const height = 4 + 5 * Math.max(...wrapped.map(w => w.length));
    if (!head && y + height > bottom) {
      pdf.addPage();
      y = 20;
      row(report.columns.map(c => c[0]), true);
      pdf.setFont('helvetica', 'normal');
    }
    let x = left;
    wrapped.forEach((text, i) => {
      const width = report.columns[i][1];
      if (head) pdf.setFillColor(230, 230, 236).rect(x, y, width, height, 'F');
      pdf.rect(x, y, width, height).text(text, x + 2, y + 5.5);
      x += width;
    });
    y += height;
  };
  row(report.columns.map(c => c[0]), true);
  report.rows.forEach(cells => row(cells, false));

  if (y + 22 > bottom) { pdf.addPage(); y = 20; }
  pdf.setFont('helvetica', 'normal').setFontSize(10).text('Checked by', left, y + 18);
  pdf.line(left + 24, y + 18, left + 90, y + 18);
  return pdf;
}

/** Opens the PDF in a new tab. The tab is opened at once so the browser does not block it as a pop-up. */
export async function openReport(report: Report) {
  const tab = window.open('', '_blank');
  try {
    const pdf = await buildPdf(report);
    if (tab) tab.location.href = URL.createObjectURL(pdf.output('blob'));
    else pdf.save(`${report.number}.pdf`);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
