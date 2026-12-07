# TaskTracker Dashboard

Angular 18 dashboard for the TaskTrackerAPI in the companion backend project.

## Run locally

```bash
npm ci
npm start
```

Development builds use `http://localhost:5097/api`, matching the API's HTTP
launch profile. The production environment uses `/api`; deploy it behind a
reverse proxy that routes that path to the API. Configure the API's
`Cors:AllowedOrigins` if the frontend is hosted on a different origin.

## API integration

The API returns `ServiceResult<T>` envelopes. `api-response.interceptor.ts`
unwraps successful responses; `paged-api.ts` retrieves all pages sequentially
using the API's maximum page size. Errors remain HTTP errors and are formatted
by `ApiErrorHandlerService`.

Task statuses follow the backend enum values `ToDo=1`, `InProgress=2`,
`Done=3`, and `Cancelled=4`. User role checks use the `SuperAdmin` JWT role.
Project-level UI actions use `/Projects/{id}/my-permissions` and also respect
the project owner rules enforced by the backend. The API remains the security
boundary; client checks only control the displayed actions.

## Available screens

- Sign in, registration, forgot-password, reset-password, and 2FA login.
- Project lists, archive/restore, project members, role assignment, reports,
  and project activity logs.
- Task lists and details, comments, status progression, cancellation, and
  reopening cancelled tasks.
- SuperAdmin access-role management, user activation, and global audit logs.
- Profile editing and 2FA setup/disable in Settings.

The reset email currently contains a one-time token rather than a frontend
URL. Paste that token into the Reset Password screen. Email delivery must be
configured in the backend.

## Backend endpoints added for this dashboard

- `GET /api/Projects/{id}/available-members` returns active users who are not
  currently assigned to any active project. Requires the member-management
  permission (Project Owner or SuperAdmin under current policy).
- `GET /api/Projects/available-owners` lists eligible owner candidates for
  SuperAdmin project creation.
- `GET /api/Projects/{id}/my-permissions` returns the signed-in user's
  project access as `{ ownerId, isOwner, permissionKeys }`.
- `GET /api/Auth/two-factor/status` returns whether the signed-in user's 2FA
  is enabled.

These are application endpoints only; they add no database columns or tables,
so they require no new EF migration.
