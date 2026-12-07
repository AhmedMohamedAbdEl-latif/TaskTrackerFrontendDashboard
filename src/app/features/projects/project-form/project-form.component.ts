import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';

import { ProjectService } from '../../../core/services/project.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { User } from '../../../core/models';
import { AuthService } from '../../../core/auth/auth.service';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, PageHeaderComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-form.component.html',
  styleUrl: './project-form.component.scss'
})
export class ProjectFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private projectService = inject(ProjectService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);
  readonly isSuperAdmin = this.authService.isAdmin;

  users = signal<User[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);

  private editingId = computed(() => {
    const idParam = this.route.snapshot.paramMap.get('id');
    return idParam ? Number(idParam) : null;
  });
  readonly projectId = this.editingId;
  readonly isEditMode = computed(() => this.editingId() !== null);

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    ownerId: [null as number | null, Validators.required]
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.error.set(null);

    const id = this.editingId();

    forkJoin({
      users: this.isSuperAdmin() ? this.projectService.getAvailableOwners() : of<User[]>([]),
      project: id ? this.projectService.getById(id) : of(null)
    }).subscribe({
      next: ({ users, project }) => {
        this.users.set(users);
        if (!this.isSuperAdmin()) this.form.controls.ownerId.setValue(Number(this.authService.currentUser()?.userId) || null);

        if (project) {
          this.form.patchValue({
            name: project.name,
            description: project.description ?? '',
            ownerId: project.ownerId
          });
        }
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
      ownerId: raw.ownerId!
    };

    this.saving.set(true);
    const id = this.editingId();
    const request$ = id ? this.projectService.update(id, dto) : this.projectService.create(dto);

    request$.subscribe({
      next: (project) => this.router.navigate(['/projects', project.id]),
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.saving.set(false);
      }
    });
  }
}
