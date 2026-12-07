export enum TaskStatus {
  ToDo = 'ToDo',
  InProgress = 'InProgress',
  Done = 'Done',
  Cancelled = 'Cancelled'
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  [TaskStatus.ToDo]: 'To Do',
  [TaskStatus.InProgress]: 'In Progress',
  [TaskStatus.Done]: 'Done',
  [TaskStatus.Cancelled]: 'Cancelled'
};

/**
 * Wire-format mapping for the backend's `ProjectTaskStatus` C# enum.
 * The backend's [FromBody] JSON binding uses System.Text.Json's default
 * enum handling (no JsonStringEnumConverter configured), which requires
 * the numeric ordinal — sending the string name ("InProgress") throws a
 * JSON deserialization exception server-side (400: "$.status" + the
 * generic "taskDto field is required" fallback).
 *
 * The UI keeps using the string `TaskStatus` enum everywhere (badges,
 * dropdowns, filters) — only the outgoing HTTP request body is translated
 * to this numeric form, in TaskService.
 *
 * Backend declaration: ToDo=1, InProgress=2, Done=3, Cancelled=4.
 */
export const TASK_STATUS_TO_API_VALUE: Record<TaskStatus, number> = {
  [TaskStatus.ToDo]: 1,
  [TaskStatus.InProgress]: 2,
  [TaskStatus.Done]: 3,
  [TaskStatus.Cancelled]: 4
};

const API_VALUE_TO_TASK_STATUS: Record<number, TaskStatus> = {
  1: TaskStatus.ToDo,
  2: TaskStatus.InProgress,
  3: TaskStatus.Done,
  4: TaskStatus.Cancelled
};

/**
 * Normalizes a `status` value coming back from the backend into our string
 * `TaskStatus`. Because the backend's JSON binding has no
 * JsonStringEnumConverter configured (see TASK_STATUS_TO_API_VALUE above),
 * GET responses return numeric ProjectTaskStatus values (1/2/3/4), not
 * the string name — every piece of UI that compares `task.status` against
 * `TaskStatus.Done` etc. (status badges, filters, the Overdue list, and the
 * Project Overview progress calculation) was silently always false, because
 * it was comparing a string against a number. This is the single place that
 * fixes it, applied wherever TaskService parses a task from the API.
 */
export function normalizeTaskStatus(raw: unknown): TaskStatus {
  if (typeof raw === 'number') {
    return API_VALUE_TO_TASK_STATUS[raw] ?? TaskStatus.ToDo;
  }
  if (typeof raw === 'string' && (Object.values(TaskStatus) as string[]).includes(raw)) {
    return raw as TaskStatus;
  }
  return TaskStatus.ToDo;
}
