import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from './paged-api';

export interface AuditLogEntry { id: number; actorUserId: number | null; actorName: string | null; action: string; entityType: string; entityId: string; projectId: number | null; createdAtUtc: string; traceId: string; detailsJson: string | null; }
export interface ProjectReport { projectId: number; totalTasks: number; toDo: number; inProgress: number; done: number; cancelled: number; overdueOpenTasks: number; memberWorkload: { userId: number; name: string; openTasks: number; overdueTasks: number }[]; }

@Injectable({ providedIn: 'root' })
export class AuditReportService {
  private http = inject(HttpClient); private base = environment.apiUrl;
  getAudit(projectId?: number, fromUtc?: string, toUtc?: string, pageNumber = 1, pageSize = 50): Observable<PagedResult<AuditLogEntry>> {
    let params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);
    if (fromUtc) params = params.set('fromUtc', fromUtc);
    if (toUtc) params = params.set('toUtc', toUtc);
    const url = projectId ? `${this.base}/audit/projects/${projectId}` : `${this.base}/audit`;
    return this.http.get<PagedResult<AuditLogEntry>>(url, { params });
  }
  getProjectReport(projectId: number): Observable<ProjectReport> { return this.http.get<ProjectReport>(`${this.base}/reports/projects/${projectId}`); }
}
