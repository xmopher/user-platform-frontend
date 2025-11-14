import http from './http'
import type { CreateUserPayload, UserVO } from '@/types/user'

export const createUser = (payload: CreateUserPayload) =>
  http.post<UserVO>('/users', payload)

export const getUserById = (userId: string) => http.get<UserVO>(`/users/${userId}`)

export const activateUser = (userId: string) =>
  http.post<UserVO>(`/users/${userId}/activate`)

export const freezeUser = (userId: string) => http.post<UserVO>(`/users/${userId}/freeze`)

