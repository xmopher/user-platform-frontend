export interface HealthStatus {
  status: 'UP' | 'DOWN' | 'UNKNOWN'
  timestamp: string
  service: string
  version: string
}

