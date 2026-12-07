export interface AccessRole {
  id: number;
  name: string;
  isActive: boolean;
  isSystem: boolean;
  assignableByProjectOwner: boolean;
  permissionKeys: string[];
}
