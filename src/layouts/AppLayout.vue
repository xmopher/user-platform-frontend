<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter, RouterLink, RouterView } from 'vue-router'
import { ElMessage } from 'element-plus'

import { useAuthStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const activePath = computed(() => {
  if (route.name === 'dashboard') {
    return '/'
  }

  return `/${(route.name as string) ?? ''}`
})

const userProfile = computed(() => authStore.userProfile)

const handleLogout = async () => {
  try {
    await authStore.logout()
    router.push({ name: 'login' })
  } catch (error) {
    console.error(error)
    ElMessage.error('退出登录失败，请稍后再试')
  }
}
</script>

<template>
  <el-container class="layout">
    <el-header class="layout__header">
      <div class="layout__brand">
        <span class="layout__brand-name">用户运营控制台</span>
        <small class="layout__brand-env">App：{{ userProfile?.appId ?? '未知' }}</small>
      </div>
      <el-menu
        :default-active="activePath"
        mode="horizontal"
        background-color="transparent"
        class="layout__menu"
      >
        <el-menu-item index="/">
          <RouterLink to="/">运行概览</RouterLink>
        </el-menu-item>
        <el-menu-item index="/users">
          <RouterLink to="/users">用户管理</RouterLink>
        </el-menu-item>
        <el-menu-item index="/roles">
          <RouterLink to="/roles">角色管理</RouterLink>
        </el-menu-item>
        <el-menu-item index="/permissions">
          <RouterLink to="/permissions">权限管理</RouterLink>
        </el-menu-item>
      </el-menu>
      <div class="layout__user">
        <div class="layout__user-info">
          <strong>{{ userProfile?.username ?? '未登录' }}</strong>
          <span v-if="authStore.tenantId">租户：{{ authStore.tenantId }}</span>
        </div>
        <el-button size="small" type="danger" @click="handleLogout">
          退出登录
        </el-button>
      </div>
    </el-header>
    <el-main class="layout__main">
      <RouterView />
    </el-main>
  </el-container>
</template>

<style scoped>
.layout {
  min-height: 100vh;
}

.layout__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: #ffffff;
  border-bottom: 1px solid #f0f2f5;
  gap: 16px;
}

.layout__brand {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.layout__brand-name {
  font-size: 18px;
  font-weight: 600;
  color: #1f2329;
}

.layout__brand-env {
  color: #86909c;
}

.layout__menu :deep(.el-menu-item) {
  font-size: 14px;
}

.layout__menu :deep(a) {
  color: inherit;
  text-decoration: none;
  display: block;
  padding: 0 12px;
}

.layout__user {
  display: flex;
  align-items: center;
  gap: 12px;
}

.layout__user-info {
  display: flex;
  flex-direction: column;
  font-size: 12px;
  color: #4e5969;
}

.layout__main {
  background: #f5f6f8;
  padding: 24px;
}
</style>

