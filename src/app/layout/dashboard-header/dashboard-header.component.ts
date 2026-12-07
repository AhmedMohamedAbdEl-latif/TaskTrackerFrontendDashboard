import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule, Menu, Bell, ChevronDown } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-dashboard-header',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-header.component.html',
  styleUrl: './dashboard-header.component.scss'
})
export class DashboardHeaderComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  pageTitle = input('Dashboard');
  toggleSidebar = output<void>();

  readonly menuIcon = Menu;
  readonly bellIcon = Bell;
  readonly chevronIcon = ChevronDown;

  readonly currentUser = this.authService.currentUser;

  profileMenuOpen = signal(false);

  toggleProfileMenu(): void {
    this.profileMenuOpen.update(open => !open);
  }

  initials(name: string): string {
    return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }

  goToSettings(): void {
    this.profileMenuOpen.set(false);
    this.router.navigateByUrl('/settings');
  }

  logout(): void {
    this.profileMenuOpen.set(false);
    this.authService.logout();
  }
}
