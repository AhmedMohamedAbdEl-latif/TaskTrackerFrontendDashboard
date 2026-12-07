import { TaskStatus } from './task-status.enum';

export interface ProjectTask {
  id: number;
  title: string;
  description?: string;
  projectId: number;
  /** NOT returned by the API — the backend serializes only the foreign keys.
   *  Resolved client-side by `enrichTasks()` (see below). */
  projectName?: string;
  assignedUserId: number;
  /** NOT returned by the API — see `projectName`. */
  assignedUserName?: string;
  status: TaskStatus;
  dueDate: string;
  createdAt?: string;
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  projectId: number;
  assignedUserId: number;
  status: TaskStatus;
  dueDate: string;
}

export type UpdateTaskDto = Partial<CreateTaskDto>;

export interface TaskStatsDto {
  toDo: number;
  inProgress: number;
  done: number;
  cancelled: number;
  overDue: number;
}
