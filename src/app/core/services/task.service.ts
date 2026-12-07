import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { getAllPaged } from './paged-api';
import {
  CreateTaskDto, ProjectTask, TASK_STATUS_TO_API_VALUE, TaskStatsDto, TaskStatus,
  UpdateTaskDto, normalizeTaskStatus
} from '../models';

/** Wire shape actually sent to the backend — `status` goes over the wire as
 *  the numeric ProjectTaskStatus ordinal (see TASK_STATUS_TO_API_VALUE). */
interface TaskApiPayload {
  title?: string;
  description?: string;
  projectId?: number;
  assignedUserId?: number;
  status?: number;
  dueDate?: string;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/Tasks`;

  getAll(): Observable<ProjectTask[]> {
    return getAllPaged<ProjectTask>(this.http, this.baseUrl).pipe(map(tasks => tasks.map(t => this.normalizeTask(t))));
  }

  getById(id: number): Observable<ProjectTask> {
    return this.http.get<ProjectTask>(`${this.baseUrl}/${id}`).pipe(map(t => this.normalizeTask(t)));
  }

  create(dto: CreateTaskDto): Observable<ProjectTask> {
    return this.http.post<ProjectTask>(this.baseUrl, this.toApiPayload(dto)).pipe(map(t => this.normalizeTask(t)));
  }

  update(id: number, dto: UpdateTaskDto): Observable<void> {
    // Backend returns 204 No Content on a successful update — no body to parse.
    return this.http.put<void>(`${this.baseUrl}/${id}`, this.toApiPayload(dto));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getByProject(projectId: number): Observable<ProjectTask[]> {
    return getAllPaged<ProjectTask>(this.http, `${this.baseUrl}/project/${projectId}`).pipe(
      map(tasks => tasks.map(t => this.normalizeTask(t)))
    );
  }

  getByUser(userId: number): Observable<ProjectTask[]> {
    return getAllPaged<ProjectTask>(this.http, `${this.baseUrl}/user/${userId}`).pipe(
      map(tasks => tasks.map(t => this.normalizeTask(t)))
    );
  }

  getByStatus(status: TaskStatus): Observable<ProjectTask[]> {
    // Route parameter, not a JSON body — ASP.NET Core binds this via
    // Enum.TryParse on the string name, so it stays as the string enum here.
    return getAllPaged<ProjectTask>(this.http, `${this.baseUrl}/status/${TASK_STATUS_TO_API_VALUE[status]}`).pipe(
      map(tasks => tasks.map(t => this.normalizeTask(t)))
    );
  }

  getStats(): Observable<TaskStatsDto> {
    return this.http.get<TaskStatsDto>(`${this.baseUrl}/stats`);
  }

  changeStatus(id: number, status: TaskStatus): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/status`, { status: TASK_STATUS_TO_API_VALUE[status] });
  }
  cancel(id: number): Observable<void> { return this.http.post<void>(`${this.baseUrl}/${id}/cancel`, {}); }
  reopen(id: number): Observable<void> { return this.http.post<void>(`${this.baseUrl}/${id}/reopen`, {}); }

  /** Translates the UI's string TaskStatus to the numeric value the
   *  backend's JSON body binding expects; leaves every other field as-is. */
  private toApiPayload(dto: CreateTaskDto | UpdateTaskDto): TaskApiPayload {
    return {
      ...dto,
      status: dto.status !== undefined ? TASK_STATUS_TO_API_VALUE[dto.status] : undefined
    };
  }

  /** Backend GET responses return `status` as the numeric ProjectTaskStatus
   *  ordinal — this coerces it back into our string TaskStatus so every
   *  comparison (`t.status === TaskStatus.Done`, status badges, filters,
   *  progress calculations) works correctly across the whole app. */
  private normalizeTask(task: ProjectTask): ProjectTask {
    return { ...task, status: normalizeTaskStatus(task.status) };
  }
}
