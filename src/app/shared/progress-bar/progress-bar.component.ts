import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="progress" role="progressbar" [attr.aria-valuenow]="clamped()" aria-valuemin="0" aria-valuemax="100">
      <div class="progress__fill" [class.progress__fill--danger]="danger()" [style.width.%]="clamped()"></div>
    </div>
  `,
  styleUrl: './progress-bar.component.scss'
})
export class ProgressBarComponent {
  value = input.required<number>();
  danger = input(false);
  clamped = computed(() => Math.min(100, Math.max(0, this.value())));
}
