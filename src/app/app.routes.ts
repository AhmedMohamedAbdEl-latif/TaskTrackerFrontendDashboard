import { Routes } from '@angular/router';
import { DashboardLayoutComponent } from './layout/dashboard-layout/dashboard-layout.component';
import { authGuard } from './core/auth/auth.guard';
import { adminGuard } from './core/auth/admin.guard';

export const routes: Routes = [
  // Public auth routes — no sidebar/header shell.
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
  },
  { path: 'forgot-password', loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
  { path: 'reset-password', loadComponent: () => import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent) },

  {
    path: '',
    component: DashboardLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      {
        path: 'dashboard',
        loadComponent: () => import('./dashboard/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },

      // Project permissions are checked again by the API; project owners can manage their own project.
      // 'create' must be registered before ':id' or it will be parsed as an id.
      {
        path: 'projects',
        loadComponent: () => import('./features/projects/project-list/project-list.component').then(m => m.ProjectListComponent)
      },
      { path: 'projects/archived', loadComponent: () => import('./features/projects/archived-projects/archived-projects.component').then(m => m.ArchivedProjectsComponent) },
      {
        path: 'projects/create',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/projects/project-form/project-form.component').then(m => m.ProjectFormComponent)
      },
      {
        path: 'projects/:id/edit',
        loadComponent: () => import('./features/projects/project-form/project-form.component').then(m => m.ProjectFormComponent)
      },
      {
        path: 'projects/:id/members',
        loadComponent: () => import('./features/projects/project-members/project-members.component').then(m => m.ProjectMembersComponent)
      },
      { path: 'projects/:id/reports', loadComponent: () => import('./features/reports/project-report.component').then(m => m.ProjectReportComponent) },
      { path: 'projects/:id/audit', loadComponent: () => import('./features/audit/audit.component').then(m => m.AuditComponent) },
      {
        path: 'projects/:id',
        loadComponent: () => import('./features/projects/project-detail/project-detail.component').then(m => m.ProjectDetailComponent)
      },
      { path: 'audit', canActivate: [adminGuard], loadComponent: () => import('./features/audit/audit.component').then(m => m.AuditComponent) },
      {
        path: 'access-roles',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/access-roles/access-roles.component').then(m => m.AccessRolesComponent)
      },

      // The API applies per-project task permissions; frontend guards are UX only.
      {
        path: 'tasks',
        loadComponent: () => import('./features/tasks/task-list/task-list.component').then(m => m.TaskListComponent)
      },
      {
        path: 'tasks/create',
        loadComponent: () => import('./features/tasks/task-form/task-form.component').then(m => m.TaskFormComponent)
      },
      {
        path: 'tasks/:id/edit',
        loadComponent: () => import('./features/tasks/task-form/task-form.component').then(m => m.TaskFormComponent)
      },
      {
        path: 'tasks/:id',
        loadComponent: () => import('./features/tasks/task-detail/task-detail.component').then(m => m.TaskDetailComponent)
      },

      // Users — SuperAdmin-only (backend enforces this).
      // NOTE: there is no POST /api/Users in the updated contract — new
      // accounts are provisioned via the public /Auth/register endpoint, not
      // by an Admin creating them here. See README "API Contract Findings".
      {
        path: 'users',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/users/user-list/user-list.component').then(m => m.UserListComponent)
      },
      {
        path: 'users/:id/edit',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/users/user-form/user-form.component').then(m => m.UserFormComponent)
      },
      {
        path: 'users/:id',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/users/user-detail/user-detail.component').then(m => m.UserDetailComponent)
      },

      // Comments
      {
        path: 'comments',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/comments/comment-list/comment-list.component').then(m => m.CommentListComponent)
      },

      {
        path: 'settings',
        loadComponent: () => import('./features/settings/settings/settings.component').then(m => m.SettingsComponent)
      },

      // Rendered inside the shell so a denied user keeps their navigation.
      {
        path: 'forbidden',
        loadComponent: () => import('./features/auth/forbidden/forbidden.component').then(m => m.ForbiddenComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
