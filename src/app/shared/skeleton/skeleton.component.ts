import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgFor } from '@angular/common';

export type SkeletonVariant = 'card' | 'table' | 'chart' | 'list';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="skeleton skeleton--{{ variant() }}" aria-hidden="true">
      @switch (variant()) {
        @case ('card') {
          @for (i of rows(); track i) { <div class="skeleton__card"></div> }
        }
        @case ('table') {
          @for (i of rows(); track i) { <div class="skeleton__row"></div> }
        }
        @case ('chart') {
          <div class="skeleton__chart"></div>
        }
        @case ('list') {
          @for (i of rows(); track i) { <div class="skeleton__line"></div> }
        }
      }
    </div>
  `,
  styleUrl: './skeleton.component.scss'
})
export class SkeletonComponent {
  variant = input<SkeletonVariant>('card');
  count = input(4);
  rows = () => Array.from({ length: this.count() });
}
