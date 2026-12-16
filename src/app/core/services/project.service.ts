import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../../environments/environment';
import { CreateProjectDto, CurrentProjectAccess, Project, UpdateProjectDto } from '../models';
import { AccessRole } from '../models/access-role.model';
import { ProjectParticipant } from '../models/project-participant.model';
import { User } from '../models/user.model';
import { getAllPaged } from './paged-api';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private baseUrl = `${environment.apiUrl}/Projects`;

  /** In-memory cache so the dashboard doesn't re-fetch projects on every widget */
  private projectsCache$?: Observable<Project[]>;
  private projectsCacheUserKey?: string;
  readonly projects = signal<Project[]>([]);

  getAll(forceRefresh = false): Observable<Project[]> {
    const user = this.authService.currentUser();
    const userKey = user ? `${user.userId}:${user.role ?? 'User'}` : 'anonymous';
    if (!this.projectsCache$ || forceRefresh || this.projectsCacheUserKey !== userKey) {
      if (this.projectsCacheUserKey !== userKey) this.projects.set([]);
      this.projectsCache$ = getAllPaged<Project>(this.http, this.baseUrl).pipe(
        tap(projects => this.projects.set(projects)),
        shareReplay(1)
      );
      this.projectsCacheUserKey = userKey;
    }
    return this.projectsCache$;
  }

  getById(id: number): Observable<Project> {
    return this.http.get<Project>(`${this.baseUrl}/${id}`);
  }

  getArchived(): Observable<Project[]> {
    return getAllPaged<Project>(this.http, `${this.baseUrl}/archived`);
  }

  getAvailableOwners(): Observable<User[]> {
    return this.http.get<User[]>(`${this.baseUrl}/available-owners`);
  }

  create(dto: CreateProjectDto): Observable<Project> {
    return this.http.post<Project>(this.baseUrl, dto).pipe(
      tap(() => this.invalidateCache())
    );
  }

  update(id: number, dto: UpdateProjectDto): Observable<Project> {
    return this.http.put<Project>(`${this.baseUrl}/${id}`, dto).pipe(
      tap(() => this.invalidateCache())
    );
  }

  delete(id: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/archive`, {}).pipe(
      tap(() => this.invalidateCache())
    );
  }

  private invalidateCache(): void {
    this.projectsCache$ = undefined;
    this.projectsCacheUserKey = undefined;
  }

  restore(id: number, newOwnerId?: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/restore`, newOwnerId ? { newOwnerId } : {}).pipe(
      tap(() => this.invalidateCache())
    );
  }

  getMembers(id: number): Observable<ProjectParticipant[]> {
    return this.http.get<ProjectParticipant[]>(`${this.baseUrl}/${id}/members`);
  }

  getAvailableMembers(id: number): Observable<User[]> {
    return this.http.get<User[]>(`${this.baseUrl}/${id}/available-members`);
  }

  getMyPermissions(id: number): Observable<CurrentProjectAccess> {
    return this.http.get<CurrentProjectAccess>(`${this.baseUrl}/${id}/my-permissions`);
  }

  getAssignableRoles(id: number): Observable<AccessRole[]> {
    return this.http.get<AccessRole[]>(`${this.baseUrl}/${id}/available-roles`);
  }

  addMember(id: number, userId: number, roleId: number): Observable<ProjectParticipant> {
    return this.http.post<ProjectParticipant>(`${this.baseUrl}/${id}/members`, { userId, roleId })
      .pipe(tap(() => this.invalidateCache()));
  }

  removeMember(id: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/members/${userId}`)
      .pipe(tap(() => this.invalidateCache()));
  }

  assignMemberRole(id: number, userId: number, roleId: number): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${id}/members/${userId}/role`, { roleId })
      .pipe(tap(() => this.invalidateCache()));
  }

  transferOwnership(id: number, newOwnerId: number): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/owner/${newOwnerId}`, {})
      .pipe(tap(() => this.invalidateCache()));
  }
}

