import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BeltsComponent } from './belts.component';
import { CrmService } from './crm.service';
import { LoginComponent } from './login.component';

@Component({
  selector: 'app-root',
  imports: [BeltsComponent, LoginComponent, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <main>
      @if (signedIn()) {
        <app-belts [speed]="0.6" />
        <header class="card">
          <h1>CRM Dashboard</h1>
          <span class="muted">{{ crm.session() ? crm.session()?.email + ' · ' + crm.session()?.role : 'Demo mode' }}</span>
          <button class="link" (click)="signOut()">{{ crm.session() ? 'Sign out' : 'Leave demo' }}</button>
        </header>
        <nav aria-label="Main">
          <a routerLink="/customers" routerLinkActive="active">Customers</a>
          <a routerLink="/warehouse" routerLinkActive="active">Warehouse</a>
          <a routerLink="/items" routerLinkActive="active">Items</a>
          <a routerLink="/receiving" routerLinkActive="active">Receiving</a>
          <a routerLink="/shipping" routerLinkActive="active">Shipping</a>
        </nav>
        <router-outlet />
      } @else {
        <app-login />
      }
    </main>
  `,
})
export class AppComponent {
  crm = inject(CrmService);
  signedIn = computed(() => this.crm.session() !== null || this.crm.demo());

  signOut() {
    this.crm.session.set(null);
    this.crm.demo.set(false);
  }
}
