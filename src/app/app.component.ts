import { ChangeDetectorRef, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { BeltsComponent } from './belts.component';
import { CrmService } from './crm.service';
import { LoginComponent } from './login.component';
import { MODULES } from './modules';

@Component({
  selector: 'app-root',
  imports: [BeltsComponent, LoginComponent, RouterOutlet, RouterLink, RouterLinkActive],
  host: { '[attr.data-module]': 'current()?.path' },
  template: `
    <main>
      @if (crm.session(); as session) {
        <app-belts [speed]="0.6" />
        <header class="card">
          <h1>CRM Dashboard</h1>
          <span class="muted">{{ session.email }} · {{ session.role }}</span>
          <button class="link" (click)="refresh()" title="Load the latest records, including ones saved from the scanner app">Refresh</button>
          <button class="link" (click)="signOut()">Sign out</button>
        </header>
        <nav aria-label="Main">
          @for (m of modules; track m.path) { <a [routerLink]="['/', m.path]" routerLinkActive="active">{{ m.name }}</a> }
        </nav>
        @if (current()?.screens?.length) {
          <nav class="sub" aria-label="Screens">
            @for (s of current()!.screens; track s[0]) { <a [routerLink]="['/', current()!.path, s[0]]" routerLinkActive="active">{{ s[1] }}</a> }
          </nav>
        }
        @if (showing) { <router-outlet /> }
      } @else {
        <app-login />
      }
    </main>
  `,
})
export class AppComponent {
  crm = inject(CrmService);
  private router = inject(Router);
  readonly modules = MODULES;
  private url = toSignal(this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  current = computed(() => this.modules.find(m => m.path === this.url().split('/')[1]?.split('?')[0]));

  showing = true;
  private changes = inject(ChangeDetectorRef);

  /** Builds the open screen again, so it loads its records afresh. */
  refresh() {
    this.showing = false;
    this.changes.detectChanges();
    this.showing = true;
  }

  signOut() { this.crm.session.set(null); }
}
