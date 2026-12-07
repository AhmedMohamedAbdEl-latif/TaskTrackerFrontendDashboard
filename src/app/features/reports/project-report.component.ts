import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuditReportService, ProjectReport } from '../../core/services/audit-report.service';
import { ApiErrorHandlerService } from '../../core/services/api-error-handler.service';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';

@Component({ selector: 'app-project-report', standalone: true, imports: [RouterLink, PageHeaderComponent], changeDetection: ChangeDetectionStrategy.OnPush, template: `
<app-page-header title="Project report" subtitle="Task status and member workload."><a actions [routerLink]="['/projects', projectId]" class="btn btn--secondary">Back to project</a><a actions [routerLink]="['/projects', projectId, 'audit']" class="btn btn--secondary">Activity log</a></app-page-header>
@if (error()) { <div class="panel" role="alert">{{ error() }}</div> } @if (report(); as r) { <section class="panel"><h2>Tasks</h2><p>Total {{ r.totalTasks }} · To Do {{ r.toDo }} · In Progress {{ r.inProgress }} · Done {{ r.done }} · Cancelled {{ r.cancelled }} · Overdue open {{ r.overdueOpenTasks }}</p></section><section class="panel"><h2>Member workload</h2>@for (member of r.memberWorkload; track member.userId) { <article class="role-row"><strong>{{ member.name }}</strong><span>{{ member.openTasks }} open · {{ member.overdueTasks }} overdue</span></article> } @empty { <p>No workload data.</p> }</section> }` })
export class ProjectReportComponent implements OnInit {
  private route = inject(ActivatedRoute); private api = inject(AuditReportService); private errors = inject(ApiErrorHandlerService);
  projectId = Number(this.route.snapshot.paramMap.get('id')); report = signal<ProjectReport | null>(null); error = signal<string | null>(null);
  ngOnInit(): void { this.api.getProjectReport(this.projectId).subscribe({ next: data => this.report.set(data), error: e => this.error.set(this.errors.toFriendlyError(e).message) }); }
}
