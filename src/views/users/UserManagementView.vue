<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import dayjs from 'dayjs'

import { activateUser, createUser, freezeUser, getUserById } from '@/api/users'
import { getUserRoles, assignRoleToUser, removeRoleFromUser, getRoleList } from '@/api/roles'
import { resolveErrorMessage, extractValidationMessages } from '@/utils/error-map'
import type { CreateUserPayload, UserStatus, UserVO } from '@/types/user'
import type { RoleVO } from '@/types/role'
import { useAuthStore } from '@/stores'

const queryForm = reactive({
  userId: '',
  username: '',
})

const authStore = useAuthStore()

const loading = ref(false)
const currentUser = ref<UserVO | null>(null)
const errorMessage = ref('')
const detailDrawerVisible = ref(false)
const roleDialogVisible = ref(false)
const userRoles = ref<RoleVO[]>([])
const allRoles = ref<RoleVO[]>([])
const selectedRoleId = ref('')
const rolesLoading = ref(false)

const hasResult = computed(() => !!currentUser.value)
const statusTagType = computed(() => {
  switch (currentUser.value?.status) {
    case 'ACTIVE':
      return 'success'
    case 'FROZEN':
      return 'warning'
    case 'CLOSED':
      return 'info'
    default:
      return 'info'
  }
})

const createDialogVisible = ref(false)
const createFormRef = ref<FormInstance>()
const createForm = reactive<CreateUserPayload>({
  username: '',
  displayName: '',
  email: '',
  phone: '',
  tenantId: '',
})

const createRules: FormRules<CreateUserPayload> = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  displayName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
  phone: [{ pattern: /^1\d{10}$/, message: '请输入正确的手机号', trigger: 'blur' }],
}

const requireIdentifier = () => queryForm.userId || queryForm.username

const fetchUser = async () => {
  if (!requireIdentifier()) {
    ElMessage.warning('请至少填写用户 ID 或用户名')
    return
  }

  loading.value = true
  errorMessage.value = ''
  try {
    const id = queryForm.userId || queryForm.username
    currentUser.value = await getUserById(id)
  } catch (error) {
    console.error(error)
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    errorMessage.value = resolveErrorMessage(code, (error as Error)?.message)
    currentUser.value = null
  } finally {
    loading.value = false
  }
}

const resetCreateForm = () => {
  createForm.username = ''
  createForm.displayName = ''
  createForm.email = ''
  createForm.phone = ''
  createForm.tenantId = ''
}

const openCreateDialog = () => {
  resetCreateForm()
  createDialogVisible.value = true
}

const submitCreate = async () => {
  if (!createFormRef.value) return
  try {
    await createFormRef.value.validate()
    const result = await createUser(createForm)
    currentUser.value = result
    queryForm.userId = result.id
    createDialogVisible.value = false
    ElMessage.success('创建成功')
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    const validations = extractValidationMessages((error as any)?.payload?.errors)
    const tips = validations.length ? validations.join('\n') : resolveErrorMessage(code, (error as Error)?.message)
    ElMessage.error(tips)
  }
}

