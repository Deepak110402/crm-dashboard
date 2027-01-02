import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API } from './crm.service';

export type Side = 'sales' | 'purchase';
export type DocStatus = 'Open' | 'Partial' | 'Completed' | 'Cancelled';
export type ItemType = 'RawMaterial' | 'FinishedGood' | 'Trading';

export interface Item { id: number; sku: string; name: string; type: ItemType; unit: string; salePrice: number; purchasePrice: number; reorderLevel: number; active: boolean; }
export interface Location { id: number; code: string; name: string; active: boolean; }
export interface Partner { id: number; name: string; active?: boolean; }
export interface Stock { itemId: number; item: Item; locationId: number; location: Location; quantity: number; }
export interface OrderLine { id: number; itemId: number; item: Item; quantity: number; unitPrice: number; plannedQuantity: number; doneQuantity: number; }
export interface Order { id: number; number: string; customerId?: number; supplierId?: number; customer?: Partner; supplier?: Partner; date: string; dueDate: string; status: DocStatus; notes?: string; lines: OrderLine[]; }
export interface MovementLine { id: number; orderLine: OrderLine; locationId: number; location: Location; quantity: number; doneQuantity: number; }
export interface Movement { id: number; number: string; order: Order; date: string; status: DocStatus; notes?: string; lines: MovementLine[]; }
export interface Result { id: number; number: string; movement: Movement; date: string; carrier?: string; reference?: string; invoiceId?: number; lines: { movementLine: MovementLine; quantity: number }[]; }
export interface Invoice { id: number; number: string; order: Order; date: string; dueDate: string; taxPercent: number; subtotal: number; tax: number; total: number; status: 'Unpaid' | 'Paid' | 'Cancelled'; lines: { item: Item; quantity: number; unitPrice: number; amount: number }[]; }
export interface Count { id: number; number: string; date: string; location: Location; status: 'Open' | 'Posted' | 'Cancelled'; notes?: string; lines: { itemId: number; item: Item; systemQuantity: number; countedQuantity: number | null }[]; }
export interface History { id: number; at: string; type: string; item: Item; location: Location; quantity: number; balanceAfter: number; reference?: string; note?: string; userEmail: string; }
export interface BomLine { itemId: number; item: Item; componentId: number; component: Item; quantity: number; }
export interface MfgOrder { id: number; number: string; itemId: number; item: Item; quantity: number; producedQuantity: number; scrapQuantity: number; date: string; dueDate: string; sourceLocationId: number; sourceLocation: Location; outputLocationId: number; outputLocation: Location; status: DocStatus; notes?: string; components: { itemId: number; item: Item; quantityPer: number }[]; }
export interface MfgResult { id: number; number: string; mfgOrder: MfgOrder; date: string; goodQuantity: number; scrapQuantity: number; notes?: string; }

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);
  get<T>(path: string) { return this.http.get<T>(`${API}/${path}`); }
  post<T>(path: string, body: unknown = {}) { return this.http.post<T>(`${API}/${path}`, body); }
  put<T>(path: string, body: unknown) { return this.http.put<T>(`${API}/${path}`, body); }
}

/** The API explains a refused change in `detail`; anything else means it could not be reached or understood. */
export function errorText(e: HttpErrorResponse): string {
  if (e.status === 0) return 'Cannot reach the API. Is it running on http://localhost:5000?';
  return e.error?.detail ?? 'The request failed. Check the values and try again.';
}
