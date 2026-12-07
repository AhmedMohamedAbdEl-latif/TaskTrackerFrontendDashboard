import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { UserService } from '../../../core/services/user.service';
import { TaskService } from '../../../core/services/task.service';
import { ProjectService } from '../../../core/services/project.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ProjectTask, TaskStatus, User, enrichTasks } from '../../../core/models';

import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-detail.component.html',
  styleUrl: './user-detail.component.scss'
})
export class UserDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private userService = inject(UserService);
  private taskService = inject(TaskService);
  private projectService = inject(ProjectService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);

  loading = signal(true);
  error = signal<string | null>(null);
  deleting = signal(false);
  user = signal<User | null>(null);
  tasks = signal<ProjectTask[]>([]);

  readonly activeTasks = computed(() => this.tasks().filter(t => t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled));
  readonly completedCount = computed(() => this.tasks().filter(t => t.status === TaskStatus.Done).length);
  readonly overdueCount = computed(() => {
    const now = Date.now();
    return this.tasks().filter(t => t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled && t.dueDate && new Date(t.dueDate).getTime() < now).length;
  });

  private get userId(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  initials(name: string): string {
    return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const id = this.userId;
    if (!id) return;

    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      user: this.userService.getById(id),
      tasks: this.taskService.getByUser(id),
      projects: this.projectService.getAll()
    }).subscribe({
      next: ({ user, tasks, projects }) => {
        this.user.set(user);
        // The Tasks API returns only foreign keys — resolve the project name
        // (and this user's name as assignee) from what we already have.
        this.tasks.set(enrichTasks(tasks, projects, [user], this.authService.currentUser()));
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }

  toggleActive(): void {
    const message = this.user()?.isActive ? 'Deactivate this account?' : 'Reactivate this account?';
    if (!confirm(message)) return;

    this.deleting.set(true);
    const request = this.user()?.isActive ? this.userService.deactivate(this.userId) : this.userService.activate(this.userId);
    request.subscribe({
      next: () => { this.deleting.set(false); this.load(); },
      error: () => this.deleting.set(false)
    });
  }
}
