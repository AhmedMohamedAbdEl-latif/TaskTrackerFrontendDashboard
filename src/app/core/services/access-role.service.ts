import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AccessRole } from '../models/access-role.model';

export interface PermissionItem { key: string; description: string; isOwnerOnly: boolean; }
export interface SaveAccessRoleDto { name: string; permissionKeys: string[]; assignableByProjectOwner: boolean; }

@Injectable({ providedIn: 'root' })
export class AccessRoleService {
  private http = inject(HttpClient); private baseUrl = `${environment.apiUrl}/access-roles`;
  getRoles(): Observable<AccessRole[]> { return this.http.get<AccessRole[]>(this.baseUrl); }
  getPermissions(): Observable<PermissionItem[]> { return this.http.get<PermissionItem[]>(`${this.baseUrl}/permissions`); }
  create(dto: SaveAccessRoleDto): Observable<AccessRole> { return this.http.post<AccessRole>(this.baseUrl, dto); }
  update(id: number, dto: SaveAccessRoleDto): Observable<AccessRole> { return this.http.put<AccessRole>(`${this.baseUrl}/${id}`, dto); }
  deactivate(id: number): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/${id}`); }
}
