# Authentication

Implemented against the backend's JWT auth contract (`/api/Auth/login`,
`/api/Auth/register`). No ASP.NET Identity assumptions, no refresh tokens,
no state-management library — just signals + localStorage.

- **`auth.service.ts`** — single source of auth state. Decodes the JWT into
  an `AuthUser` (userId/name/email/role) via `jwt.util.ts`, exposes
  `currentUser`, `isAuthenticated`, `isAdmin` as computed signals, and
  handles login/register/logout + session restore on app start.
- **`jwt.util.ts`** — dependency-free JWT payload decode + expiry check +
  claim-to-`AuthUser` mapping (handles both the long-form ASP.NET Core claim
  URIs and short claim names, in case the backend's token config differs).
- **`auth.guard.ts`** — `authGuard`, blocks unauthenticated access to the
  dashboard shell, redirects to `/login?returnUrl=...`.
- **`admin.guard.ts`** — `adminGuard`, blocks non-Admin access to Admin-only
  routes (Users management, creating/editing Projects, creating Tasks),
  redirects to `/forbidden` — never logs the user out for this.
- **`auth.interceptor.ts`** — attaches `Authorization: Bearer <token>` to
  every request except `/Auth/login` and `/Auth/register`. On a 401 for a
  request that *did* carry a token, clears the session and redirects to
  login (session expired/revoked). Never auto-logs-out on 403.

Remember: all of this is client-side UX. The backend's `[Authorize]` /
`[Authorize(Roles = "Admin")]` attributes remain the actual security boundary.
