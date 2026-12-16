import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, FolderPlus, ListPlus, MessageSquarePlus, ListChecks, FolderKanban } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';

interface QuickAction {
  label: string;
  route: string;
  icon: typeof FolderPlus;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-quick-actions',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quick-actions.component.html',
  styleUrl: './quick-actions.component.scss'
})
export class QuickActionsComponent {
  private authService = inject(AuthService);

  private readonly allActions: QuickAction[] = [
    { label: 'Create Project', route: '/projects/create', icon: FolderPlus, adminOnly: true },
    { label: 'Create Task', route: '/tasks/create', icon: ListPlus, adminOnly: true },
    { label: 'Add Comment', route: '/comments', icon: MessageSquarePlus, adminOnly: true },
    { label: 'View Tasks', route: '/tasks', icon: ListChecks },
    { label: 'View Projects', route: '/projects', icon: FolderKanban }
  ];

  // Hiding is UX only; the create-project route and API enforce SuperAdmin.
  readonly actions = computed(() =>
    this.allActions.filter(a => !a.adminOnly || this.authService.isAdmin())
  );
}
