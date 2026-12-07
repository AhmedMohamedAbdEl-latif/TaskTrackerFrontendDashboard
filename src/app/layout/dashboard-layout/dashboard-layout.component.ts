import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { DashboardHeaderComponent } from '../dashboard-header/dashboard-header.component';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, DashboardHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-layout.component.html',
  styleUrl: './dashboard-layout.component.scss'
})
export class DashboardLayoutComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  sidebarCollapsed = signal(false);
  mobileMenuOpen = signal(false);
  pageTitle = signal(this.resolvePageTitle(this.router.url));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(event => this.pageTitle.set(this.resolvePageTitle(event.urlAfterRedirects)));
  }

  toggleSidebar(): void {
    // On small screens the toggle opens the drawer; on desktop it collapses the rail.
    if (window.innerWidth <= 900) {
      this.mobileMenuOpen.update(open => !open);
    } else {
      this.sidebarCollapsed.update(collapsed => !collapsed);
    }
  }

  private resolvePageTitle(url: string): string {
    const path = url.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
    if (!path || path === 'dashboard') return 'Dashboard';
    if (path === 'projects') return 'Projects';
    if (path === 'projects/archived') return 'Archived projects';
    if (path === 'projects/create') return 'Create project';
    if (/^projects\/[^/]+\/edit$/.test(path)) return 'Edit project';
    if (/^projects\/[^/]+\/members$/.test(path)) return 'Project members';
    if (/^projects\/[^/]+\/reports$/.test(path)) return 'Project report';
    if (/^projects\/[^/]+\/audit$/.test(path)) return 'Project activity';
    if (/^projects\/[^/]+$/.test(path)) return 'Project details';
    if (path === 'tasks') return 'Tasks';
    if (path === 'tasks/create') return 'Create task';
    if (/^tasks\/[^/]+\/edit$/.test(path)) return 'Edit task';
    if (/^tasks\/[^/]+$/.test(path)) return 'Task details';
    if (path === 'users') return 'Users';
    if (/^users\/[^/]+\/edit$/.test(path)) return 'Edit user';
    if (/^users\/[^/]+$/.test(path)) return 'User details';
    if (path === 'comments') return 'Comments';
    if (path === 'access-roles') return 'Access roles';
    if (path === 'audit') return 'Audit log';
    if (path === 'settings') return 'Settings';
    if (path === 'forbidden') return 'Access denied';
    return 'TaskTracker';
  }
}
