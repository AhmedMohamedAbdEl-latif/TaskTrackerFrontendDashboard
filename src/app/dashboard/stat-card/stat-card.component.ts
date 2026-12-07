import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import { SkeletonComponent } from '../../shared/skeleton/skeleton.component';

export type StatTone = 'neutral' | 'info' | 'todo' | 'warning' | 'success' | 'danger';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [LucideAngularModule, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.scss'
})
export class StatCardComponent {
  private router = inject(Router);

  title = input.required<string>();
  value = input<number | null>(null);
  icon = input<LucideIconData>();
  subtitle = input<string>('');
  trend = input<string>('');
  tone = input<StatTone>('neutral');
  loading = input(false);
  route = input<string>('');

  onClick(): void {
    if (this.route()) this.router.navigateByUrl(this.route());
  }
}
