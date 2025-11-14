import http from './http'
import type {
  AuthTokenResponse,
  LoginWithPasswordPayload,
  LoginWithWechatPayload,
  RefreshTokenPayload,
} from '@/types/auth'

export const loginWithPassword = (payload: LoginWithPasswordPayload) =>
  http.post<AuthTokenResponse>('/auth/login', payload)

export const loginWithWechat = (payload: LoginWithWechatPayload) =>
  http.post<AuthTokenResponse>('/auth/login/wechat', payload)

export const refreshToken = (payload: RefreshTokenPayload) =>
  http.post<AuthTokenResponse>('/auth/token/refresh', payload)

export const logout = (appId: string, sessionId: string) =>
  http.post<void>('/auth/logout', undefined, {
    params: {
      appId,
      sessionId,
    },
  })

export const introspect = (token: string) =>
  http.post<boolean>('/auth/introspect', undefined, {
    params: { token },
  })

