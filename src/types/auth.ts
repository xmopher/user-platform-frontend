export interface LoginWithPasswordPayload {
  username: string
  password: string
  appId: string
  tenantId?: string
}

export interface LoginWithWechatPayload {
  code: string
  state?: string | string[]
  tenantId?: string
  appId: string
  redirectUri?: string
}

export interface RefreshTokenPayload {
  appId: string
  refreshToken: string
}

export interface AuthTokenResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  refreshToken: string
  refreshTokenExpiresIn: number
  sessionId: string
  userId: string
  username: string
  appId: string
}

export interface AuthSession extends AuthTokenResponse {
  expiresAt: number
  refreshExpiresAt: number
}

export interface UserProfile {
  id: string
  username: string
  appId: string
}

