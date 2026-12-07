import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthUser, LoginDto, RegisterDto } from '../models';
import { decodeJwtPayload, isJwtExpired, mapClaimsToAuthUser } from './jwt.util';
import { UserService } from '../services/user.service';

const STORAGE_KEY = 'tasktracker_token';

interface ProfileOverride {
  name: string;
  email: string;
}

/**
 * Central authentication state for the app — the ONE source of truth for
 * the current user's profile, consumed as-is by the Header, Sidebar and
 * Settings (none of them call UserService directly for this).
 *
 * Identity and role come from the JWT (`tokenUser`). Name/email are enriched
 * from GET /api/Users/{id}; the backend permits users to read their own profile.
 *
 * After a profile save, `updateProfile()` reflects the change immediately
 * without waiting for the next login — the JWT itself doesn't change until
 * then, so re-decoding it would still show the old name.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private userService = inject(UserService);
  private baseUrl = `${environment.apiUrl}/Auth`;

  private tokenSignal = signal<string | null>(null);
  private profileOverride = signal<ProfileOverride | null>(null);

  /** Identity/role as declared by the JWT — never touched by profile edits. */
  private readonly tokenUser = computed<AuthUser | null>(() => {
    const token = this.tokenSignal();
    if (!token) return null;

    const payload = decodeJwtPayload(token);
    return payload ? mapClaimsToAuthUser(payload) : null;
  });

  /** The single source of truth consumed by every component. */
  readonly currentUser = computed<AuthUser | null>(() => {
    const base = this.tokenUser();
    if (!base) return null;

    const override = this.profileOverride();
    return override ? { ...base, name: override.name, email: override.email } : base;
  });

  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  // Role always comes from the JWT — a Settings form value can never change it.
  readonly isAdmin = computed(() => this.tokenUser()?.role === 'SuperAdmin');

  constructor() {
    this.restoreSession();
  }

  /** Reads the stored JWT (if any) and validates it locally — no network call
   *  for the token itself. */
  private restoreSession(): void {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;

    const payload = decodeJwtPayload(stored);
    if (!payload || isJwtExpired(payload)) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }

    this.tokenSignal.set(stored);

    // Escape the constructor's call stack before making an HTTP request.
    // The auth interceptor injects AuthService for every outgoing request;
    // doing that synchronously while THIS AuthService instance is still
    // being constructed would trip Angular's circular-DI guard (NG0200).
    queueMicrotask(() => this.refreshProfile());
  }

  /**
   * GET /api/Users/{id} allows the signed-in user to read their own profile.
   */
  private refreshProfile(): void {
    const id = Number(this.tokenUser()?.userId);
    if (!id) return;

    this.userService.getById(id).subscribe({
      next: (user) => this.profileOverride.set({ name: user.name, email: user.email }),
      error: () => undefined
    });
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  login(dto: LoginDto): Observable<AuthUser> {
    return this.http.post<string>(`${this.baseUrl}/login`, dto).pipe(
      map(result => {
        // The API response interceptor has unwrapped ServiceResult.data.
        const token = result;

        if (!token) {
          throw new Error('Login response did not contain a token.');
        }
        const payload = decodeJwtPayload(token);
        if (!payload) {
          throw new Error('Login response contained an unreadable token.');
        }
        this.setSession(token);

        const user = this.currentUser();
        if (!user) {
          // Guards read isAuthenticated(), so a null user here would send the
          // app straight back to /login. Fail loudly instead of silently.
          this.logout(false);
          throw new Error('Could not establish a session from the token.');
        }

        // Called here (not from the constructor), so there's no circular-DI
        // risk — AuthService is already fully constructed by the time a user
        // logs in.
        this.refreshProfile();

        return user;
      })
    );
  }

  register(dto: RegisterDto): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/register`, dto);
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/reset-password`, { token, newPassword });
  }

  setupTwoFactor(password: string): Observable<{ sharedKey: string; authenticatorUri: string }> {
    return this.http.post<{ sharedKey: string; authenticatorUri: string }>(`${this.baseUrl}/two-factor/setup`, { password });
  }

  enableTwoFactor(code: string): Observable<string[]> {
    return this.http.post<string[]>(`${this.baseUrl}/two-factor/enable`, { code });
  }

  disableTwoFactor(code: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/two-factor/disable`, { code });
  }

  getTwoFactorStatus(): Observable<boolean> {
    return this.http.get<boolean>(`${this.baseUrl}/two-factor/status`);
  }

  /**
   * Reflects a successful profile save immediately, without waiting for the
   * next login. The JWT itself is unchanged by a PUT /api/Users/{id} — only
   * name/email are updated here; role always stays sourced from the JWT.
   */
  updateProfile(profile: ProfileOverride): void {
    this.profileOverride.set(profile);
  }

  /** Clears local auth state. Safe to call even if already logged out. */
  logout(navigateToLogin = true): void {
    localStorage.removeItem(STORAGE_KEY);
    this.tokenSignal.set(null);
    this.profileOverride.set(null);

    if (navigateToLogin) {
      this.router.navigateByUrl('/login');
    }
  }

  private setSession(token: string): void {
    // Clear any previous session's enriched profile before applying the new
    // token, so there's no flash of the last user's name.
    this.profileOverride.set(null);
    localStorage.setItem(STORAGE_KEY, token);
    this.tokenSignal.set(token);
  }
}
