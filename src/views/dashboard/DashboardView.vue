<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'

import { fetchHealthStatus } from '@/api/ops'
import ServiceStatusCard from '@/components/common/ServiceStatusCard.vue'
import { useAuthStore } from '@/stores'
import type { HealthStatus } from '@/types/ops'

const authStore = useAuthStore()

const healthStatus = ref<HealthStatus | null>(null)
const loading = ref(false)
const errorMessage = ref('')
let pollingTimer: ReturnType<typeof setInterval> | null = null

const fetchStatus = async (silent = false) => {
  if (!silent) {
    loading.value = true
  }
  errorMessage.value = ''
  try {
    const data = await fetchHealthStatus()
    healthStatus.value = data
  } catch (error) {
    console.error(error)
    errorMessage.value = '无法获取服务状态'
  } finally {
    loading.value = false
  }
}

const startPolling = () => {
  stopPolling()
  pollingTimer = setInterval(() => {
    fetchStatus(true)
  }, 60_000)
}

const stopPolling = () => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
}

const handleRefresh = async () => {
  await fetchStatus()
  if (!errorMessage.value) {
    ElMessage.success('已刷新服务状态')
  }
}

onMounted(async () => {
  await fetchStatus()
  startPolling()
})

onBeforeUnmount(() => {
  stopPolling()
})
</script>

<template>
  <div class="dashboard">
    <div class="dashboard__grid">
      <ServiceStatusCard
        :status="healthStatus"
        :loading="loading"
        :error-message="errorMessage"
      />
      <el-card class="dashboard__card" shadow="hover">
        <template #header>
          <div class="dashboard__card-header">
            <span>当前会话</span>
            <el-button size="small" @click="handleRefresh">刷新状态</el-button>
          </div>
        </template>
        <el-descriptions border :column="2" v-if="authStore.tokens">
          <el-descriptions-item label="用户 ID">
            {{ authStore.tokens.userId }}
          </el-descriptions-item>
          <el-descriptions-item label="用户名">
            {{ authStore.tokens.username }}
          </el-descriptions-item>
          <el-descriptions-item label="App ID">
            {{ authStore.tokens.appId }}
          </el-descriptions-item>
          <el-descriptions-item label="Session ID">
            {{ authStore.tokens.sessionId }}
          </el-descriptions-item>
          <el-descriptions-item label="Access Token 过期时间" :span="2">
            {{ new Date(authStore.tokens.expiresAt).toLocaleString() }}
          </el-descriptions-item>
        </el-descriptions>
        <el-empty v-else description="暂无会话信息" />
      </el-card>
    </div>
    <el-alert
      type="info"
      show-icon
      title="安全提醒"
      description="系统会在 Access Token 过期前 1 分钟自动刷新，如刷新失败将回到登录页。"
    />
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dashboard__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 16px;
}

.dashboard__card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dashboard__card :deep(.el-descriptions__label) {
  width: 140px;
}
</style>

