import { AuthUser, UserRole } from '../models';

interface DecodedJwtPayload {
  [claim: string]: unknown;
  exp?: number;
}

const NAME_ID_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
const ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

/**
 * Decodes a JWT payload without any external dependency (no jwt-decode lib).
 * Returns null if the token is malformed — callers must handle that gracefully.
 */
export function decodeJwtPayload(token: string): DecodedJwtPayload | null {
  try {
    const payloadSegment = token.split('.')[1];
    if (!payloadSegment) return null;

    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );

    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isJwtExpired(payload: DecodedJwtPayload): boolean {
  if (!payload.exp) return false;
  return Date.now() >= payload.exp * 1000;
}

/**
 * Maps the JWT's claims to our AuthUser model. The backend uses the standard
 * long-form ClaimTypes.NameIdentifier / Role claim URIs (ASP.NET Core's default
 * JwtSecurityTokenHandler behavior), with a fallback to short claim names
 * ("nameid"/"role"/"sub") in case the backend is configured to emit those instead.
 */
export function mapClaimsToAuthUser(payload: DecodedJwtPayload): AuthUser {
  const userId =
    (payload[NAME_ID_CLAIM] as string) ??
    (payload['nameid'] as string) ??
    (payload['sub'] as string) ??
    '';

  const role =
    (payload[ROLE_CLAIM] as UserRole) ??
    (payload['role'] as UserRole) ??
    null;

  const name = (payload['name'] as string) ?? (payload['unique_name'] as string) ?? null;
  const email = (payload['email'] as string) ?? null;

  return { userId, name, email, role };
}
