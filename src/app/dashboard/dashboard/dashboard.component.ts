import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { forkJoin, of } from 'rxjs';

import { ProjectService } from '../../core/services/project.service';
import { TaskService } from '../../core/services/task.service';
import { UserService } from '../../core/services/user.service';
import { ApiErrorHandlerService } from '../../core/services/api-error-handler.service';
import { AuthService } from '../../core/auth/auth.service';
import { AuditReportService, AuditLogEntry } from '../../core/services/audit-report.service';

import {
  Project, ProjectProgress, ProjectTask, TaskStatsDto, TaskStatus, User,
  computeTaskStats, enrichTasks
} from '../../core/models';

import { DashboardStatsComponent } from '../dashboard-stats/dashboard-stats.component';
import { TaskStatusChartComponent } from '../task-status-chart/task-status-chart.component';
import { ProjectOverviewComponent } from '../project-overview/project-overview.component';
import { RecentTasksComponent } from '../recent-tasks/recent-tasks.component';
import { OverdueTasksComponent } from '../overdue-tasks/overdue-tasks.component';
import { UpcomingDeadlinesComponent } from '../upcoming-deadlines/upcoming-deadlines.component';

import { DashboardFiltersComponent, DashboardFilterState } from '../dashboard-filters/dashboard-filters.component';
import { ErrorStateComponent } from '../../shared/error-state/error-state.component';
import { RecentActivityComponent } from '../recent-activity/recent-activity.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DashboardStatsComponent, TaskStatusChartComponent, ProjectOverviewComponent,
    RecentTasksComponent, OverdueTasksComponent, UpcomingDeadlinesComponent,
    DashboardFiltersComponent, ErrorStateComponent, RecentActivityComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private userService = inject(UserService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);
  private auditReportService = inject(AuditReportService);

  readonly currentUser = this.authService.currentUser;
  readonly isAdmin = this.authService.isAdmin;

  loading = signal(true);
  error = signal<string | null>(null);

  private projects = signal<Project[]>([]);
  private users = signal<User[]>([]);
  /** Every task the viewer can read — used for project-wide aggregates. */
  private tasks = signal<ProjectTask[]>([]);
  /** The viewer's personal slice: their own tasks for a Member, all tasks
   *  for an Admin. Drives the task-centric widgets. */
  private scopedTasks = signal<ProjectTask[]>([]);
  /** System-wide totals from GET /api/Tasks/stats — Admin only. A Member's
   *  figures are derived from their own tasks instead (see `stats`). */
  private systemStats = signal<TaskStatsDto | null>(null);
  auditEntries = signal<AuditLogEntry[]>([]);

  filters = signal<DashboardFilterState>({ projectId: null, userId: null, status: null });

  /**
   * Admin sees the system-wide numbers straight from the stats endpoint.
   * A Member's cards and chart are computed from their own tasks, so the
   * dashboard never presents everyone's workload as the Member's own.
   */
  readonly stats = computed<TaskStatsDto | null>(() => {
    if (this.isAdmin()) return this.systemStats();
    if (this.loading()) return null;
    return computeTaskStats(this.scopedTasks());
  });

  /**
   * Admin: every project. Member: only the projects their assigned tasks
   * belong to — an unrelated project isn't meaningful on a personal
   * dashboard.
   */
  readonly projectsList = computed(() => {
    if (this.isAdmin()) return this.projects();

    const userId = Number(this.currentUser()?.userId);
    const myProjectIds = new Set([
      ...this.scopedTasks().map(t => t.projectId),
      ...this.projects().filter(project => project.ownerId === userId).map(project => project.id)
    ]);
    return this.projects().filter(p => myProjectIds.has(p.id));
  });

  readonly usersList = computed(() => this.users());

  /** Tasks after applying the (optional) dashboard filter bar */
  readonly filteredTasks = computed(() => {
    const f = this.filters();
    return this.scopedTasks().filter(t =>
      (!f.projectId || t.projectId === f.projectId) &&
      (!f.userId || t.assignedUserId === f.userId) &&
      (!f.status || t.status === f.status)
    );
  });

  readonly recentTasks = computed(() =>
    [...this.filteredTasks()]
      // TaskResponseDto has no CreatedAt field; identity IDs increase with creation order.
      .sort((a, b) => b.id - a.id)
      .slice(0, 6)
  );

  readonly overdueTasks = computed(() => {
    const now = Date.now();
    return this.filteredTasks().filter(t =>
      t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled && t.dueDate && new Date(t.dueDate).getTime() < now
    );
  });

  /** Open tasks with a future due date, soonest first — real data only. */
  readonly upcomingDeadlines = computed(() => {
    const now = Date.now();
    return this.filteredTasks()
      .filter(t => t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled && t.dueDate && new Date(t.dueDate).getTime() >= now)
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 6);
  });

  /**
   * Percentages are always whole-project figures: completed / ALL tasks in
   * that project, taken from `tasks()` (the full set), never from the
   * Member's personal slice. Only *which* projects are listed changes by
   * role — `projectsList()` narrows a Member to their own projects. This
   * keeps a Member from seeing a misleading 100% just because their own
   * tasks in a shared project are finished.
   */
  readonly projectProgress = computed<ProjectProgress[]>(() => {
    const now = Date.now();
    const allTasks = this.tasks();

    return this.projectsList().map(project => {
      const projectTasks = allTasks.filter(t => t.projectId === project.id);
      const total = projectTasks.length;
      const completed = projectTasks.filter(t => t.status === TaskStatus.Done).length;
      const inProgress = projectTasks.filter(t => t.status === TaskStatus.InProgress).length;
      const todo = projectTasks.filter(t => t.status === TaskStatus.ToDo).length;
      const overdue = projectTasks.filter(t =>
        t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled && t.dueDate && new Date(t.dueDate).getTime() < now
      ).length;

      return {
        project,
        totalTasks: total,
        completedTasks: completed,
        inProgressTasks: inProgress,
        todoTasks: todo,
        overdueTasks: overdue,
        progressPercent: total === 0 ? 0 : Math.round((completed / total) * 100)
      };
    }).sort((a, b) => b.totalTasks - a.totalTasks);
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.error.set(null);

    const user = this.currentUser();
    const userId = user?.userId ? Number(user.userId) : null;
    const isAdmin = this.authService.isAdmin();

    // Project Overview must stay accurate for everyone, so the full task set
    // is always loaded (GET /api/Tasks only requires authentication). A
    // Member additionally gets their own slice from the dedicated
    // GET /api/Tasks/user/{id} endpoint, which drives the task-centric
    // widgets — so "Recent Tasks" shows their work, not whatever happens to
    // be newest system-wide. The backend remains the security boundary;
    // this is purely about showing the right data.
    const myTasks$ = (!isAdmin && userId !== null)
      ? this.taskService.getByUser(userId)
      : of<ProjectTask[] | null>(null);

    forkJoin({
      projects: this.projectService.getAll(),
      tasks: this.taskService.getAll(),
      myTasks: myTasks$,
      // GET /api/Users is Admin-only. Members resolve their own name from
      // their JWT instead (see enrichTasks).
      users: isAdmin ? this.userService.getAll() : of<User[]>([]),
      // System-wide totals are only meaningful for an Admin; a Member's
      // figures are derived from their own tasks, so skip the request.
      stats: isAdmin ? this.taskService.getStats() : of<TaskStatsDto | null>(null),
      audit: isAdmin ? this.auditReportService.getAudit(undefined, undefined, undefined, 1, 6) : of(null)
    }).subscribe({
      next: ({ projects, tasks, myTasks, users, stats, audit }) => {
        this.projects.set(projects);
        this.users.set(users);

        // The Tasks API returns only foreign keys, so project/assignee names
        // are resolved here from the data we just loaded.
        const allEnriched = enrichTasks(tasks, projects, users, user);
        this.tasks.set(allEnriched);
        this.scopedTasks.set(
          myTasks ? enrichTasks(myTasks, projects, users, user) : allEnriched
        );

        this.systemStats.set(stats);
        this.auditEntries.set(audit?.items ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }
}
