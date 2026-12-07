import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FolderKanban, ListChecks, ListTodo, Clock, CheckCircle2, AlertTriangle } from 'lucide-angular';
import { StatCardComponent } from '../stat-card/stat-card.component';
import { TaskStatsDto } from '../../core/models';

@Component({
  selector: 'app-dashboard-stats',
  standalone: true,
  imports: [StatCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-stats.component.html',
  styleUrl: './dashboard-stats.component.scss'
})
export class DashboardStatsComponent {
  stats = input<TaskStatsDto | null>(null);
  projectCount = input<number | null>(null);
  loading = input(false);
  /** When true the figures cover only the signed-in user's own tasks, so the
   *  card labels say so rather than implying system-wide totals. */
  personalScope = input(false);

  readonly icons = { FolderKanban, ListChecks, ListTodo, Clock, CheckCircle2, AlertTriangle };

  readonly projectsLabel = computed(() => this.personalScope() ? 'My Projects' : 'Projects');
  readonly totalTasksLabel = computed(() => this.personalScope() ? 'My Tasks' : 'Total Tasks');

  totalTasks = computed(() => {
    const s = this.stats();
    return s ? s.toDo + s.inProgress + s.done : null;
  });
}
