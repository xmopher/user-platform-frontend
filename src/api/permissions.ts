import http from './http'
import type {
  PermissionVO,
  CreatePermissionPayload,
  UpdatePermissionPayload,
} from '@/types/permission'

export const createPermission = (payload: CreatePermissionPayload) =>
  http.post<PermissionVO>('/permissions', payload)

export const getPermissionList = (resourceType?: string) => {
  const params = resourceType ? { resourceType } : {}
  return http.get<PermissionVO[]>('/permissions', { params })
}

export const getPermissionById = (permissionId: string) =>
  http.get<PermissionVO>(`/permissions/${permissionId}`)

export const updatePermission = (permissionId: string, payload: UpdatePermissionPayload) =>
  http.put<PermissionVO>(`/permissions/${permissionId}`, payload)

export const deletePermission = (permissionId: string) =>
  http.delete<void>(`/permissions/${permissionId}`)

