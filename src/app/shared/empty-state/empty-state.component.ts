import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state">
      <div class="empty-state__icon"><ng-content select="[icon]" /></div>
      <p class="empty-state__title">{{ title() }}</p>
      @if (subtitle()) { <p class="empty-state__subtitle">{{ subtitle() }}</p> }
      @if (actionLabel()) {
        <button type="button" class="btn btn--primary" (click)="action.emit()">{{ actionLabel() }}</button>
      }
    </div>
  `,
  styleUrl: './empty-state.component.scss'
})
export class EmptyStateComponent {
  title = input.required<string>();
  subtitle = input<string>('');
  actionLabel = input<string>('');
  action = output<void>();
}
