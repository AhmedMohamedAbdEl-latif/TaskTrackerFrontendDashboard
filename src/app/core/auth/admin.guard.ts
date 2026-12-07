import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Restricts a route to users with the "SuperAdmin" role (e.g. Users management,
 * creating/editing Projects and Tasks — see the backend authorization rules).
 * A denied non-admin is redirected to /forbidden, never logged out — they
 * are authenticated, just not authorized for this route. The backend's
 * [Authorize(Roles = "SuperAdmin")] remains the real enforcement.
 */
export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (authService.isAdmin()) return true;

  return router.createUrlTree(['/forbidden']);
};
