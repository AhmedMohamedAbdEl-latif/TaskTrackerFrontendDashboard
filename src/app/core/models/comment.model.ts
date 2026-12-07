export interface Comment {
  id: number;
  content: string;
  userId: number;
  userName?: string;
  taskId: number;
  taskTitle?: string;
  createdAt?: string;
}

export interface CreateCommentDto {
  content: string;
  taskId: number;
}

export interface UpdateCommentDto { content: string; }
