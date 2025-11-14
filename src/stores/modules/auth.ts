import { defineStore } from 'pinia'

import * as authApi from '@/api/auth'
import type {
  AuthSession,
  AuthTokenResponse,
  LoginWithPasswordPayload,
  LoginWithWechatPayload,
  UserProfile,
} from '@/types/auth'

const STORAGE_KEY = 'up.session.v1'

interface PersistedSession {
  tokens: AuthSession | null
  tenantId: string
  userProfile: UserProfile | null
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    loading: false,
    tokens: null as AuthSession | null,
    userProfile: null as UserProfile | null,
    tenantId: '',
    initialized: false,
    introspected: false,
    refreshTimer: null as ReturnType<typeof setTimeout> | null,
    refreshPromise: null as Promise<void> | null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.tokens && state.tokens.expiresAt > Date.now(),
    canRefresh: (state) => !!state.tokens && state.tokens.refreshExpiresAt > Date.now(),
  },
  actions: {
    hydrateFromStorage() {
      if (this.initialized) {
        return
      }

      if (typeof window === 'undefined') {
        this.initialized = true
        return
      }

      const cached = window.localStorage.getItem(STORAGE_KEY)

      if (cached) {
        try {
          const parsed = JSON.parse(cached) as PersistedSession
          this.tokens = parsed.tokens
          this.userProfile = parsed.userProfile
          this.tenantId = parsed.tenantId ?? ''
        } catch (error) {
          console.warn('解析本地会话失败', error)
          window.localStorage.removeItem(STORAGE_KEY)
        }
      }

      this.initialized = true

      if (this.tokens) {
        this.scheduleRefresh()
      }
    },
    persist() {
      if (typeof window === 'undefined') {
        return
      }

      const payload: PersistedSession = {
        tokens: this.tokens,
        tenantId: this.tenantId,
        userProfile: this.userProfile,
      }

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    },
    clearSession() {
      if (this.refreshTimer) {
        clearTimeout(this.refreshTimer)
        this.refreshTimer = null
      }

      this.tokens = null
      this.userProfile = null
      this.tenantId = ''
      this.introspected = false

      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    },
    scheduleRefresh() {
      if (typeof window === 'undefined' || !this.tokens) {
        return
      }

      if (this.refreshTimer) {
        clearTimeout(this.refreshTimer)
      }

      const buffer = 60 * 1000
      const delay = Math.max(this.tokens.expiresAt - Date.now() - buffer, 0)

      this.refreshTimer = window.setTimeout(() => {
        this.refreshTokens().catch(() => {
          this.clearSession()
        })
      }, delay)
    },
    setSession(payload: AuthTokenResponse, tenantId?: string) {
      const now = Date.now()
      const authSession: AuthSession = {
        ...payload,
        expiresAt: now + payload.expiresIn * 1000,
        refreshExpiresAt: now + payload.refreshTokenExpiresIn * 1000,
      }

      this.tokens = authSession
      this.userProfile = {
        id: payload.userId,
        username: payload.username,
        appId: payload.appId,
      }

      if (typeof tenantId !== 'undefined') {
        this.tenantId = tenantId ?? ''
      }

      this.persist()
      this.scheduleRefresh()
    },
    async loginWithPassword(payload: LoginWithPasswordPayload) {
      this.loading = true
      try {
        const tokens = await authApi.loginWithPassword(payload)
        this.setSession(tokens, payload.tenantId)
      } finally {
        this.loading = false
      }
    },
    async loginWithWechat(payload: LoginWithWechatPayload) {
      this.loading = true
      try {
        const tokens = await authApi.loginWithWechat(payload)
        this.setSession(tokens, payload.tenantId)
      } finally {
        this.loading = false
      }
    },
    async refreshTokens() {
      if (!this.tokens) {
        throw new Error('当前无会话信息')
      }

      if (this.refreshPromise) {
        return this.refreshPromise
      }

      this.refreshPromise = (async () => {
        const refreshed = await authApi.refreshToken({
          appId: this.tokens!.appId,
          refreshToken: this.tokens!.refreshToken,
        })

        const normalized: AuthTokenResponse = {
          accessToken: refreshed.accessToken ?? this.tokens!.accessToken,
          tokenType: refreshed.tokenType ?? this.tokens!.tokenType,
          expiresIn: refreshed.expiresIn ?? Math.max((this.tokens!.expiresAt - Date.now()) / 1000, 0),
          refreshToken: refreshed.refreshToken ?? this.tokens!.refreshToken,
          refreshTokenExpiresIn:
            refreshed.refreshTokenExpiresIn ??
            Math.max((this.tokens!.refreshExpiresAt - Date.now()) / 1000, 0),
          sessionId: refreshed.sessionId ?? this.tokens!.sessionId,
          userId: refreshed.userId ?? this.tokens!.userId,
          username: refreshed.username ?? this.tokens!.username,
          appId: refreshed.appId ?? this.tokens!.appId,
        }

        this.setSession(normalized, this.tenantId)
      })()

      try {
        await this.refreshPromise
      } finally {
        this.refreshPromise = null
      }
    },
    async logout() {
      if (this.tokens) {
        try {
          await authApi.logout(this.tokens.appId, this.tokens.sessionId)
        } catch (error) {
          console.warn('登出接口失败', error)
        }
      }

      this.clearSession()
    },
    async ensureHydrated() {
      this.hydrateFromStorage()

      if (!this.tokens || this.introspected) {
        return
      }

      try {
        const valid = await authApi.introspect(this.tokens.accessToken)
        if (!valid) {
          this.clearSession()
        } else {
          this.introspected = true
        }
      } catch (error) {
        console.warn('Token 校验失败', error)
        this.clearSession()
      }
    },
  },
})

