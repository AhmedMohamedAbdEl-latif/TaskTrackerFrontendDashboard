import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Eye, EyeOff, LucideAngularModule } from 'lucide-angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AuthService } from '../../../core/auth/auth.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private errorHandler = inject(ApiErrorHandlerService);

  readonly eyeIcon = Eye;
  readonly eyeOffIcon = EyeOff;
  showPassword = signal(false);

  togglePasswordVisibility(): void {
    this.showPassword.update(visible => !visible);
  }

  submitting = signal(false);
  error = signal<string | null>(null);
  requiresTwoFactor = signal(false);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    twoFactorCode: ['']
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    const form = this.form.getRawValue();
    this.authService.login({
      email: form.email,
      password: form.password,
      twoFactorCode: this.requiresTwoFactor() ? form.twoFactorCode : undefined
    }).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/dashboard';
        console.log('[AUTH DEBUG] Navigating to', returnUrl);

        // navigateByUrl resolves false when a guard blocks the route. Without
        // resetting here, a blocked navigation would leave the button stuck
        // on "Signing in..." forever with no error shown.
        this.router.navigateByUrl(returnUrl).then(navigated => {
          console.log('[AUTH DEBUG] Navigation completed:', navigated);
          if (!navigated) {
            this.error.set('Signed in, but could not open the dashboard. Please try again.');
            this.submitting.set(false);
          }
        }).catch((navError: unknown) => {
          console.log('[AUTH DEBUG] ERROR during navigation', navError);
          this.error.set('Signed in, but could not open the dashboard. Please try again.');
          this.submitting.set(false);
        });
      },
      error: (err: unknown) => {
        const requiresCode = !!(err as { error?: { requiresTwoFactor?: boolean } })?.error?.requiresTwoFactor;
        if (requiresCode) this.requiresTwoFactor.set(true);
        this.error.set(requiresCode
          ? 'Enter the current authenticator code or an unused recovery code to continue.'
          : this.errorHandler.toFriendlyError(err).message);
        this.submitting.set(false);
      }
    });
  }
}
