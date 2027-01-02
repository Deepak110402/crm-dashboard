import { Type } from '@angular/core';
import { Route, Routes } from '@angular/router';
import { CustomersComponent } from './customers.component';
import { BomComponent } from './screens/bom.component';
import { CountsComponent } from './screens/counts.component';
import { HistoryComponent } from './screens/history.component';
import { InvoicesComponent } from './screens/invoices.component';
import { MastersComponent } from './screens/masters.component';
import { MfgOrdersComponent } from './screens/mfg-orders.component';
import { MfgResultsComponent } from './screens/mfg-results.component';
import { MovementsComponent } from './screens/movements.component';
import { OrdersComponent } from './screens/orders.component';
import { OverviewComponent } from './screens/overview.component';
import { ResultsComponent } from './screens/results.component';
import { StockEntryComponent } from './screens/stock-entry.component';

const page = (path: string, title: string, component: Type<unknown>, data: Record<string, unknown> = {}): Route =>
  ({ path, component, data, title: `${title} · CRM Dashboard` });

const trade = (side: 'sales' | 'purchase'): Route[] => [
  page(`${side}/orders`, side === 'sales' ? 'Customer orders' : 'Purchase orders', OrdersComponent, { side }),
  page(`${side}/movements`, side === 'sales' ? 'Shipping orders' : 'Receiving orders', MovementsComponent, { side }),
  page(`${side}/results`, side === 'sales' ? 'Shipping results' : 'Receiving actuals', ResultsComponent, { side }),
  page(`invoice/${side}`, side === 'sales' ? 'Sales invoices' : 'Purchase invoices', InvoicesComponent, { side }),
  { path: side, pathMatch: 'full', redirectTo: `${side}/orders` },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  page('home', 'Dashboard', OverviewComponent),
  ...trade('sales'),
  ...trade('purchase'),
  { path: 'invoice', pathMatch: 'full', redirectTo: 'invoice/sales' },
  page('inventory/check', 'Inventory check', CountsComponent),
  page('inventory/history', 'Inventory history', HistoryComponent),
  page('inventory/stock-in', 'Stock in', StockEntryComponent, { in: true }),
  page('inventory/stock-out', 'Stock out', StockEntryComponent, { in: false }),
  { path: 'inventory', pathMatch: 'full', redirectTo: 'inventory/check' },
  page('manufacturing/orders', 'Manufacturing orders', MfgOrdersComponent),
  page('manufacturing/results', 'Manufacturing results', MfgResultsComponent),
  { path: 'manufacturing', pathMatch: 'full', redirectTo: 'manufacturing/orders' },
  page('master/items', 'Items', MastersComponent, { master: 'items' }),
  page('master/locations', 'Locations', MastersComponent, { master: 'locations' }),
  page('master/customers', 'Customers', CustomersComponent),
  page('master/suppliers', 'Suppliers', MastersComponent, { master: 'suppliers' }),
  page('master/bom', 'Bill of materials', BomComponent),
  { path: 'master', pathMatch: 'full', redirectTo: 'master/items' },
  { path: '**', redirectTo: 'home' },
];
