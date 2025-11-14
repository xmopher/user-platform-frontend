export type UserStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED'

export interface UserVO {
  id: string
  tenantId?: string
  username: string
  email?: string
  phone?: string
  displayName?: string
  status: UserStatus
  emailVerified: boolean
  phoneVerified: boolean
  createTime: string
}

export interface CreateUserPayload {
  username: string
  displayName: string
  email?: string
  phone?: string
  tenantId?: string
}

