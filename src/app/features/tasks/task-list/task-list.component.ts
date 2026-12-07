import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';

import { TaskService } from '../../../core/services/task.service';
import { ProjectService } from '../../../core/services/project.service';
import { UserService } from '../../../core/services/user.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Project, ProjectTask, TaskStatus, User, enrichTasks } from '../../../core/models';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';
import { DashboardFiltersComponent, DashboardFilterState } from '../../../dashboard/dashboard-filters/dashboard-filters.component';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [
    RouterLink, DatePipe, PageHeaderComponent, StatusBadgeComponent,
    SkeletonComponent, EmptyStateComponent, ErrorStateComponent, DashboardFiltersComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss'
})
export class TaskListComponent implements OnInit {
  private taskService = inject(TaskService);
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);

  readonly isAdmin = this.authService.isAdmin;

  loading = signal(true);
  error = signal<string | null>(null);
  private tasks = signal<ProjectTask[]>([]);
  projects = signal<Project[]>([]);
  users = signal<User[]>([]);
  searchTerm = signal('');
  filters = signal<DashboardFilterState>({ projectId: null, userId: null, status: null });

  readonly filteredTasks = computed(() => {
    const f = this.filters();
    const term = this.searchTerm().trim().toLowerCase();
    return this.tasks().filter(t =>
      (!f.projectId || t.projectId === f.projectId) &&
      (!f.userId || t.assignedUserId === f.userId) &&
      (!f.status || t.status === f.status) &&
      (!term || t.title.toLowerCase().includes(term))
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      tasks: this.taskService.getAll(),
      projects: this.projectService.getAll(),
      // Backend: GET /api/Users requires Admin — non-admins just don't get
      // the "filter by user" list populated (UX-only degradation).
      users: this.authService.isAdmin() ? this.userService.getAll() : of([])
    }).subscribe({
      next: ({ tasks, projects, users }) => {
        // The Tasks API returns only foreign keys — resolve project/assignee
        // names from the data just loaded (see enrichTasks).
        this.tasks.set(enrichTasks(tasks, projects, users, this.authService.currentUser()));
        this.projects.set(projects);
        this.users.set(users);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }
}
