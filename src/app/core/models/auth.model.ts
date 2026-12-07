export type UserRole = 'SuperAdmin' | 'Project Owner' | 'Member' | string;

/** Decoded from the JWT — the primary source of identity/role on the frontend. */
export interface AuthUser {
  userId: string;
  name: string | null;
  email: string | null;
  role: UserRole | null;
}

export interface LoginDto {
  email: string;
  password: string;
  twoFactorCode?: string;
}

export interface RegisterDto {
  name: string;
  email: string;
  password: string;
}

/**
 * The login endpoint returns the backend's ServiceResult<T> envelope, with
 * the JWT in `data` — NOT a bare `{ token }` object:
 *   { "data": "<JWT>", "success": true, "errorType": null, "errors": [] }
 *
 * This matches the ServiceResult shape already documented for error
 * responses in `ApiErrorResponse` (api-response.model.ts); success
 * responses use the same wrapper with `data` populated.
 */
export interface AuthResult {
  data: string | null;
  success: boolean;
  errorType: string | null;
  errors: string[];
  requiresTwoFactor?: boolean;
}
