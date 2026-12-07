import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorResponse, ApiFriendlyError } from '../models';

/**
 * Converts backend ServiceResult-style errors (and transport-level failures)
 * into a single, user-friendly message. Never exposes raw backend payloads.
 */
@Injectable({ providedIn: 'root' })
export class ApiErrorHandlerService {

  toFriendlyError(error: unknown): ApiFriendlyError {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as ApiErrorResponse | undefined;

      if (body && body.success === false) {
        return {
          type: body.errorType ?? 'Error',
          message: body.errors?.[0] ?? this.messageForStatus(error.status)
        };
      }

      return { type: 'Error', message: this.messageForStatus(error.status) };
    }

    // Errors thrown in our own pipeline (e.g. a login response with no usable
    // token) carry a message worth showing rather than a generic fallback.
    if (error instanceof Error && error.message) {
      return { type: 'Error', message: error.message };
    }

    return { type: 'Error', message: 'Something went wrong. Please try again.' };
  }

  private messageForStatus(status: number): string {
    switch (status) {
      case 0: return 'Cannot reach the server. Check your connection.';
      case 404: return 'The requested data was not found.';
      case 400: return 'The request was invalid.';
      case 401: return 'You need to sign in to continue.';
      case 403: return 'You do not have permission to do this.';
      case 429: return 'Too many requests. Wait a little and try again.';
      case 500: return 'A server error occurred. Please try again.';
      default: return 'Something went wrong while loading your data.';
    }
  }
}