const confirmStatusChange = async (targetStatus: UserStatus) => {
  if (!currentUser.value) return
  const actionText = targetStatus === 'ACTIVE' ? '激活' : '冻结'
  await ElMessageBox.confirm(`确认要${actionText}该用户吗？`, '操作确认', {
    type: targetStatus === 'ACTIVE' ? 'success' : 'warning',
  })

  try {
    const api = targetStatus === 'ACTIVE' ? activateUser : freezeUser
    currentUser.value = await api(currentUser.value.id)
    ElMessage.success(`${actionText}成功`)
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const openRoleDialog = async () => {
  if (!currentUser.value) return
  roleDialogVisible.value = true
  selectedRoleId.value = ''
  await Promise.all([fetchUserRoles(), fetchAllRoles()])
}

const fetchUserRoles = async () => {
  if (!currentUser.value) return
  rolesLoading.value = true
  try {
    userRoles.value = await getUserRoles(currentUser.value.id)
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  } finally {
    rolesLoading.value = false
  }
}

const fetchAllRoles = async () => {
  try {
    allRoles.value = await getRoleList(authStore.tenantId || undefined)
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const handleAssignRole = async () => {
  if (!currentUser.value || !selectedRoleId.value) {
    ElMessage.warning('请选择要分配的角色')
    return
  }

  try {
    await assignRoleToUser({
      userId: currentUser.value.id,
      roleId: selectedRoleId.value,
    })
    ElMessage.success('分配成功')
    selectedRoleId.value = ''
    await fetchUserRoles()
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const handleRemoveRole = async (roleId: string) => {
  if (!currentUser.value) return
  try {
    await ElMessageBox.confirm('确认要移除该角色吗？', '操作确认', {
      type: 'warning',
    })
    await removeRoleFromUser(currentUser.value.id, roleId)
    ElMessage.success('移除成功')
    await fetchUserRoles()
  } catch (error: any) {
    if (error === 'cancel') return
    const code = error?.code ?? error?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, error?.message || '移除失败'))
  }
}

const isRoleAssigned = (roleId: string) => {
  return userRoles.value.some((r) => r.id === roleId)
}
</script>

<template>
  <div class="users">
    <el-card shadow="never">
      <template #header>
        <div class="users__header">
          <div>
            <h3>用户查询</h3>
            <p>支持通过用户 ID 或用户名快速定位用户</p>
          </div>
          <el-button type="primary" @click="openCreateDialog">创建用户</el-button>
        </div>
      </template>
      <el-form :inline="true" :model="queryForm" class="users__search">
        <el-form-item label="用户 ID">
          <el-input
            v-model="queryForm.userId"
            placeholder="1731582..."
            clearable
            style="width: 240px"
          />
        </el-form-item>
        <el-form-item label="用户名">
          <el-input
            v-model="queryForm.username"
            placeholder="alice"
            clearable
            style="width: 220px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="fetchUser">查询</el-button>
          <el-button @click="() => { queryForm.userId = ''; queryForm.username = '' }">
            重置
          </el-button>
        </el-form-item>
      </el-form>

      <div class="users__result" v-loading="loading">
        <template v-if="errorMessage">
          <el-result icon="warning" title="查询失败" :sub-title="errorMessage" />
        </template>
        <template v-else-if="hasResult">
          <el-card shadow="hover">
            <template #header>
              <div class="users__result-header">
                <div>
                  <strong>{{ currentUser?.displayName || currentUser?.username }}</strong>
                  <el-tag :type="statusTagType">{{ currentUser?.status }}</el-tag>
                </div>
                <div class="users__result-actions">
                  <el-button size="small" @click="detailDrawerVisible = true">
                    查看详情
                  </el-button>
                  <el-button size="small" type="info" @click="openRoleDialog">
                    管理角色
                  </el-button>
                  <el-button
                    v-if="currentUser?.status !== 'ACTIVE'"
                    size="small"
                    type="success"
                    @click="confirmStatusChange('ACTIVE')"
                  >
                    激活
                  </el-button>
                  <el-button
                    v-if="currentUser?.status === 'ACTIVE'"
                    size="small"
                    type="warning"
                    @click="confirmStatusChange('FROZEN')"
                  >
                    冻结
                  </el-button>
                </div>
              </div>
            </template>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="用户ID">
                {{ currentUser?.id }}
              </el-descriptions-item>
              <el-descriptions-item label="用户名">
                {{ currentUser?.username }}
              </el-descriptions-item>
              <el-descriptions-item label="租户">
                {{ currentUser?.tenantId || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="手机号">
                {{ currentUser?.phone || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="邮箱">
                {{ currentUser?.email || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="邮箱认证">
                <el-tag :type="currentUser?.emailVerified ? 'success' : 'info'">
                  {{ currentUser?.emailVerified ? '已验证' : '未验证' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="手机号认证">
                <el-tag :type="currentUser?.phoneVerified ? 'success' : 'info'">
                  {{ currentUser?.phoneVerified ? '已验证' : '未验证' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="创建时间">
                {{ currentUser ? dayjs(currentUser.createTime).format('YYYY-MM-DD HH:mm:ss') : '-' }}
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </template>
        <template v-else>
          <el-empty description="尚未查询用户" />
        </template>
      </div>
    </el-card>

    <el-drawer v-model="detailDrawerVisible" title="用户详情" size="40%">
      <el-descriptions border :column="1" v-if="currentUser">
        <el-descriptions-item label="用户ID">{{ currentUser.id }}</el-descriptions-item>
        <el-descriptions-item label="用户名">{{ currentUser.username }}</el-descriptions-item>
        <el-descriptions-item label="显示名">{{ currentUser.displayName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="租户">{{ currentUser.tenantId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ currentUser.email || '-' }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ currentUser.phone || '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ currentUser.status }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">
          {{ dayjs(currentUser.createTime).format('YYYY-MM-DD HH:mm:ss') }}
        </el-descriptions-item>
      </el-descriptions>
      <el-empty v-else description="暂无数据" />
    </el-drawer>

    <!-- 角色分配对话框 -->
    <el-dialog
      v-model="roleDialogVisible"
      :title="`为用户「${currentUser?.displayName || currentUser?.username}」分配角色`"
      width="600px"
      :close-on-click-modal="false"
    >
      <div class="role-dialog">
        <div class="role-dialog__assigned">
          <h4>已分配角色</h4>
          <div v-loading="rolesLoading">
            <el-tag
              v-for="role in userRoles"
              :key="role.id"
              closable
              @close="handleRemoveRole(role.id)"
              style="margin: 4px"
            >
              {{ role.roleName }} ({{ role.roleCode }})
            </el-tag>
            <el-empty v-if="!rolesLoading && userRoles.length === 0" description="暂无已分配角色" />
          </div>
        </div>
        <el-divider />
        <div class="role-dialog__assign">
          <h4>分配新角色</h4>
          <div style="display: flex; gap: 8px; align-items: center">
            <el-select
              v-model="selectedRoleId"
              placeholder="选择角色"
              filterable
              style="flex: 1"
            >
              <el-option
                v-for="role in allRoles.filter((r) => !isRoleAssigned(r.id))"
                :key="role.id"
                :label="`${role.roleName} (${role.roleCode})`"
                :value="role.id"
              />
            </el-select>
            <el-button type="primary" @click="handleAssignRole">分配</el-button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="roleDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="createDialogVisible"
      title="创建用户"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form :model="createForm" :rules="createRules" ref="createFormRef" label-width="90px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="createForm.username" />
        </el-form-item>
        <el-form-item label="姓名" prop="displayName">
          <el-input v-model="createForm.displayName" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="createForm.email" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="createForm.phone" />
        </el-form-item>
        <el-form-item label="租户">
          <el-input v-model="createForm.tenantId" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.users {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.users__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.users__header h3 {
  margin: 0;
}

.users__header p {
  margin: 4px 0 0;
  color: #86909c;
}

.users__search {
  margin-bottom: 16px;
}

.users__result {
  min-height: 220px;
}

.users__result-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.users__result-header strong {
  margin-right: 12px;
}

.users__result-actions {
  display: flex;
  gap: 8px;
}

.role-dialog {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.role-dialog__assigned h4,
.role-dialog__assign h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
}

.role-dialog__assigned {
  min-height: 80px;
}
</style>

