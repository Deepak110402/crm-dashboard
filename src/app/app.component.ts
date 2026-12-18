import { Component, inject } from '@angular/core';
import { CrmService } from './crm.service';
import { CustomersComponent } from './customers.component';
import { LoginComponent } from './login.component';

@Component({
  selector: 'app-root',
  imports: [LoginComponent, CustomersComponent],
  template: `<main>@if (crm.session()) { <app-customers /> } @else { <app-login /> }</main>`,
})
export class AppComponent {
  crm = inject(CrmService);
}
