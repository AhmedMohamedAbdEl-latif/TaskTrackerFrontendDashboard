import { ProjectTask, TaskStatsDto } from './task.model';
import { TaskStatus } from './task-status.enum';

/**
 * Derives the same shape as GET /api/Tasks/stats from a task list.
 *
 * That endpoint reports system-wide totals, which is correct for an Admin
 * but wrong for a Member — showing it on a Member's dashboard presents every
 * user's work as if it were theirs. Members have no stats endpoint scoped to
 * them, but they do have GET /api/Tasks/user/{id}, so their counts are
 * computed here from that real data instead of inventing an endpoint.
 *
 * Statuses are already normalized by TaskService (see normalizeTaskStatus),
 * so this compares against the string TaskStatus values directly.
 */
export function computeTaskStats(tasks: ProjectTask[]): TaskStatsDto {
  const now = Date.now();

  return {
    toDo: tasks.filter(t => t.status === TaskStatus.ToDo).length,
    inProgress: tasks.filter(t => t.status === TaskStatus.InProgress).length,
    done: tasks.filter(t => t.status === TaskStatus.Done).length,
    cancelled: tasks.filter(t => t.status === TaskStatus.Cancelled).length,
    // A completed task is never overdue, even if its due date has passed.
    overDue: tasks.filter(
      t => t.status !== TaskStatus.Done && t.status !== TaskStatus.Cancelled && t.dueDate && new Date(t.dueDate).getTime() < now
    ).length
  };
}
