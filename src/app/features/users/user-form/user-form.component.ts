import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { UserService } from '../../../core/services/user.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

/**
 * Edit-only. There is no POST /api/Users in the current backend contract —
 * new accounts are created via the public /Auth/register endpoint, not by an
 * Admin here. This form is only reachable via /users/:id/edit.
 */
@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, PageHeaderComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-form.component.html',
  styleUrl: './user-form.component.scss'
})
export class UserFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private errorHandler = inject(ApiErrorHandlerService);

  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);

  private get userId(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]]
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.error.set(null);

    this.userService.getById(this.userId).subscribe({
      next: (user) => {
        this.form.patchValue({
          name: user.name,
          email: user.email
        });
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const dto = {
      name: raw.name,
      email: raw.email
    };

    this.saving.set(true);
    this.userService.update(this.userId, dto).subscribe({
      next: () => this.router.navigateByUrl('/users'),
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.saving.set(false);
      }
    });
  }
}
