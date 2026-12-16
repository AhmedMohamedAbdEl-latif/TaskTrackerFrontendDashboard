import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, forkJoin, of } from 'rxjs';

import { TaskService } from '../../../core/services/task.service';
import { ProjectService } from '../../../core/services/project.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Project, ProjectTask, TaskStatus, User } from '../../../core/models';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, PageHeaderComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss'
})
export class TaskFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private taskService = inject(TaskService);
  private projectService = inject(ProjectService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);

  readonly isAdmin = this.authService.isAdmin;

  projects = signal<Project[]>([]);
  users = signal<User[]>([]);
  projectPermissions = signal<Set<string>>(new Set());
  projectOwnerId = signal<number | null>(null);
  membersLoading = signal(false);
  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);

  private editingId = computed(() => {
    const idParam = this.route.snapshot.paramMap.get('id');
    return idParam ? Number(idParam) : null;
  });
  readonly isEditMode = computed(() => this.editingId() !== null);
  readonly canSaveTask = computed(() => this.isAdmin() || (this.projectOwnerId() === Number(this.authService.currentUser()?.userId) && this.projectPermissions().has(this.isEditMode() ? 'Tasks.Edit' : 'Tasks.Create')));
  readonly canAssignTask = computed(() => this.isAdmin() || (this.projectOwnerId() === Number(this.authService.currentUser()?.userId) && this.projectPermissions().has('Tasks.Assign')));

  form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    projectId: [null as number | null, Validators.required],
    assignedUserId: [null as number | null, Validators.required],
    status: [TaskStatus.ToDo, Validators.required],
    dueDate: ['', Validators.required]
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.error.set(null);

    const id = this.editingId();
    const task$: Observable<ProjectTask | null> = id ? this.taskService.getById(id) : of(null);

    // Load only projects the current user can access; project permissions are
    // checked before asking for members or allowing the save.
    forkJoin({
      projects: this.projectService.getAll(),
      task: task$
    }).subscribe({
      next: ({ projects, task }) => {
        this.projects.set(projects);
        const selectedProjectId = (task?.projectId ?? Number(this.route.snapshot.queryParamMap.get('projectId'))) || null;

        if (task) {
          this.form.patchValue({
            title: task.title,
            description: task.description ?? '',
            projectId: task.projectId,
            assignedUserId: task.assignedUserId ?? null,
            status: task.status,
            dueDate: task.dueDate ? task.dueDate.substring(0, 10) : ''
          });

        }
        if (selectedProjectId) {
          this.form.controls.projectId.setValue(selectedProjectId);
          this.loadProjectMembers(selectedProjectId, task?.assignedUserId);
        }
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }

  projectChanged(): void {
    const projectId = this.form.controls.projectId.value;
    this.error.set(null); this.users.set([]); this.projectPermissions.set(new Set()); this.projectOwnerId.set(null);
    if (projectId) this.loadProjectMembers(projectId, this.form.controls.assignedUserId.value ?? undefined);
  }

  private loadProjectMembers(projectId: number, currentAssigneeId?: number): void {
    this.membersLoading.set(true);
    this.projectService.getMyPermissions(projectId).subscribe({
      next: access => {
        this.projectOwnerId.set(access.ownerId); this.projectPermissions.set(new Set(access.permissionKeys));
        const allowed = this.isAdmin() || access.ownerId === Number(this.authService.currentUser()?.userId);
        const requiredPermission = this.isEditMode() ? 'Tasks.Edit' : 'Tasks.Create';
        if (!allowed || (!this.isAdmin() && !access.permissionKeys.includes(requiredPermission))) { this.error.set('You do not have permission to manage tasks in this project.'); this.membersLoading.set(false); return; }
        this.projectService.getMembers(projectId).subscribe({
          next: members => { this.users.set(members.map(member => ({ id: member.userId, name: member.name, email: member.email, isActive: true, isSuperAdmin: false }))); if (currentAssigneeId) this.form.controls.assignedUserId.setValue(currentAssigneeId); this.membersLoading.set(false); },
          error: err => { this.error.set(this.errorHandler.toFriendlyError(err).message); this.membersLoading.set(false); }
        });
      },
      error: err => { this.error.set(this.errorHandler.toFriendlyError(err).message); this.membersLoading.set(false); }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const id = this.editingId();
    if (!this.canSaveTask()) { this.error.set('You do not have permission to manage tasks in this project.'); return; }
    const dto = {
      title: raw.title,
      description: raw.description,
      projectId: raw.projectId!,
      assignedUserId: raw.assignedUserId!,
      status: id ? raw.status : TaskStatus.ToDo,
      dueDate: raw.dueDate
    };

    this.saving.set(true);
    if (id) {
      // Backend returns 204 No Content on update — there's no task in the
      // response body, so navigate using the id we already have.
      this.taskService.update(id, dto).subscribe({
        next: () => this.router.navigate(['/tasks', id]),
        error: (err: unknown) => {
          this.error.set(this.errorHandler.toFriendlyError(err).message);
          this.saving.set(false);
        }
      });
    } else {
      this.taskService.create(dto).subscribe({
        next: (task) => this.router.navigate(['/tasks', task.id]),
        error: (err: unknown) => {
          this.error.set(this.errorHandler.toFriendlyError(err).message);
          this.saving.set(false);
        }
      });
    }
  }
}
