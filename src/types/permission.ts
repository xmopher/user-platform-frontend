export interface PermissionVO {
  id: string
  permissionCode: string
  permissionName: string
  resourceType: string
  action: string
  description?: string
  createTime: string
}

export interface CreatePermissionPayload {
  permissionCode: string
  permissionName: string
  resourceType: string
  action: string
  description?: string
}

export interface UpdatePermissionPayload extends CreatePermissionPayload {}

