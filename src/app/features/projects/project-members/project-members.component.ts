import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, switchMap } from 'rxjs';
import { ProjectService } from '../../../core/services/project.service';
import { ProjectParticipant } from '../../../core/models/project-participant.model';
import { AccessRole } from '../../../core/models/access-role.model';
import { User } from '../../../core/models';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { AuthService } from '../../../core/auth/auth.service';

@Component({ selector: 'app-project-members', standalone: true, imports: [RouterLink, FormsModule, PageHeaderComponent], changeDetection: ChangeDetectionStrategy.OnPush, template: `
<app-page-header title="Project members" subtitle="SuperAdmins add users and assign their project role."><a actions [routerLink]="['/projects', projectId]" class="btn btn--secondary">Back to project</a></app-page-header>
@if (error()) { <div class="panel" role="alert">{{ error() }}</div> }
@if (isAdmin()) { <section class="panel"><h2 class="panel__title">Add member and assign role</h2>
  <p class="panel__hint">To make this user the project owner, add them here first, then choose “Make owner” beside their name.</p>
  @if (availableUsers().length) { <div class="field"><label for="user">Available user</label><select id="user" [(ngModel)]="selectedUserId"><option [ngValue]="null">Select user</option>@for (user of availableUsers(); track user.id) { <option [ngValue]="user.id">{{ user.name }} ({{ user.email }})</option> }</select></div>
    @if (roles().length) { <div class="field"><label for="role">Project role</label><select id="role" [(ngModel)]="selectedRoleId"><option [ngValue]="null">Select a role</option>@for (role of roles(); track role.id) { <option [ngValue]="role.id">{{ role.name }} · {{ role.permissionKeys.length }} permissions</option> }</select><small>Select a custom role for limited access. Membership and role changes are controlled by SuperAdmins.</small></div>
      <button class="btn btn--primary" [disabled]="busy() || !selectedUserId || !selectedRoleId" (click)="addMember()">Add to project</button>
    } @else { <p>No active roles are available. Create or activate a role before adding a member.</p> }
  } @else { <p>No eligible active users are currently available to join this project.</p> }
</section> }
<section class="panel"><h2 class="panel__title">Members</h2>
  @for (member of members(); track member.userId) { <article class="role-row"><div><strong>{{ member.name }}</strong><p>{{ member.email }} · {{ member.isOwner ? 'Project Owner' : (member.roleName ?? 'Member') }}</p></div><div class="member-actions">
    @if (!member.isOwner && canAssignRoles() && roles().length) { <select [ngModel]="roleSelection(member)" (ngModelChange)="selectRole(member.userId, $event)" [attr.aria-label]="'Role for ' + member.name">@for (role of roles(); track role.id) { <option [ngValue]="role.id">{{ role.name }} · {{ role.permissionKeys.length }} permissions</option> }</select>@if (roleChanged(member)) { <button class="btn btn--secondary" [disabled]="busy()" (click)="saveRole(member)">Save role</button> } }
    @if (!member.isOwner && canTransferOwnership()) { <button class="btn btn--secondary" [disabled]="busy()" (click)="transfer(member)">Make owner</button> }
    @if (!member.isOwner && canManageMembers()) { <button class="btn btn--danger" [disabled]="busy()" (click)="remove(member)">Remove</button> }
  </div></article> } @empty { <p>No project members found.</p> }
</section>` })
export class ProjectMembersComponent implements OnInit {
  private route = inject(ActivatedRoute); private api = inject(ProjectService); private errors = inject(ApiErrorHandlerService); private auth = inject(AuthService);
  projectId = Number(this.route.snapshot.paramMap.get('id')); members = signal<ProjectParticipant[]>([]); roles = signal<AccessRole[]>([]); availableUsers = signal<User[]>([]); permissions = signal<Set<string>>(new Set());
  readonly isAdmin = this.auth.isAdmin;
  projectOwnerId = signal<number | null>(null);
  selectedUserId: number | null = null; selectedRoleId: number | null = null; busy = signal(false); error = signal<string | null>(null); private roleSelections = signal<Record<number, number>>({});
  private canManageProject = () => this.auth.isAdmin() || this.projectOwnerId() === Number(this.auth.currentUser()?.userId);
  canManageMembers = () => this.auth.isAdmin(); canAssignRoles = () => this.auth.isAdmin(); canTransferOwnership = () => this.canManageProject() && (this.auth.isAdmin() || this.permissions().has('Projects.TransferOwnership'));
  ngOnInit(): void { this.load(); }
  load(): void {
    this.error.set(null);
    this.api.getMyPermissions(this.projectId).pipe(switchMap(access => {
      this.projectOwnerId.set(access.ownerId); this.permissions.set(new Set(access.permissionKeys));
      return forkJoin({ members: this.api.getMembers(this.projectId), users: this.auth.isAdmin() ? this.api.getAvailableMembers(this.projectId) : of([] as User[]), roles: this.auth.isAdmin() ? this.api.getAssignableRoles(this.projectId) : of([] as AccessRole[]) });
    })).subscribe({ next: x => { this.members.set(x.members); this.availableUsers.set(x.users); this.roles.set(x.roles); this.roleSelections.set({}); }, error: e => this.error.set(this.errors.toFriendlyError(e).message) });
  }
  addMember(): void { if (!this.selectedUserId || !this.selectedRoleId) return; this.busy.set(true); this.api.addMember(this.projectId, this.selectedUserId, this.selectedRoleId).subscribe({ next: () => { this.selectedUserId = null; this.selectedRoleId = null; this.busy.set(false); this.load(); }, error: e => { this.error.set(this.errors.toFriendlyError(e).message); this.busy.set(false); } }); }
  remove(member: ProjectParticipant): void { if (!confirm(`Remove ${member.name} from this project? Reassign or cancel their open tasks first.`)) return; this.busy.set(true); this.api.removeMember(this.projectId, member.userId).subscribe({ next: () => { this.busy.set(false); this.load(); }, error: e => { this.error.set(this.errors.toFriendlyError(e).message); this.busy.set(false); } }); }
  roleSelection(member: ProjectParticipant): number { return this.roleSelections()[member.userId] ?? member.roleId; }
  selectRole(userId: number, roleId: number): void { this.roleSelections.set({ ...this.roleSelections(), [userId]: roleId }); }
  roleChanged(member: ProjectParticipant): boolean { return this.roleSelection(member) !== member.roleId; }
  saveRole(member: ProjectParticipant): void { const roleId = this.roleSelections()[member.userId]; if (!roleId || roleId === member.roleId) return; this.busy.set(true); this.api.assignMemberRole(this.projectId, member.userId, roleId).subscribe({ next: () => { this.busy.set(false); this.load(); }, error: e => { this.error.set(this.errors.toFriendlyError(e).message); this.busy.set(false); this.load(); } }); }
  transfer(member: ProjectParticipant): void { if (!confirm(`Transfer project ownership to ${member.name}?`)) return; this.busy.set(true); this.api.transferOwnership(this.projectId, member.userId).subscribe({ next: () => { this.busy.set(false); this.load(); }, error: e => { this.error.set(this.errors.toFriendlyError(e).message); this.busy.set(false); } }); }
}
