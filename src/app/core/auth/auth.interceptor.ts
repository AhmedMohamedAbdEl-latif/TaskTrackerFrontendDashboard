import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Single centralized place that attaches the JWT to outgoing requests.
 * No individual service adds Authorization headers itself.
 *
 * - Skips the Auth/login and Auth/register endpoints (they're public, and
 *   attaching a stale token there would be meaningless).
 * - Skips attaching anything when there's no token.
 * - On a 401 for a request that DID carry a token, the session is no longer
 *   valid (expired/revoked) — clear it and send the user to login. A 401 on
 *   a request with no token (e.g. bad login credentials) is left alone; that
 *   failure is just handled normally by the calling component.
 * - 403s are never treated as a logout — the user is authenticated, just not
 *   authorized for that action. ApiErrorHandlerService already turns that into
 *   a friendly "you do not have permission" message.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  const isPublicAuthEndpoint = ['/Auth/login', '/Auth/register', '/Auth/forgot-password', '/Auth/reset-password']
    .some(path => req.url.includes(path));
  const token = authService.getToken();

  const authorizedReq = (!isPublicAuthEndpoint && token)
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  const requestCarriedToken = authorizedReq !== req;

  return next(authorizedReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && requestCarriedToken) {
        authService.logout();
      }
      return throwError(() => error);
    })
  );
};
