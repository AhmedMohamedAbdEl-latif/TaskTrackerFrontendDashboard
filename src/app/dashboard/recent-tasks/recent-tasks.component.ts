import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { SkeletonComponent } from '../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { ProjectTask } from '../../core/models';

@Component({
  selector: 'app-recent-tasks',
  standalone: true,
  imports: [DatePipe, RouterLink, StatusBadgeComponent, SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recent-tasks.component.html',
  styleUrl: './recent-tasks.component.scss'
})
export class RecentTasksComponent {
  tasks = input<ProjectTask[]>([]);
  loading = input(false);
  heading = input('Recent Tasks');
}
