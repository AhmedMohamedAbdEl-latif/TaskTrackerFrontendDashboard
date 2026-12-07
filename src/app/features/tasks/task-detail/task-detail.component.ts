import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ArrowRight, Ban, LucideAngularModule, Undo2 } from 'lucide-angular';
import { forkJoin, of, switchMap } from 'rxjs';

import { TaskService } from '../../../core/services/task.service';
import { CommentService } from '../../../core/services/comment.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ProjectService } from '../../../core/services/project.service';
import { TaskStatus } from '../../../core/models';
import { Comment, ProjectTask } from '../../../core/models';

import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, FormsModule, LucideAngularModule, StatusBadgeComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './task-detail.component.html',
  styleUrl: './task-detail.component.scss'
})
export class TaskDetailComponent implements OnInit {
  readonly actionIcons = { ArrowRight, Ban, Undo2 };
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private taskService = inject(TaskService);
  private commentService = inject(CommentService);
  private errorHandler = inject(ApiErrorHandlerService);
  private authService = inject(AuthService);
  private projectService = inject(ProjectService);

  loading = signal(true);
  error = signal<string | null>(null);
  task = signal<ProjectTask | null>(null);
  comments = signal<Comment[]>([]);

  newComment = signal('');
  posting = signal(false);
  deleting = signal(false);
  changingStatus = signal(false);
  editingCommentId = signal<number | null>(null);
  editingCommentContent = signal('');
  savingComment = signal(false);
  permissions = signal<Set<string>>(new Set());
  projectOwnerId = signal<number | null>(null);

  readonly isAdmin = this.authService.isAdmin;

  readonly canEditTask = computed(() => {
    const t = this.task();
    const user = this.authService.currentUser();
    if (!t || !user) return false;
    return this.isAdmin() || (this.projectOwnerId() === Number(user.userId) && this.permissions().has('Tasks.Edit'));
  });
  readonly canChangeStatus = computed(() => this.canEditTask() && this.permissions().has('Tasks.ChangeStatus'));
  readonly canCancel = computed(() => this.canEditTask() && this.permissions().has('Tasks.Cancel') && [TaskStatus.ToDo, TaskStatus.InProgress].includes(this.task()?.status ?? TaskStatus.Done));
  readonly canReopen = computed(() => this.canEditTask() && this.permissions().has('Tasks.ReopenCancelled') && this.task()?.status === TaskStatus.Cancelled);
  readonly canDeleteTask = computed(() => this.canEditTask() && this.permissions().has('Tasks.Delete'));
  readonly canComment = computed(() => this.permissions().has('Comments.Create'));
  canEditComment(comment: Comment): boolean { return Number(this.authService.currentUser()?.userId) === comment.userId && this.permissions().has('Comments.UpdateOwn'); }
  canDeleteComment(comment: Comment): boolean { return Number(this.authService.currentUser()?.userId) === comment.userId && this.permissions().has('Comments.DeleteOwn'); }
  readonly nextStatus = computed(() => this.task()?.status === TaskStatus.ToDo ? TaskStatus.InProgress : this.task()?.status === TaskStatus.InProgress ? TaskStatus.Done : null);

  private get taskId(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const id = this.taskId;
    if (!id) return;

    this.loading.set(true);
    this.error.set(null);

    this.taskService.getById(id).pipe(switchMap(task => forkJoin({
      task: of(task), comments: this.commentService.getByTask(id), access: this.projectService.getMyPermissions(task.projectId)
    }))).subscribe({
      next: ({ task, comments, access }) => {
        this.task.set(task);
        this.projectOwnerId.set(access.ownerId);
        this.permissions.set(new Set(access.permissionKeys));
        this.comments.set(comments);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }

  advanceStatus(): void {
    const status = this.nextStatus(); if (!status) return;
    this.changingStatus.set(true);
    this.taskService.changeStatus(this.taskId, status).subscribe({ next: () => { this.changingStatus.set(false); this.load(); }, error: e => { this.error.set(this.errorHandler.toFriendlyError(e).message); this.changingStatus.set(false); } });
  }
  cancelTask(): void { if (!confirm('Cancel this task? The Project Owner can reopen it later.')) return; this.changingStatus.set(true); this.taskService.cancel(this.taskId).subscribe({ next: () => { this.changingStatus.set(false); this.load(); }, error: e => { this.error.set(this.errorHandler.toFriendlyError(e).message); this.changingStatus.set(false); } }); }
  reopenTask(): void { this.changingStatus.set(true); this.taskService.reopen(this.taskId).subscribe({ next: () => { this.changingStatus.set(false); this.load(); }, error: e => { this.error.set(this.errorHandler.toFriendlyError(e).message); this.changingStatus.set(false); } }); }

  addComment(): void {
    const content = this.newComment().trim();
    const currentUserId = Number(this.authService.currentUser()?.userId);
    if (!content || !currentUserId) return;

    this.posting.set(true);
    this.commentService.create({ content, taskId: this.taskId }).subscribe({
      next: (comment) => {
        this.comments.update(list => [...list, comment]);
        this.newComment.set('');
        this.posting.set(false);
      },
      error: () => this.posting.set(false)
    });
  }

  beginEditComment(comment: Comment): void { this.editingCommentId.set(comment.id); this.editingCommentContent.set(comment.content); }
  cancelEditComment(): void { this.editingCommentId.set(null); this.editingCommentContent.set(''); }
  saveComment(comment: Comment): void {
    const content = this.editingCommentContent().trim(); if (!content) return;
    this.savingComment.set(true);
    this.commentService.update(comment.id, { content }).subscribe({ next: updated => { this.comments.update(items => items.map(item => item.id === comment.id ? updated : item)); this.cancelEditComment(); this.savingComment.set(false); }, error: () => this.savingComment.set(false) });
  }
  deleteComment(comment: Comment): void {
    if (!confirm('Delete this comment?')) return;
    this.commentService.delete(comment.id).subscribe({ next: () => this.comments.update(items => items.filter(item => item.id !== comment.id)) });
  }

  deleteTask(): void {
    if (!confirm('Delete this task? This cannot be undone.')) return;

    this.deleting.set(true);
    this.taskService.delete(this.taskId).subscribe({
      next: () => this.router.navigateByUrl('/tasks'),
      error: () => this.deleting.set(false)
    });
  }
}
