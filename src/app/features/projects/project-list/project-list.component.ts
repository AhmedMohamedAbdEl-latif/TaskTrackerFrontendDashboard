import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ProjectService } from '../../../core/services/project.service';
import { TaskService } from '../../../core/services/task.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Project, ProjectProgress, ProjectTask, TaskStatus } from '../../../core/models';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { ProgressBarComponent } from '../../../shared/progress-bar/progress-bar.component';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, ProgressBarComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-list.component.html',
  styleUrl: './project-list.component.scss'
})
export class ProjectListComponent implements OnInit {
  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly isAdmin = this.authService.isAdmin;
  readonly currentUserId = () => Number(this.authService.currentUser()?.userId);
  archiving = signal<number | null>(null);

  loading = signal(true);
  error = signal<string | null>(null);
  private projects = signal<Project[]>([]);
  private tasks = signal<ProjectTask[]>([]);
  searchTerm = signal('');

  readonly projectCards = computed<ProjectProgress[]>(() => {
    const now = Date.now();
    const term = this.searchTerm().trim().toLowerCase();

    return this.projects()
      .filter(p => !term || p.name.toLowerCase().includes(term))
      .map(project => {
        const projectTasks = this.tasks().filter(t => t.projectId === project.id);
        const total = projectTasks.length;
        const completed = projectTasks.filter(t => t.status === TaskStatus.Done).length;
        const inProgress = projectTasks.filter(t => t.status === TaskStatus.InProgress).length;
        const todo = projectTasks.filter(t => t.status === TaskStatus.ToDo).length;
        const overdue = projectTasks.filter(t =>
          t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled && t.dueDate && new Date(t.dueDate).getTime() < now
        ).length;

        return {
          project, totalTasks: total, completedTasks: completed, inProgressTasks: inProgress,
          todoTasks: todo, overdueTasks: overdue,
          progressPercent: total === 0 ? 0 : Math.round((completed / total) * 100)
        };
      });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      projects: this.projectService.getAll(),
      tasks: this.taskService.getAll()
    }).subscribe({
      next: ({ projects, tasks }) => {
        this.projects.set(projects);
        this.tasks.set(tasks);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }

  canArchive(project: Project): boolean { return this.isAdmin() || project.ownerId === this.currentUserId(); }
  createProject(): void { void this.router.navigate(['/projects/create']); }
  archive(project: Project): void {
    if (!confirm(`Archive “${project.name}”? Members will be detached and can join another project.`)) return;
    this.archiving.set(project.id);
    this.projectService.delete(project.id).subscribe({ next: () => { this.archiving.set(null); this.load(); }, error: e => { this.error.set(this.errorHandler.toFriendlyError(e).message); this.archiving.set(null); } });
  }
}
