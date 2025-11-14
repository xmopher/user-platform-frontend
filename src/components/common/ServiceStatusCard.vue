<script setup lang="ts">
import { computed } from 'vue'

import type { HealthStatus } from '@/types/ops'

const props = defineProps<{
  status?: HealthStatus | null
  loading?: boolean
  errorMessage?: string
}>()

const statusColor = computed(() => {
  if (!props.status) return '#909399'
  return props.status.status === 'UP' ? '#67c23a' : '#f56c6c'
})

const statusLabel = computed(() => {
  if (!props.status) return '未知'
  return props.status.status === 'UP' ? '运行正常' : '异常'
})
</script>

<template>
  <el-card class="status-card" shadow="hover">
    <template #header>
      <div class="status-card__header">
        <span>服务健康状态</span>
        <el-tag size="small" :color="statusColor">
          {{ statusLabel }}
        </el-tag>
      </div>
    </template>

    <div class="status-card__content" v-loading="loading">
      <template v-if="errorMessage">
        <el-result icon="warning" title="获取失败" :sub-title="errorMessage" />
      </template>
      <template v-else-if="status">
        <ul class="status-card__meta">
          <li>
            <span>服务</span>
            <strong>{{ status.service }}</strong>
          </li>
          <li>
            <span>版本</span>
            <strong>{{ status.version }}</strong>
          </li>
          <li>
            <span>时间</span>
            <strong>{{ status.timestamp }}</strong>
          </li>
        </ul>
        <el-alert
          v-if="status.status !== 'UP'"
          title="服务已异常，请关注后端告警"
          type="error"
          show-icon
          :closable="false"
        />
      </template>
      <template v-else>
        <el-empty description="暂无数据" />
      </template>
    </div>
  </el-card>
</template>

<style scoped>
.status-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}

.status-card__content {
  min-height: 160px;
}

.status-card__meta {
  list-style: none;
  padding: 0;
  margin: 0 0 12px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.status-card__meta li {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px;
}

.status-card__meta span {
  display: block;
  font-size: 12px;
  color: #909399;
}

.status-card__meta strong {
  display: block;
  margin-top: 4px;
  font-size: 16px;
  color: #1f2329;
}
</style>

