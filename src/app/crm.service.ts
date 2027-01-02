import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { tap } from 'rxjs';

export const API = 'http://localhost:5000/api';

export type Status = 'Lead' | 'Active' | 'Inactive';

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  status: Status;
}

export interface Session { token: string; email: string; role: 'Admin' | 'Sales'; }
export interface Page { items: Customer[]; total: number; page: number; pageSize: number; }
export interface Summary { total: number; leads: number; active: number; inactive: number; }

@Injectable({ providedIn: 'root' })
export class CrmService {
  private http = inject(HttpClient);
  // Kept in memory only: a refresh signs the user out.
  readonly session = signal<Session | null>(null);

  login(email: string, password: string) {
    return this.http.post<Session>(`${API}/auth/login`, { email, password })
      .pipe(tap(s => this.session.set(s)));
  }

  list(search: string, page: number) {
    return this.http.get<Page>(`${API}/customers`, { params: { search, page, pageSize: 10 } });
  }

  summary() {
    return this.http.get<Summary>(`${API}/customers/summary`);
  }

  save(customer: Omit<Customer, 'id'>, id?: number) {
    return id
      ? this.http.put<Customer>(`${API}/customers/${id}`, customer)
      : this.http.post<Customer>(`${API}/customers`, customer);
  }

  remove(id: number) {
    return this.http.delete<void>(`${API}/customers/${id}`);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const crm = inject(CrmService);
  const token = crm.session()?.token;
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req).pipe(
    // A rejected token means the sign-in has expired: go back to the login page.
    tap({ error: e => { if (token && e.status === 401) crm.session.set(null); } }),
  );
};
