import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UserService } from '../../../core/services/user.service';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { User } from '../../../core/models';

import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/error-state/error-state.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss'
})
export class UserListComponent implements OnInit {
  private userService = inject(UserService);
  private errorHandler = inject(ApiErrorHandlerService);

  loading = signal(true);
  error = signal<string | null>(null);
  private users = signal<User[]>([]);
  searchTerm = signal('');

  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    return this.users().filter(u => !term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term));
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.userService.getAll(true).subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.errorHandler.toFriendlyError(err).message);
        this.loading.set(false);
      }
    });
  }

  initials(name: string): string {
    return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }
}
