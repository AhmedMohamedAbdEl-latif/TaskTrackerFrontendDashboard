import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TASK_STATUS_LABEL, TaskStatus } from '../../core/models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="'badge--' + status()">{{ label() }}</span>`,
  styleUrl: './status-badge.component.scss'
})
export class StatusBadgeComponent {
  status = input.required<TaskStatus>();
  label = computed(() => TASK_STATUS_LABEL[this.status()]);
}
