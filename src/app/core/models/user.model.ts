export interface User {
  id: number;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  avatarUrl?: string;
}

export interface CreateUserDto {
  name: string;
  email: string;
}

export type UpdateUserDto = Partial<CreateUserDto>;
