import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { SkeletonComponent } from '../../shared/skeleton/skeleton.component';
import { TaskStatsDto } from '../../core/models';

@Component({
  selector: 'app-task-status-chart',
  standalone: true,
  imports: [SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './task-status-chart.component.html',
  styleUrl: './task-status-chart.component.scss'
})
export class TaskStatusChartComponent {
  stats = input<TaskStatsDto | null>(null);
  loading = input(false);
  heading = input('Task Status');
  emptyTitle = input('No tasks yet');
  emptySubtitle = input('Create a task to see the status breakdown.');

  get totalTasks(): number {
    const stats = this.stats();
    return stats ? stats.toDo + stats.inProgress + stats.done + stats.cancelled : 0;
  }

  get hasData(): boolean { return this.totalTasks > 0; }

  percentage(value: number): number {
    return this.totalTasks ? Math.round((value / this.totalTasks) * 100) : 0;
  }
}
