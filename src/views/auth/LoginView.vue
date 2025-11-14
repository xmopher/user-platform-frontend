<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'

import { useAuthStore } from '@/stores'
import { resolveErrorMessage } from '@/utils/error-map'
import { createRandomId } from '@/utils/id'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const defaultAppId = import.meta.env.VITE_DEFAULT_APP_ID ?? 'demo-app'
const wechatAuthUrl = import.meta.env.VITE_WECHAT_AUTH_URL

const formRef = ref<FormInstance>()
const loginForm = reactive({
  username: '',
  password: '',
  tenantId: '',
  appId: defaultAppId,
})

const rules: FormRules<typeof loginForm> = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  appId: [{ required: true, message: '请输入 AppId', trigger: 'blur' }],
}

const wechatProcessing = ref(false)
const isWechatCallback = computed(() => Boolean(route.query.code))

const redirectAfterLogin = () => {
  const redirect = (route.query.redirect as string) || '/'
  router.replace(redirect)
}

const handleError = (error: unknown) => {
  const code =
    (error as any)?.code ?? (error as any)?.response?.data?.code ?? (error as Error)?.name
  const message =
    (error as any)?.message ?? (error as any)?.response?.data?.message ?? '操作失败'
  ElMessage.error(resolveErrorMessage(code, message))
}

const onSubmit = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
    await authStore.loginWithPassword({ ...loginForm })
    ElMessage.success('登录成功')
    redirectAfterLogin()
  } catch (error) {
    if (error) {
      handleError(error)
    }
  }
}

const triggerWechatLogin = () => {
  if (!wechatAuthUrl) {
    ElMessage.warning('请配置 VITE_WECHAT_AUTH_URL')
    return
  }

  const state = createRandomId()
  const redirectUri = encodeURIComponent(window.location.origin + '/login')
  const tenantQuery = loginForm.tenantId ? `&tenantId=${loginForm.tenantId}` : ''
  window.location.href = `${wechatAuthUrl}?appId=${loginForm.appId}&redirectUri=${redirectUri}&state=${state}${tenantQuery}`
}

const consumeWechatCallback = async () => {
  if (!route.query.code) {
    return
  }

  wechatProcessing.value = true
  try {
    await authStore.loginWithWechat({
      code: route.query.code as string,
      state: (route.query.state ?? undefined) as string | string[] | undefined,
      tenantId: loginForm.tenantId || (route.query.tenantId as string | undefined),
      appId: loginForm.appId,
      redirectUri: window.location.origin + '/login',
    })
    ElMessage.success('微信登录成功')
    redirectAfterLogin()
  } catch (error) {
    handleError(error)
  } finally {
    wechatProcessing.value = false
  }
}

watch(
  () => route.query.code,
  () => {
    if (route.query.code) {
      void consumeWechatCallback()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="login">
    <el-card class="login__panel" shadow="always">
      <template #header>
        <div class="login__header">
          <h2>用户平台登录</h2>
          <p>请输入账号密码，或使用微信扫码登录</p>
        </div>
      </template>
      <el-form :model="loginForm" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="loginForm.username" autocomplete="username" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="loginForm.password"
            show-password
            type="password"
            autocomplete="current-password"
          />
        </el-form-item>
        <el-form-item label="AppId" prop="appId">
          <el-input v-model="loginForm.appId" />
        </el-form-item>
        <el-form-item label="租户">
          <el-input v-model="loginForm.tenantId" placeholder="多租户场景可填写" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="authStore.loading" @click="onSubmit">
            账号密码登录
          </el-button>
          <el-button
            type="success"
            :loading="wechatProcessing"
            @click="triggerWechatLogin"
            plain
          >
            微信扫码登录
          </el-button>
        </el-form-item>
      </el-form>
      <el-alert
        type="info"
        show-icon
        title="Token 自动维护"
        description="系统会在 Token 临期前自动刷新，也可手动退出登录。"
      />
      <el-result
        v-if="isWechatCallback"
        icon="info"
        title="正在处理微信授权"
        sub-title="请稍候，完成后将自动跳转"
      />
    </el-card>
  </div>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at top, #f4f9ff, #eef3fa);
  padding: 24px;
}

.login__panel {
  width: 420px;
}

.login__header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.login__header h2 {
  margin: 0;
}

.login__header p {
  margin: 0;
  color: #86909c;
  font-size: 13px;
}
</style>

