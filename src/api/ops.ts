import http from './http'
import type { HealthStatus } from '@/types/ops'

export const fetchHealthStatus = () => http.get<HealthStatus>('/ops/health')

