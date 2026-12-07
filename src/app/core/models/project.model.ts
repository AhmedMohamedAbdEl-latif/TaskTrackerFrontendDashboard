export interface Project {
  id: number;
  name: string;
  description?: string;
  ownerId: number;
  ownerName?: string;
  createdAt?: string;
}

export interface CurrentProjectAccess {
  ownerId: number;
  isOwner: boolean;
  permissionKeys: string[];
}

export interface CreateProjectDto {
  name: string;
  description?: string;
  ownerId: number;
}

export type UpdateProjectDto = Partial<CreateProjectDto>;

/** UI-only aggregate, computed on the frontend from Project + ProjectTask[] */
export interface ProjectProgress {
  project: Project;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  overdueTasks: number;
  progressPercent: number;
}
