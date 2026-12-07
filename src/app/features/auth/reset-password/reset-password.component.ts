import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reset-password.component.html',
  styleUrl: '../auth-page.scss'
})
export class ResetPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private errors = inject(ApiErrorHandlerService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  tokenValue = signal(this.route.snapshot.queryParamMap.get('token') ?? '');
  busy = signal(false);
  done = signal(false);
  error = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]]
  });

  submit(): void {
    if (this.form.invalid || !this.tokenValue().trim()) {
      this.form.markAllAsTouched();
      if (!this.tokenValue().trim()) this.error.set('Paste the token from the password reset email.');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.auth.resetPassword(this.tokenValue().trim(), this.form.controls.password.value).subscribe({
      next: () => {
        this.done.set(true);
        this.busy.set(false);
      },
      error: error => {
        this.error.set(this.errors.toFriendlyError(error).message);
        this.busy.set(false);
      }
    });
  }
}

