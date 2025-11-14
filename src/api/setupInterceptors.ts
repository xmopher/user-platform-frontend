import type {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'

import http from './http'
import { ApiError } from './errors'
import { resolveErrorMessage } from '@/utils/error-map'
import { createRandomId } from '@/utils/id'
import { pinia, useAuthStore } from '@/stores'

declare module 'axios' {
  interface AxiosRequestConfig {
    _retry?: boolean
  }
}

const unwrapResponse = <T = unknown>(response: AxiosResponse): T => {
  const payload = response.data

  if (payload && typeof payload === 'object' && 'code' in payload) {
    if (payload.code === '000000') {
      return payload.data as T
    }

    throw new ApiError(payload.code, resolveErrorMessage(payload.code, payload.message), payload)
  }

  return payload as T
}

let initialized = false

export const setupHttpInterceptors = () => {
  if (initialized) return

  http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const authStore = useAuthStore(pinia)
    const headers = config.headers ?? {}

    if (authStore.tokens?.accessToken && !headers.Authorization) {
      headers.Authorization = `Bearer ${authStore.tokens.accessToken}`
    }

    if (authStore.tenantId) {
      headers['X-Tenant-Id'] = authStore.tenantId
    }

    headers['X-Request-Id'] = createRandomId()
    config.headers = headers

    return config
  })

  http.interceptors.response.use(
    (response) => unwrapResponse(response),
    async (error: AxiosError) => {
      const authStore = useAuthStore(pinia)
      const originalConfig = error.config
      const responseData = (error.response?.data ?? {}) as { code?: string }
      const shouldTryRefresh =
        (error.response?.status === 401 ||
          ['020003', '020004', '020006'].includes(responseData.code ?? '')) &&
        !originalConfig?._retry

      if (shouldTryRefresh && authStore.canRefresh && originalConfig) {
        originalConfig._retry = true

        try {
          await authStore.refreshTokens()
          return http(originalConfig)
        } catch (refreshError) {
          authStore.clearSession()
          return Promise.reject(refreshError)
        }
      }

      return Promise.reject(error)
    }
  )

  initialized = true
}

