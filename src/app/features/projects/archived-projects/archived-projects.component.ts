import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProjectService } from '../../../core/services/project.service';
import { Project } from '../../../core/models';
import { ApiErrorHandlerService } from '../../../core/services/api-error-handler.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models';

@Component({ selector: 'app-archived-projects', standalone: true, imports: [RouterLink, FormsModule, PageHeaderComponent], changeDetection: ChangeDetectionStrategy.OnPush, template: `
<app-page-header title="Archived projects" subtitle="Restore a project you own or manage as SuperAdmin."><a actions routerLink="/projects" class="btn btn--secondary">Active projects</a></app-page-header>
@if (error()) { <div class="panel" role="alert">{{ error() }}</div> }
<section class="panel">@if (isSuperAdmin()) { <div class="field"><label for="replacementOwner">Optional replacement owner (used when the previous owner is unavailable)</label><select id="replacementOwner" [(ngModel)]="newOwnerId"><option [ngValue]="null">Keep previous owner</option>@for (user of activeUsers(); track user.id) { <option [ngValue]="user.id">{{ user.name }} · {{ user.email }}</option> }</select></div> } @for (project of projects(); track project.id) { <article class="role-row"><div><strong>{{ project.name }}</strong><p>Project #{{ project.id }} · Previous owner ID {{ project.ownerId }}</p></div><button class="btn btn--primary" [disabled]="busyId() === project.id" (click)="restore(project)">{{ busyId() === project.id ? 'Restoring…' : 'Restore' }}</button></article> } @empty { @if (!error()) { <p>No archived projects available.</p> } }</section>` })
export class ArchivedProjectsComponent implements OnInit {
  private api = inject(ProjectService); private errors = inject(ApiErrorHandlerService); private auth = inject(AuthService); private usersApi = inject(UserService);
  projects = signal<Project[]>([]); error = signal<string | null>(null); busyId = signal<number | null>(null);
  readonly isSuperAdmin = this.auth.isAdmin; users = signal<User[]>([]); newOwnerId: number | null = null;
  readonly activeUsers = () => this.users().filter(user => user.isActive && !user.isSuperAdmin);
  ngOnInit(): void { this.load(); if (this.isSuperAdmin()) this.usersApi.getAll().subscribe({ next: users => this.users.set(users) }); }
  load(): void { this.api.getArchived().subscribe({ next: data => this.projects.set(data), error: e => this.error.set(this.errors.toFriendlyError(e).message) }); }
  restore(project: Project): void { this.busyId.set(project.id); this.api.restore(project.id, this.isSuperAdmin() ? this.newOwnerId ?? undefined : undefined).subscribe({ next: () => { this.busyId.set(null); this.load(); }, error: e => { this.error.set(this.errors.toFriendlyError(e).message); this.busyId.set(null); } }); }
}
