import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { ProjectTask } from '../../core/models';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { SkeletonComponent } from '../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';

/**
 * Replaces the previous "Recent Activity" widget.
 *
 * That widget claimed to show an activity feed, but the backend exposes no
 * activity/audit endpoint — and the Comments API returns only `userId` /
 * `taskId`, with no author name or task title. The feed therefore rendered
 * lines like `Someone commented on "a task"`, which was fabricated text
 * standing in for data we never had.
 *
 * This widget shows the same slot's worth of information using data that
 * genuinely exists: not-yet-done tasks with a future due date, soonest
 * first. It complements the Overdue widget (which covers past-due work)
 * rather than duplicating it, and it is scoped by the caller — Members are
 * passed only their own tasks, Admins the whole system's.
 */
@Component({
  selector: 'app-upcoming-deadlines',
  standalone: true,
  imports: [DatePipe, RouterLink, StatusBadgeComponent, SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './upcoming-deadlines.component.html',
  styleUrl: './upcoming-deadlines.component.scss'
})
export class UpcomingDeadlinesComponent {
  tasks = input<ProjectTask[]>([]);
  loading = input(false);
  heading = input('Upcoming Deadlines');

  daysUntil(dueDate?: string): number {
    if (!dueDate) return 0;
    const diff = new Date(dueDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  dueLabel(dueDate?: string): string {
    const days = this.daysUntil(dueDate);
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `in ${days} days`;
  }
}
