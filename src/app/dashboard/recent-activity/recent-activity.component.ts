import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { LucideAngularModule, PlusCircle, CheckCircle2, Pencil, MessageSquare } from 'lucide-angular';
import { SkeletonComponent } from '../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { AuditLogEntry } from '../../core/services/audit-report.service';
@Component({
  selector: 'app-recent-activity',
  standalone: true,
  imports: [DatePipe, LucideAngularModule, SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recent-activity.component.html',
  styleUrl: './recent-activity.component.scss'
})
export class RecentActivityComponent {
  activities = input<AuditLogEntry[]>([]);
  loading = input(false);

  readonly icons = { PlusCircle, CheckCircle2, Pencil, MessageSquare };

  iconFor(action: string) {
    if (action.includes('Created')) return this.icons.PlusCircle;
    if (action.includes('Completed') || action.includes('StatusChanged')) return this.icons.CheckCircle2;
    if (action.includes('Comment')) return this.icons.MessageSquare;
    return this.icons.Pencil;
  }
}
