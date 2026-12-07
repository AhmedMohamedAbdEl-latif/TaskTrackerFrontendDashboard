import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';

import { CommentService } from '../../../core/services/comment.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { Comment } from '../../../core/models';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-comment-list',
  standalone: true,
  imports: [RouterLink, DatePipe, PageHeaderComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './comment-list.component.html',
  styleUrl: './comment-list.component.scss'
})
export class CommentListComponent implements OnInit {
  private commentService = inject(CommentService);
  private errorHandler = inject(ApiErrorHandlerService);

  loading = signal(true);
  error = signal<string | null>(null);
  private comments = signal<Comment[]>([]);

  readonly sortedComments = computed(() =>
    [...this.comments()].sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.commentService.getAll().subscribe({
      next: (comments) => {
        this.comments.set(comments);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }
}
