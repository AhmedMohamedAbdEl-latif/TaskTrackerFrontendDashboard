/** Mirrors the backend's ServiceResult<T> error shape */
export interface ApiErrorResponse {
  success: false;
  errorType: 'NotFound' | 'Validation' | 'Conflict' | 'Unauthorized' | 'ServerError' | string;
  errors: string[];
}

export interface ApiFriendlyError {
  message: string;
  type: string;
}
