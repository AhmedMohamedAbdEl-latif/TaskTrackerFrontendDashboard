import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AccessRoleService, PermissionItem, SaveAccessRoleDto } from '../../core/services/access-role.service';
import { AccessRole } from '../../core/models/access-role.model';
import { ApiErrorHandlerService } from '../../core/services/api-error-handler.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';

@Component({ selector: 'app-access-roles', standalone: true, imports: [FormsModule, PageHeaderComponent], changeDetection: ChangeDetectionStrategy.OnPush, template: `
<app-page-header title="Access roles" subtitle="Define project roles from the permissions already registered in the API." />
@if (error()) { <div class="panel" role="alert">{{ error() }}</div> }
<section class="panel">
  <h2 class="panel__title">{{ editingId() ? 'Edit role' : 'Create role' }}</h2>
  <div class="field"><label for="roleName">Role name</label><input id="roleName" [(ngModel)]="name" maxlength="80" /></div>
  <p class="panel__hint">SuperAdmins assign each project member a role with only the permissions they need. Project ownership, project administration, and member role management remain separate from custom roles; use “Make owner” on the Project members page to transfer ownership.</p>
  <h3>Permissions</h3>
  <div class="permission-list">@for (permission of permissions(); track permission.key) {
    <label class="toggle-row"><span><strong>{{ permission.key }}</strong><small>{{ permission.description }} @if (permission.isOwnerOnly) { · {{ permission.key.startsWith('Members.') ? 'SuperAdmin only' : 'Project Owner or SuperAdmin only' }} }</small></span><input type="checkbox" [disabled]="permission.isOwnerOnly" [checked]="selected().has(permission.key)" (change)="toggle(permission.key, $any($event.target).checked)" /></label>
  }</div>
  <div class="role-form__actions"><button class="btn btn--primary" [disabled]="saving() || !name.trim()" (click)="save()">{{ saving() ? 'Saving…' : (editingId() ? 'Save role' : 'Create role') }}</button>
  @if (editingId()) { <button class="btn btn--secondary" (click)="resetForm()">Cancel edit</button> }</div>
</section>
<section class="panel"><h2 class="panel__title">Roles</h2>
  @for (role of roles(); track role.id) { <article class="role-row"><div><strong>{{ role.name }}</strong> @if (role.isSystem) { <span> · System role</span> } @if (!role.isActive) { <span> · Inactive</span> }<p>{{ role.permissionKeys.length }} permissions · SuperAdmin assigns this role</p></div><div class="role-row__actions"><button class="btn btn--secondary" [disabled]="role.isSystem || !role.isActive" (click)="edit(role)">Edit</button><button class="btn btn--danger" [disabled]="role.isSystem || !role.isActive" (click)="deactivate(role)">Deactivate</button></div></article> }
</section>` })
export class AccessRolesComponent implements OnInit {
  private api = inject(AccessRoleService); private errors = inject(ApiErrorHandlerService);
  roles = signal<AccessRole[]>([]); permissions = signal<PermissionItem[]>([]); selected = signal<Set<string>>(new Set());
  name = ''; editingId = signal<number | null>(null); saving = signal(false); error = signal<string | null>(null);
  ngOnInit(): void { this.load(); }
  load(): void { forkJoin({ roles: this.api.getRoles(), permissions: this.api.getPermissions() }).subscribe({ next: x => { this.roles.set(x.roles); this.permissions.set(x.permissions); }, error: e => this.error.set(this.errors.toFriendlyError(e).message) }); }
  toggle(key: string, checked: boolean): void { if (this.permissions().some(p => p.key === key && p.isOwnerOnly)) return; const next = new Set(this.selected()); checked ? next.add(key) : next.delete(key); this.selected.set(next); }
  edit(role: AccessRole): void { const ownerOnly = new Set(this.permissions().filter(p => p.isOwnerOnly).map(p => p.key)); this.editingId.set(role.id); this.name = role.name; this.selected.set(new Set(role.permissionKeys.filter(key => !ownerOnly.has(key)))); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  resetForm(): void { this.editingId.set(null); this.name = ''; this.selected.set(new Set()); }
  save(): void { const dto: SaveAccessRoleDto = { name: this.name.trim(), permissionKeys: [...this.selected()], assignableByProjectOwner: false }; this.saving.set(true); this.error.set(null); const id = this.editingId(); (id ? this.api.update(id, dto) : this.api.create(dto)).subscribe({ next: () => { this.resetForm(); this.saving.set(false); this.load(); }, error: e => { this.error.set(this.errors.toFriendlyError(e).message); this.saving.set(false); } }); }
  deactivate(role: AccessRole): void { if (!confirm(`Deactivate role “${role.name}”? Existing memberships will no longer grant its permissions.`)) return; this.api.deactivate(role.id).subscribe({ next: () => this.load(), error: e => this.error.set(this.errors.toFriendlyError(e).message) }); }
}
