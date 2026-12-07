import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { SkeletonComponent } from '../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { ProjectTask } from '../../core/models';

@Component({
  selector: 'app-overdue-tasks',
  standalone: true,
  imports: [DatePipe, RouterLink, StatusBadgeComponent, SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './overdue-tasks.component.html',
  styleUrl: './overdue-tasks.component.scss'
})
export class OverdueTasksComponent {
  tasks = input<ProjectTask[]>([]);
  loading = input(false);
  heading = input('Overdue Tasks');

  daysOverdue(dueDate?: string): number {
    if (!dueDate) return 0;
    const diff = Date.now() - new Date(dueDate).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  }
}
