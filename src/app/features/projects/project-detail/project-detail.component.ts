import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { catchError, forkJoin, of, switchMap } from 'rxjs';

import { ProjectService } from '../../../core/services/project.service';
import { TaskService } from '../../../core/services/task.service';
import { UserService } from '../../../core/services/user.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Project, ProjectTask, TaskStatus, User, enrichTasks } from '../../../core/models';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { ProgressBarComponent } from '../../../shared/progress-bar/progress-bar.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [
    RouterLink, DatePipe, PageHeaderComponent, ProgressBarComponent,
    StatusBadgeComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.scss'
})
export class ProjectDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private userService = inject(UserService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);

  readonly isAdmin = this.authService.isAdmin;
  readonly canManageProject = computed(() => this.isAdmin() || this.project()?.ownerId === Number(this.authService.currentUser()?.userId));

  loading = signal(true);
  error = signal<string | null>(null);
  project = signal<Project | null>(null);
  tasks = signal<ProjectTask[]>([]);
  permissions = signal<Set<string>>(new Set());

  readonly totalTasks = computed(() => this.tasks().length);
  readonly completedTasks = computed(() => this.tasks().filter(t => t.status === TaskStatus.Done).length);
  readonly overdueCount = computed(() => {
    const now = Date.now();
    return this.tasks().filter(t => t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled && t.dueDate && new Date(t.dueDate).getTime() < now).length;
  });
  readonly progressPercent = computed(() =>
    this.totalTasks() === 0 ? 0 : Math.round((this.completedTasks() / this.totalTasks()) * 100)
  );

  createTask(projectId: number): void {
    void this.router.navigate(['/tasks/create'], { queryParams: { projectId } });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) return;

    this.loading.set(true);
    this.error.set(null);

    forkJoin({ project: this.projectService.getById(id), tasks: this.taskService.getByProject(id) }).pipe(
      switchMap(({ project, tasks }) => forkJoin({
        project: of(project), tasks: of(tasks),
        users: this.authService.isAdmin() ? this.userService.getAll() : of<User[]>([]),
        members: this.projectService.getMembers(id).pipe(catchError(() => of([]))),
        permissions: this.projectService.getMyPermissions(id)
      }))
    ).subscribe({
      next: ({ project, tasks, users, members, permissions }) => {
        this.permissions.set(new Set(permissions.permissionKeys));
        this.project.set(project);
        const participants: User[] = members.map(m => ({ id: m.userId, name: m.name, email: m.email, isActive: true, isSuperAdmin: false }));
        this.tasks.set(enrichTasks(tasks, [project], [...users, ...participants], this.authService.currentUser()));
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }
}
