import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { getAllPaged } from './paged-api';
import { Comment, CreateCommentDto, UpdateCommentDto } from '../models';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/Comments`;

  getAll(): Observable<Comment[]> {
    return getAllPaged<Comment>(this.http, this.baseUrl);
  }

  getById(id: number): Observable<Comment> {
    return this.http.get<Comment>(`${this.baseUrl}/${id}`);
  }

  create(dto: CreateCommentDto): Observable<Comment> {
    return this.http.post<Comment>(this.baseUrl, dto);
  }

  update(id: number, dto: UpdateCommentDto): Observable<Comment> {
    return this.http.put<Comment>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getByTask(taskId: number): Observable<Comment[]> {
    return getAllPaged<Comment>(this.http, `${this.baseUrl}/task/${taskId}`);
  }
}
