import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Project, TaskStatus, User } from '../../core/models';

export interface DashboardFilterState {
  projectId: number | null;
  userId: number | null;
  status: TaskStatus | null;
}

@Component({
  selector: 'app-dashboard-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-filters.component.html',
  styleUrl: './dashboard-filters.component.scss'
})
export class DashboardFiltersComponent {
  projects = input<Project[]>([]);
  users = input<User[]>([]);
  filters = input.required<DashboardFilterState>();
  /** The "All Users" filter is only meaningful when the viewer can see more
   *  than one user's tasks, i.e. an Admin. A Member's dashboard is already
   *  scoped to themselves, so the control would be a no-op. */
  showUserFilter = input(true);
  filtersChange = output<DashboardFilterState>();

  readonly statuses = Object.values(TaskStatus);

  onProjectChange(value: string): void {
    this.filtersChange.emit({ ...this.filters(), projectId: value ? Number(value) : null });
  }

  onUserChange(value: string): void {
    this.filtersChange.emit({ ...this.filters(), userId: value ? Number(value) : null });
  }

  onStatusChange(value: string): void {
    this.filtersChange.emit({ ...this.filters(), status: (value as TaskStatus) || null });
  }

  clear(): void {
    this.filtersChange.emit({ projectId: null, userId: null, status: null });
  }
}
