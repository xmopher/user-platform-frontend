import http from './http'
import type {
  RoleVO,
  CreateRolePayload,
  UpdateRolePayload,
  AssignRoleToUserPayload,
  AssignPermissionToRolePayload,
} from '@/types/role'

export const createRole = (payload: CreateRolePayload) =>
  http.post<RoleVO>('/roles', payload)

export const getRoleList = (tenantId?: string) => {
  const params = tenantId ? { tenantId } : {}
  return http.get<RoleVO[]>('/roles', { params })
}

export const getRoleById = (roleId: string) => http.get<RoleVO>(`/roles/${roleId}`)

export const updateRole = (roleId: string, payload: UpdateRolePayload) =>
  http.put<RoleVO>(`/roles/${roleId}`, payload)

export const deleteRole = (roleId: string) => http.delete<void>(`/roles/${roleId}`)

export const assignRoleToUser = (payload: AssignRoleToUserPayload) =>
  http.post<void>('/roles/assign-to-user', payload)

export const removeRoleFromUser = (userId: string, roleId: string) =>
  http.delete<void>(`/roles/users/${userId}/roles/${roleId}`)

export const getUserRoles = (userId: string) => http.get<RoleVO[]>(`/roles/users/${userId}`)

export const assignPermissionToRole = (payload: AssignPermissionToRolePayload) =>
  http.post<void>('/roles/assign-permission', payload)

export const removePermissionFromRole = (roleId: string, permissionId: string) =>
  http.delete<void>(`/roles/${roleId}/permissions/${permissionId}`)

export const getRolePermissions = (roleId: string) =>
  http.get<string[]>(`/roles/${roleId}/permissions`)

