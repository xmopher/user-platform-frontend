export interface RoleVO {
  id: string
  tenantId?: string
  roleCode: string
  roleName: string
  description?: string
  createTime: string
  updateTime?: string
}

export interface CreateRolePayload {
  roleCode: string
  roleName: string
  description?: string
  tenantId?: string
}

export interface UpdateRolePayload extends CreateRolePayload {}

export interface AssignRoleToUserPayload {
  userId: string
  roleId: string
}

export interface AssignPermissionToRolePayload {
  roleId: string
  permissionId: string
}

