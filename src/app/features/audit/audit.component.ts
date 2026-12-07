import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { LucideAngularModule, ChevronDown } from 'lucide-angular';
import { AuditLogEntry, AuditReportService } from '../../core/services/audit-report.service';
import { ApiErrorHandlerService } from '../../core/services/api-error-handler.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';

interface AuditDetailRow {
  label: string;
  value: string;
  previousValue?: string;
}

type AuditEntryView = AuditLogEntry & {
  actionLabel: string;
  summary: string;
  detailRows: AuditDetailRow[];
  formattedDetails: string | null;
};

type AuditDetails = Record<string, unknown>;

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [DatePipe, RouterLink, LucideAngularModule, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './audit.component.scss',
  template: `
    <app-page-header [title]="projectId ? 'Project activity' : 'Audit log'" subtitle="Recorded security and business events.">
      @if (projectId) {
        <a actions [routerLink]="['/projects', projectId]" class="btn btn--secondary">Back to project</a>
      } @else {
        <a actions routerLink="/projects" class="btn btn--secondary">Projects</a>
      }
    </app-page-header>

    @if (error()) { <div class="panel" role="alert">{{ error() }}</div> }

    <section class="panel audit-panel">
      <div class="audit-filters" role="group" aria-label="Filter audit events by date">
        <div class="field">
          <label for="from">From (UTC)</label>
          <input id="from" type="date" [value]="from()" (input)="from.set($any($event.target).value)" />
        </div>
        <div class="field">
          <label for="to">To (UTC)</label>
          <input id="to" type="date" [value]="to()" (input)="to.set($any($event.target).value)" />
        </div>
        <div class="audit-filter-actions">
          <button type="button" class="btn btn--primary" [disabled]="loading()" (click)="load(1)">
            {{ loading() ? 'Filtering…' : 'Filter' }}
          </button>
          @if (from() || to()) {
            <button type="button" class="btn btn--secondary" [disabled]="loading()" (click)="clearFilters()">Clear</button>
          }
        </div>
      </div>

      <div class="audit-list" aria-live="polite">
        @for (entry of entries(); track entry.id) {
          <article class="audit-entry">
            <div class="audit-entry__top">
              <div class="audit-entry__main">
                <h2 class="audit-entry__action">{{ entry.actionLabel }}</h2>
                <p class="audit-entry__summary">{{ entry.summary }}</p>
                <p class="audit-entry__meta">{{ entry.entityType }} #{{ entry.entityId }} <span aria-hidden="true">·</span> {{ entry.createdAtUtc | date:'medium':'UTC' }} UTC</p>
              </div>
            </div>

            @if (entry.detailRows.length) {
              <dl class="audit-details-grid">
                @for (detail of entry.detailRows; track detail.label) {
                  <div class="audit-detail">
                    <dt>{{ detail.label }}</dt>
                    <dd>
                      @if (detail.previousValue !== undefined) {
                        <span class="audit-detail__old">{{ detail.previousValue }}</span>
                        <span class="audit-detail__arrow" aria-label="changed to">→</span>
                      }
                      <span>{{ detail.value }}</span>
                    </dd>
                  </div>
                }
              </dl>
            }

            <details class="audit-technical">
              <summary><span>Technical details</span><lucide-angular class="audit-details__chevron" [img]="chevronIcon" [size]="16" /></summary>
              <div class="audit-technical__trace"><span>Trace ID</span><code>{{ entry.traceId }}</code></div>
              @if (entry.formattedDetails) { <pre>{{ entry.formattedDetails }}</pre> }
            </details>
          </article>
        } @empty {
          @if (!loading() && !error()) { <p class="audit-empty">No audit events found for this range.</p> }
          @if (loading()) { <p class="audit-empty" role="status">Loading audit events…</p> }
        }
      </div>

      <nav class="audit-pagination" aria-label="Audit log pages">
        <button type="button" class="btn btn--secondary" [disabled]="loading() || pageNumber() <= 1" (click)="load(pageNumber() - 1)">Previous</button>
        <span aria-live="polite">Page {{ pageNumber() }} of {{ totalPages() }}</span>
        <button type="button" class="btn btn--secondary" [disabled]="loading() || pageNumber() >= totalPages()" (click)="load(pageNumber() + 1)">Next</button>
      </nav>
    </section>
  `
})
export class AuditComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(AuditReportService);
  private errors = inject(ApiErrorHandlerService);

  readonly chevronIcon = ChevronDown;
  projectId = Number(this.route.snapshot.paramMap.get('id')) || undefined;
  entries = signal<AuditEntryView[]>([]);
  error = signal<string | null>(null);
  from = signal('');
  to = signal('');
  loading = signal(false);
  pageNumber = signal(1);
  totalPages = signal(1);

  private readonly actionLabels: Record<string, string> = {
    'Task.Created': 'Task created',
    'Task.Updated': 'Task updated',
    'Task.Deleted': 'Task deleted',
    'Task.StatusChanged': 'Task status changed',
    'Task.Cancelled': 'Task cancelled',
    'Task.Reopened': 'Task reopened',
    'Project.Created': 'Project created',
    'Project.Updated': 'Project updated',
    'Project.Archived': 'Project archived',
    'Project.Restored': 'Project restored',
    'Project.OwnerTransferred': 'Project owner changed',
    'ProjectMember.Added': 'Member added',
    'ProjectMember.Removed': 'Member removed',
    'ProjectMember.RoleAssigned': 'Member role changed',
    'Comment.Created': 'Comment added',
    'Comment.Updated': 'Comment updated',
    'Comment.Deleted': 'Comment deleted',
    'Role.Created': 'Role created',
    'Role.Updated': 'Role updated',
    'Role.Deactivated': 'Role deactivated',
    'User.Registered': 'Account registered',
    'User.Deactivated': 'Account deactivated',
    'User.Reactivated': 'Account reactivated',
    'User.ProfileUpdated': 'Profile updated',
    'Auth.TwoFactorSetupStarted': 'Two-factor setup started',
    'Auth.TwoFactorEnabled': 'Two-factor authentication enabled',
    'Auth.TwoFactorDisabled': 'Two-factor authentication disabled',
    'Auth.PasswordResetCompleted': 'Password reset completed'
  };

  private readonly detailLabels: Record<string, string> = {
    Title: 'Title', Description: 'Description', DueDate: 'Due date', Status: 'Status',
    AssignedUserId: 'Assigned user', ProjectId: 'Project', OwnerId: 'Owner', Name: 'Name',
    TaskId: 'Task', UserId: 'User', RoleId: 'Role', Role: 'Role', OldStatus: 'Previous status',
    NewStatus: 'New status', PreviousOwnerId: 'Previous owner', CurrentOwnerId: 'Current owner',
    ContentChanged: 'Content changed', Method: 'Method', RecoveryCodeCount: 'Recovery codes',
    PermissionKeys: 'Permissions'
  };

  ngOnInit(): void { this.load(); }

  clearFilters(): void {
    this.from.set('');
    this.to.set('');
    this.load(1);
  }

  load(page = 1): void {
    if (this.from() && this.to() && this.from() > this.to()) {
      this.error.set('The start date must be on or before the end date.');
      return;
    }

    const fromUtc = this.from() ? new Date(`${this.from()}T00:00:00Z`).toISOString() : undefined;
    const toUtc = this.to() ? new Date(`${this.to()}T23:59:59.999Z`).toISOString() : undefined;
    this.loading.set(true);
    this.error.set(null);
    this.api.getAudit(this.projectId, fromUtc, toUtc, Math.max(1, page)).subscribe({
      next: data => {
        this.entries.set(data.items.map(entry => this.toView(entry)));
        this.pageNumber.set(data.pageNumber);
        this.totalPages.set(Math.max(1, data.totalPages));
        this.loading.set(false);
      },
      error: e => {
        this.error.set(this.errors.toFriendlyError(e).message);
        this.loading.set(false);
      }
    });
  }

  private toView(entry: AuditLogEntry): AuditEntryView {
    const details = this.parseDetails(entry.detailsJson);
    return {
      ...entry,
      actionLabel: this.actionLabels[entry.action] ?? this.humanize(entry.action),
      summary: this.createSummary(entry, details),
      detailRows: this.createDetailRows(details),
      formattedDetails: this.formatDetails(entry.detailsJson)
    };
  }

  private createSummary(entry: AuditLogEntry, details: AuditDetails | null): string {
    const actor = entry.actorName?.trim() || (entry.actorUserId ? `User #${entry.actorUserId}` : 'System');
    const oldValues = this.asObject(details?.['Old']);
    const newValues = this.asObject(details?.['New']);
    const title = this.stringValue(newValues?.['Title'] ?? details?.['Title'] ?? oldValues?.['Title']);
    const projectName = this.stringValue(details?.['Name']);
    const target = title ? `“${title}”` : projectName ? `“${projectName}”` : `${entry.entityType} #${entry.entityId}`;

    switch (entry.action) {
      case 'Task.Created': return `${actor} created task ${target}`;
      case 'Task.Updated': return `${actor} updated task ${target}`;
      case 'Task.Deleted': return `${actor} deleted task ${target}`;
      case 'Task.StatusChanged': {
        const from = this.formatStatus(details?.['OldStatus']);
        const to = this.formatStatus(details?.['NewStatus']);
        return `${actor} changed ${target} from ${from} to ${to}`;
      }
      case 'Task.Cancelled': return `${actor} cancelled ${target}`;
      case 'Task.Reopened': return `${actor} reopened ${target}`;
      case 'Project.Created': return `${actor} created project ${target}`;
      case 'Project.Updated': return `${actor} updated project ${target}`;
      case 'Project.Archived': return `${actor} archived project ${target}`;
      case 'Project.Restored': return `${actor} restored project ${target}`;
      case 'Project.OwnerTransferred': return `${actor} changed the owner of project ${target}`;
      case 'ProjectMember.Added': return `${actor} added user #${this.stringValue(details?.['UserId']) ?? entry.entityId} to the project`;
      case 'ProjectMember.Removed': return `${actor} removed a member from the project`;
      case 'ProjectMember.RoleAssigned': return `${actor} assigned ${this.stringValue(details?.['Role']) ?? 'a role'} to user #${this.stringValue(details?.['UserId']) ?? entry.entityId}`;
      case 'Comment.Created': return `${actor} added a comment to task #${this.stringValue(details?.['TaskId']) ?? '—'}`;
      case 'Comment.Updated': return `${actor} updated a comment on task #${this.stringValue(details?.['TaskId']) ?? '—'}`;
      case 'Comment.Deleted': return `${actor} deleted a comment from task #${this.stringValue(details?.['TaskId']) ?? '—'}`;
      case 'User.ProfileUpdated': return `${actor} updated the profile of user #${entry.entityId}`;
      default: return `${actor} · ${this.actionLabels[entry.action] ?? this.humanize(entry.action)} · ${target}`;
    }
  }

  private createDetailRows(details: AuditDetails | null): AuditDetailRow[] {
    if (!details) return [];
    const oldValues = this.asObject(details['Old']);
    const newValues = this.asObject(details['New']);
    if (oldValues && newValues) {
      const keys = [...new Set([...Object.keys(oldValues), ...Object.keys(newValues)])];
      return keys
        .filter(key => this.valueKey(oldValues[key]) !== this.valueKey(newValues[key]))
        .map(key => ({
          label: this.detailLabel(key),
          previousValue: this.formatValue(oldValues[key], key),
          value: this.formatValue(newValues[key], key)
        }));
    }

    const pairedKeys = new Set<string>();
    const rows: AuditDetailRow[] = [];
    for (const [oldKey, newKey, label] of [
      ['OldName', 'NewName', 'Name'],
      ['OldEmail', 'NewEmail', 'Email']
    ]) {
      if (oldKey in details || newKey in details) {
        rows.push({
          label,
          previousValue: this.formatValue(details[oldKey], oldKey),
          value: this.formatValue(details[newKey], newKey)
        });
        pairedKeys.add(oldKey);
        pairedKeys.add(newKey);
      }
    }

    return rows.concat(Object.entries(details)
      .filter(([key]) => key !== 'Old' && key !== 'New' && !pairedKeys.has(key))
      .map(([key, value]) => ({ label: this.detailLabel(key), value: this.formatValue(value, key) })));
  }

  private parseDetails(value: string | null): AuditDetails | null {
    if (!value) return null;
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed as AuditDetails
        : null;
    } catch { return null; }
  }

  private formatDetails(value: string | null): string | null {
    if (!value) return null;
    try { return JSON.stringify(JSON.parse(value), null, 2); }
    catch { return value; }
  }

  private formatValue(value: unknown, key: string): string {
    if (value === null || value === undefined || value === '') return '—';
    if (/status/i.test(key)) return this.formatStatus(value);
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.map(item => this.formatValue(item, key)).join(', ');
    if (typeof value === 'object') return JSON.stringify(value);
    if (/date/i.test(key) && typeof value === 'string') {
      // DueDate is a calendar date, not an instant; keep it out of timezone conversion.
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split('-').map(Number);
        return new Date(year, month - 1, day).toLocaleDateString();
      }
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) return date.toLocaleString();
    }
    if (typeof value === 'number' && /userId|ownerId/i.test(key)) return `User #${value}`;
    if (typeof value === 'number' && /roleId/i.test(key)) return `Role #${value}`;
    if (typeof value === 'number' && /taskId/i.test(key)) return `Task #${value}`;
    return String(value);
  }

  private formatStatus(value: unknown): string {
    const status = Number(value);
    return ({ 1: 'To Do', 2: 'In Progress', 3: 'Done', 4: 'Cancelled' } as Record<number, string>)[status]
      ?? this.humanize(String(value ?? 'Unknown'));
  }

  private detailLabel(key: string): string {
    return this.detailLabels[key] ?? this.humanize(key);
  }

  private humanize(value: string): string {
    return value.replace(/[._]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim()
      .replace(/\b\w/g, letter => letter.toUpperCase());
  }

  private stringValue(value: unknown): string | null {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : null;
  }

  private asObject(value: unknown): AuditDetails | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as AuditDetails : null;
  }

  private valueKey(value: unknown): string {
    return JSON.stringify(value);
  }
}
