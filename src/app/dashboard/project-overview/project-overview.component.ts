import { ChangeDetectionStrategy, Component, input, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ProgressBarComponent } from '../../shared/progress-bar/progress-bar.component';
import { SkeletonComponent } from '../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { ProjectProgress } from '../../core/models';

@Component({
  selector: 'app-project-overview',
  standalone: true,
  imports: [RouterLink, ProgressBarComponent, SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-overview.component.html',
  styleUrl: './project-overview.component.scss'
})
export class ProjectOverviewComponent {
  private router = inject(Router);
  projects = input<ProjectProgress[]>([]);
  loading = input(false);
  heading = input('Project Overview');
  /** Optional clarifier. The percentages are always whole-project figures
   *  (completed / all tasks in the project), so when the list is narrowed to
   *  a Member's projects this states that explicitly — otherwise a Member
   *  could read the bar as their own personal progress. */
  caption = input('');
  emptyTitle = input('No projects yet');
  emptySubtitle = input('Create your first project to get started.');
  emptyActionLabel = input('Create Project');

  createProject(): void {
    void this.router.navigate(['/projects/create']);
  }
}
