import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { getAllPaged } from './paged-api';
import { UpdateUserDto, User } from '../models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/Users`;

  private usersCache$?: Observable<User[]>;
  readonly users = signal<User[]>([]);

  getAll(forceRefresh = false): Observable<User[]> {
    if (!this.usersCache$ || forceRefresh) {
      this.usersCache$ = getAllPaged<User>(this.http, this.baseUrl).pipe(
        tap(users => this.users.set(users)),
        shareReplay(1)
      );
    }
    return this.usersCache$;
  }

  getById(id: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${id}`);
  }

  /**
   * NOTE (API contract): the updated backend contract has no POST /api/Users —
   * accounts are provisioned via the public /Auth/register endpoint instead.
   * This method is kept for forward compatibility only and is not called
   * anywhere in the app; there is no "Create User" UI.
   */
  /**
   * Backend PUT endpoints in this project return 204 No Content on success
   * (confirmed for Tasks; treated the same way here defensively) — no body
   * to parse, so this resolves to void rather than the updated User.
   */
  update(id: number, dto: UpdateUserDto): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}`, dto).pipe(tap(() => this.invalidateCache()));
  }

  delete(id: number): Observable<void> {
    return this.deactivate(id);
  }

  deactivate(id: number): Observable<void> { return this.http.patch<void>(`${this.baseUrl}/${id}/deactivate`, {}).pipe(tap(() => this.invalidateCache())); }
  activate(id: number): Observable<void> { return this.http.patch<void>(`${this.baseUrl}/${id}/activate`, {}).pipe(tap(() => this.invalidateCache())); }

  private invalidateCache(): void {
    this.usersCache$ = undefined;
  }
}
