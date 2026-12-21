import { Routes } from '@angular/router';
import { CustomersComponent } from './customers.component';
import { ItemsComponent } from './warehouse/items.component';
import { OverviewComponent } from './warehouse/overview.component';
import { ReceivingComponent } from './warehouse/receiving.component';
import { ShippingComponent } from './warehouse/shipping.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'customers' },
  { path: 'customers', component: CustomersComponent, title: 'Customers · CRM Dashboard' },
  { path: 'warehouse', component: OverviewComponent, title: 'Warehouse · CRM Dashboard' },
  { path: 'items', component: ItemsComponent, title: 'Items · CRM Dashboard' },
  { path: 'receiving', component: ReceivingComponent, title: 'Receiving · CRM Dashboard' },
  { path: 'shipping', component: ShippingComponent, title: 'Shipping · CRM Dashboard' },
  { path: '**', redirectTo: 'customers' },
];
