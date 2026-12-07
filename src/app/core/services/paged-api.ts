import { HttpClient } from '@angular/common/http';
import { EMPTY, Observable, expand, reduce } from 'rxjs';

export interface PagedResult<T> { items: T[]; totalCount: number; pageNumber: number; pageSize: number; totalPages: number; }

/** Reads the API's paged items sequentially until all pages are collected. */
export function getAllPaged<T>(http: HttpClient, url: string): Observable<T[]> {
  const pageSize = 100;
  const pageUrl = (pageNumber: number) => `${url}${url.includes('?') ? '&' : '?'}pageNumber=${pageNumber}&pageSize=${pageSize}`;
  return http.get<PagedResult<T>>(pageUrl(1)).pipe(
    expand(page => page.pageNumber < page.totalPages ? http.get<PagedResult<T>>(pageUrl(page.pageNumber + 1)) : EMPTY),
    reduce((items, page) => items.concat(page.items), [] as T[])
  );
}
