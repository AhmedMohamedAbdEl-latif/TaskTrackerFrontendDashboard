export interface ProjectParticipant {
  userId: number;
  name: string;
  email: string;
  isOwner: boolean;
  roleId: number | null;
  roleName: string | null;
  joinedAtUtc: string;
}
