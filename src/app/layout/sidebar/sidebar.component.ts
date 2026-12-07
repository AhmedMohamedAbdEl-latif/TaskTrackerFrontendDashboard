import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideAngularModule, LayoutDashboard, FolderKanban, ListChecks, Users, MessageSquare, Settings, X
} from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';

interface NavItem {
  label: string;
  route: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  private authService = inject(AuthService);

  collapsed = input(false);
  mobileOpen = input(false);
  closeMobile = output<void>();

  readonly closeIcon = X;
  readonly currentUser = this.authService.currentUser;

  private readonly allNavItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: LayoutDashboard },
    { label: 'Projects', route: '/projects', icon: FolderKanban },
    { label: 'Tasks', route: '/tasks', icon: ListChecks },
    { label: 'Users', route: '/users', icon: Users, adminOnly: true },
    { label: 'Comments', route: '/comments', icon: MessageSquare, adminOnly: true },
    { label: 'Access Roles', route: '/access-roles', icon: Users, adminOnly: true },
    { label: 'Audit Log', route: '/audit', icon: MessageSquare, adminOnly: true }
  ];

  // Hiding privileged navigation is UX only; the API still enforces authorization.
  readonly navItems = computed(() =>
    this.allNavItems.filter(item => !item.adminOnly || this.authService.isAdmin())
  );

  readonly futureItems: NavItem[] = [
    { label: 'Settings', route: '/settings', icon: Settings }
  ];

  initials(name: string): string {
    return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }
}
