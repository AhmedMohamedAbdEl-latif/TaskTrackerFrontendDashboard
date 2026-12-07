import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="error-state" role="alert">
      <p class="error-state__message">{{ message() }}</p>
      <button type="button" class="btn btn--secondary" (click)="retry.emit()">Try Again</button>
    </div>
  `,
  styleUrl: './error-state.component.scss'
})
export class ErrorStateComponent {
  message = input('Something went wrong while loading your data.');
  retry = output<void>();
}
