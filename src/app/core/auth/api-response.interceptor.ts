import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { map } from 'rxjs';

interface ServiceResultBody {
  success?: boolean;
  data?: unknown;
}

/** Unwraps the API's ServiceResult<T> envelope and paged items for existing UI consumers. */
export const apiResponseInterceptor: HttpInterceptorFn = (_request, next) => next(_request).pipe(
  map(event => {
    if (!(event instanceof HttpResponse) || !isServiceResult(event.body)) return event;
    const body = event.body;
    if (body.success !== true) return event;

    const data = body.data;
    return event.clone({ body: data ?? null });
  })
);

function isServiceResult(value: unknown): value is ServiceResultBody {
  return typeof value === 'object' && value !== null && 'success' in value;
}

