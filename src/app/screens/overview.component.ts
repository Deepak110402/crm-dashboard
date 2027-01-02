import { DecimalPipe } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MessagesComponent } from '../messages.component';
import { Screen } from '../screen';

interface Overview {
  items: number; stockValue: number; salesOrdersOpen: number; shippingOrdersOpen: number; purchaseOrdersOpen: number;
  receivingOrdersOpen: number; mfgOrdersOpen: number; receivable: number; payable: number;
  lowStock: { id: number; sku: string; name: string; onHand: number; reorderLevel: number }[];
}

@Component({
  selector: 'app-overview',
  imports: [RouterLink, DecimalPipe, MessagesComponent],
  template: `
    <h2>Dashboard</h2>
    <app-messages [error]="error" />
    @if (o; as o) {
      <section class="tiles">
        <div class="card"><span class="muted">Items</span><strong>{{ o.items }}</strong></div>
        <div class="card"><span class="muted">Stock value at cost</span><strong>₹{{ o.stockValue | number: '1.0-0' : 'en-IN' }}</strong></div>
        <div class="card"><span class="muted">To receive (unpaid sales)</span><strong>₹{{ o.receivable | number: '1.0-0' : 'en-IN' }}</strong></div>
        <div class="card"><span class="muted">To pay (unpaid purchases)</span><strong>₹{{ o.payable | number: '1.0-0' : 'en-IN' }}</strong></div>
      </section>
      <section class="card">
        <h3>Open work</h3>
        <div class="work">
          @for (w of work(o); track w.label) {
            <a [routerLink]="w.link" [style.--tone]="w.tone" [class.clear]="!w.count">
              <strong>{{ w.count }}</strong>
              <span>{{ w.label }}</span>
              <small>{{ w.area }}</small>
            </a>
          }
        </div>
      </section>
      <section class="card">
        <h3>Low stock</h3>
        @if (!o.lowStock.length) { <p class="muted">Nothing is below its reorder level.</p> }
        <ul class="low">
          @for (i of o.lowStock; track i.id) {
            <li [class.urgent]="i.onHand < i.reorderLevel / 2">
              <a routerLink="/inventory/stock-in">{{ i.name }}<small>{{ i.sku }}</small></a>
              <div class="bar" role="img" [attr.aria-label]="i.onHand + ' of ' + i.reorderLevel"><i [style.width.%]="100 * i.onHand / i.reorderLevel"></i></div>
              <span class="count"><strong>{{ i.onHand }}</strong> of {{ i.reorderLevel }}</span>
              <span class="short">{{ i.reorderLevel - i.onHand }} short</span>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    h3 { font:800 18px/1.3 Unbounded, system-ui, sans-serif; margin-bottom:14px; }
    .work { display:grid; grid-template-columns:repeat(auto-fit, minmax(132px, 1fr)); gap:14px; }
    .work a { display:grid; gap:2px; padding:16px; border-radius:14px; background:var(--tone); color:#fff; text-decoration:none; box-shadow:0 6px 0 #1d114759; transition:transform .15s, box-shadow .15s; }
    .work a:hover { transform:translateY(-3px); box-shadow:0 9px 0 #1d114759; }
    .work a.clear { opacity:.55; }
    .work strong { font:800 40px/1.2 Unbounded, system-ui, sans-serif; }
    .work span { font-weight:700; }
    .work small { opacity:.85; }
    .low { list-style:none; margin:0; padding:0; display:grid; gap:10px; }
    .low li { --tone:#c77700; display:grid; grid-template-columns:minmax(180px, 1.2fr) 2fr 80px 90px; gap:16px; align-items:center; padding:12px 14px; border-radius:12px; background:#f7f5fd; }
    .low li.urgent { --tone:#c62828; }
    .low a { display:grid; font-weight:700; color:var(--ink); text-decoration:none; }
    .low a:hover { text-decoration:underline; }
    .low small { font-weight:400; color:var(--muted); }
    .bar { height:14px; border-radius:99px; background:#e6e2f3; overflow:hidden; }
    .bar i { display:block; height:100%; border-radius:99px; background:var(--tone); animation:fill .7s ease-out; }
    .count { text-align:right; color:var(--muted); }
    .count strong { color:var(--ink); font-size:18px; }
    .short { justify-self:end; padding:3px 12px; border-radius:99px; background:var(--tone); color:#fff; font-weight:700; font-size:13px; white-space:nowrap; }
    @keyframes fill { from { width:0; } }
    @media (max-width:640px) { .low li { grid-template-columns:1fr auto; gap:8px 12px; } .bar { grid-column:1 / -1; order:3; } .count { order:4; text-align:left; } .short { order:5; } }
    @media (prefers-reduced-motion:reduce) { .bar i { animation:none; } }
  `,
})
export class OverviewComponent extends Screen {
  o?: Overview;
  /** The tones match the colors of each module. */
  work(o: Overview) {
    return [
      { count: o.salesOrdersOpen, label: 'Customer orders', area: 'Sales', tone: '#a5126f', link: '/sales/orders' },
      { count: o.shippingOrdersOpen, label: 'Waiting to ship', area: 'Sales', tone: '#a5126f', link: '/sales/results' },
      { count: o.purchaseOrdersOpen, label: 'Purchase orders', area: 'Purchase', tone: '#066b5c', link: '/purchase/orders' },
      { count: o.receivingOrdersOpen, label: 'Waiting to receive', area: 'Purchase', tone: '#066b5c', link: '/purchase/results' },
      { count: o.mfgOrdersOpen, label: 'Manufacturing orders', area: 'Manufacturing', tone: '#9b1c31', link: '/manufacturing/results' },
    ];
  }
  constructor() { super(); this.load(this.api.get<Overview>('overview'), o => this.o = o); }
}
