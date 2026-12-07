import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { AuthService } from '../../../core/auth/auth.service';
import { UserService } from '../../../core/services/user.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';

/** Profile and 2FA settings backed by the authenticated account endpoints. */
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, RouterLink, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private errorHandler = inject(ApiErrorHandlerService);

  readonly currentUser = this.authService.currentUser;

  profileLoading = signal(false);
  profileSaving = signal(false);
  profileError = signal<string | null>(null);
  profileSaved = signal(false);
  twoFactorEnabled = signal(false);
  twoFactorSetup = signal<{ sharedKey: string; authenticatorUri: string } | null>(null);
  recoveryCodes = signal<string[]>([]);
  twoFactorError = signal<string | null>(null);
  twoFactorBusy = signal(false);
  setupPassword = signal('');
  verificationCode = signal('');

  profileForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]]
  });

  // UI-only — no preferences API exists yet (see class doc comment above).
  emailNotifications = signal(true);
  overdueReminders = signal(true);
  weeklyDigest = signal(false);

  private get userId(): number {
    return Number(this.currentUser()?.userId);
  }

  ngOnInit(): void {
    // Only Admins can call GET /api/Users/{id} — everyone else just sees
    // their JWT claims (already available via currentUser()) read-only.
    if (!this.userId) return;
    this.authService.getTwoFactorStatus().subscribe({ next: enabled => this.twoFactorEnabled.set(enabled) });

    this.profileLoading.set(true);
    this.userService.getById(this.userId).subscribe({
      next: (user) => {
        this.profileForm.patchValue({
          name: user.name,
          email: user.email
        });
        this.profileLoading.set(false);
      },
      error: (err: unknown) => {
        this.profileError.set(this.errorHandler.toFriendlyError(err).message);
        this.profileLoading.set(false);
      }
    });
  }

  beginTwoFactorSetup(): void {
    this.twoFactorBusy.set(true); this.twoFactorError.set(null);
    this.authService.setupTwoFactor(this.setupPassword()).subscribe({
      next: setup => { this.twoFactorSetup.set(setup); this.twoFactorBusy.set(false); this.setupPassword.set(''); },
      error: err => { this.twoFactorError.set(this.errorHandler.toFriendlyError(err).message); this.twoFactorBusy.set(false); }
    });
  }

  enableTwoFactor(): void {
    this.twoFactorBusy.set(true); this.twoFactorError.set(null);
    this.authService.enableTwoFactor(this.verificationCode().trim()).subscribe({
      next: codes => { this.twoFactorEnabled.set(true); this.recoveryCodes.set(codes); this.twoFactorSetup.set(null); this.verificationCode.set(''); this.twoFactorBusy.set(false); },
      error: err => { this.twoFactorError.set(this.errorHandler.toFriendlyError(err).message); this.twoFactorBusy.set(false); }
    });
  }

  disableTwoFactor(): void {
    this.twoFactorBusy.set(true); this.twoFactorError.set(null);
    this.authService.disableTwoFactor(this.verificationCode().trim()).subscribe({
      next: () => { this.twoFactorEnabled.set(false); this.verificationCode.set(''); this.recoveryCodes.set([]); this.twoFactorBusy.set(false); },
      error: err => { this.twoFactorError.set(this.errorHandler.toFriendlyError(err).message); this.twoFactorBusy.set(false); }
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.profileSaving.set(true);
    this.profileError.set(null);
    this.profileSaved.set(false);

    const raw = this.profileForm.getRawValue();

    // Backend returns 204 No Content on a successful update (same
    // convention as Tasks) — nothing to read back from the response, so the
    // values we just submitted are what's now saved.
    this.userService.update(this.userId, {
      name: raw.name,
      email: raw.email
    }).subscribe({
      next: () => {
        this.profileSaving.set(false);
        this.profileSaved.set(true);

        // Reflect the change immediately across Header/Sidebar/Settings.
        // Role is deliberately excluded — it's sourced only from the JWT,
        // never from this form (see AuthService.updateProfile).
        this.authService.updateProfile({ name: raw.name, email: raw.email });
      },
      error: (err: unknown) => {
        this.profileError.set(this.errorHandler.toFriendlyError(err).message);
        this.profileSaving.set(false);
      }
    });
  }

  initials(name: string): string {
    return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }
}
