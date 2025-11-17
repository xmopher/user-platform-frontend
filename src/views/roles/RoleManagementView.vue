<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
} from 'element-plus'
import dayjs from 'dayjs'

import {
  createRole,
  deleteRole,
  getRoleList,
  getRoleById,
  updateRole,
  getRolePermissions,
  assignPermissionToRole,
  removePermissionFromRole,
} from '@/api/roles'
import { getPermissionList } from '@/api/permissions'
import { resolveErrorMessage } from '@/utils/error-map'
import type { CreateRolePayload, RoleVO, UpdateRolePayload } from '@/types/role'
import type { PermissionVO } from '@/types/permission'
import { useAuthStore } from '@/stores'

const authStore = useAuthStore()

const loading = ref(false)
const roleList = ref<RoleVO[]>([])
const currentRole = ref<RoleVO | null>(null)
const rolePermissions = ref<string[]>([])
const allPermissions = ref<PermissionVO[]>([])

const createDialogVisible = ref(false)
const editDialogVisible = ref(false)
const permissionDialogVisible = ref(false)
const detailDrawerVisible = ref(false)

const createFormRef = ref<FormInstance>()
const editFormRef = ref<FormInstance>()

const createForm = reactive<CreateRolePayload>({
  roleCode: '',
  roleName: '',
  description: '',
  tenantId: authStore.tenantId || '',
})

const editForm = reactive<UpdateRolePayload>({
  roleCode: '',
  roleName: '',
  description: '',
  tenantId: '',
})

const createRules: FormRules<CreateRolePayload> = {
  roleCode: [{ required: true, message: '请输入角色编码', trigger: 'blur' }],
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
}

const editRules: FormRules<UpdateRolePayload> = {
  roleCode: [{ required: true, message: '请输入角色编码', trigger: 'blur' }],
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
}

const fetchRoleList = async () => {
  loading.value = true
  try {
    roleList.value = await getRoleList(authStore.tenantId || undefined)
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  } finally {
    loading.value = false
  }
}

const resetCreateForm = () => {
  createForm.roleCode = ''
  createForm.roleName = ''
  createForm.description = ''
  createForm.tenantId = authStore.tenantId || ''
}

const openCreateDialog = () => {
  resetCreateForm()
  createDialogVisible.value = true
}

const submitCreate = async () => {
  if (!createFormRef.value) return
  try {
    await createFormRef.value.validate()
    await createRole(createForm)
    createDialogVisible.value = false
    ElMessage.success('创建成功')
    await fetchRoleList()
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const openEditDialog = async (role: RoleVO) => {
  try {
    const detail = await getRoleById(role.id)
    editForm.roleCode = detail.roleCode
    editForm.roleName = detail.roleName
    editForm.description = detail.description || ''
    editForm.tenantId = detail.tenantId || ''
    currentRole.value = detail
    editDialogVisible.value = true
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const submitEdit = async () => {
  if (!editFormRef.value || !currentRole.value) return
  try {
    await editFormRef.value.validate()
    await updateRole(currentRole.value.id, editForm)
    editDialogVisible.value = false
    ElMessage.success('更新成功')
    await fetchRoleList()
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const handleDelete = async (role: RoleVO) => {
  try {
    await ElMessageBox.confirm(`确认要删除角色 "${role.roleName}" 吗？`, '删除确认', {
      type: 'warning',
    })
    await deleteRole(role.id)
    ElMessage.success('删除成功')
    await fetchRoleList()
  } catch (error: any) {
    if (error === 'cancel') return
    const code = error?.code ?? error?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, error?.message || '删除失败'))
  }
}

const openPermissionDialog = async (role: RoleVO) => {
  currentRole.value = role
  permissionDialogVisible.value = true
  await Promise.all([fetchRolePermissions(role.id), fetchAllPermissions()])
}

const fetchRolePermissions = async (roleId: string) => {
  try {
    rolePermissions.value = await getRolePermissions(roleId)
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const fetchAllPermissions = async () => {
  try {
    allPermissions.value = await getPermissionList()
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const handleAssignPermission = async (permissionId: string) => {
  if (!currentRole.value) return
  try {
    await assignPermissionToRole({
      roleId: currentRole.value.id,
      permissionId,
    })
    ElMessage.success('分配成功')
    await fetchRolePermissions(currentRole.value.id)
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const handleRemovePermission = async (permissionId: string) => {
  if (!currentRole.value) return
  try {
    await ElMessageBox.confirm('确认要移除该权限吗？', '操作确认', {
      type: 'warning',
    })
    await removePermissionFromRole(currentRole.value.id, permissionId)
    ElMessage.success('移除成功')
    await fetchRolePermissions(currentRole.value.id)
  } catch (error: any) {
    if (error === 'cancel') return
    const code = error?.code ?? error?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, error?.message || '移除失败'))
  }
}

const openDetailDrawer = async (role: RoleVO) => {
  try {
    const detail = await getRoleById(role.id)
    currentRole.value = detail
    detailDrawerVisible.value = true
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const isPermissionAssigned = (permissionId: string) => {
  return rolePermissions.value.includes(permissionId)
}

onMounted(() => {
  fetchRoleList()
})
</script>

<template>
  <div class="roles">
    <el-card shadow="never">
      <template #header>
        <div class="roles__header">
          <div>
            <h3>角色管理</h3>
            <p>管理系统角色，支持创建、编辑、删除和权限分配</p>
          </div>
          <el-button type="primary" @click="openCreateDialog">创建角色</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="roleList" border stripe>
        <el-table-column prop="roleCode" label="角色编码" width="180" />
        <el-table-column prop="roleName" label="角色名称" width="150" />
        <el-table-column prop="description" label="描述" show-overflow-tooltip />
        <el-table-column prop="tenantId" label="租户" width="120" />
        <el-table-column prop="createTime" label="创建时间" width="180">
          <template #default="{ row }">
            {{ dayjs(row.createTime).format('YYYY-MM-DD HH:mm:ss') }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="openDetailDrawer(row)">查看详情</el-button>
            <el-button size="small" type="primary" @click="openEditDialog(row)">
              编辑
            </el-button>
            <el-button size="small" type="success" @click="openPermissionDialog(row)">
              分配权限
            </el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 创建角色对话框 -->
    <el-dialog
      v-model="createDialogVisible"
      title="创建角色"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="createForm" :rules="createRules" ref="createFormRef" label-width="100px">
        <el-form-item label="角色编码" prop="roleCode">
          <el-input v-model="createForm.roleCode" placeholder="如：ADMIN" />
        </el-form-item>
        <el-form-item label="角色名称" prop="roleName">
          <el-input v-model="createForm.roleName" placeholder="如：管理员" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="createForm.description"
            type="textarea"
            :rows="3"
            placeholder="角色描述"
          />
        </el-form-item>
        <el-form-item label="租户">
          <el-input v-model="createForm.tenantId" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">提交</el-button>
      </template>
    </el-dialog>

    <!-- 编辑角色对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      title="编辑角色"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="editForm" :rules="editRules" ref="editFormRef" label-width="100px">
        <el-form-item label="角色编码" prop="roleCode">
          <el-input v-model="editForm.roleCode" />
        </el-form-item>
        <el-form-item label="角色名称" prop="roleName">
          <el-input v-model="editForm.roleName" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editForm.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="租户">
          <el-input v-model="editForm.tenantId" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 分配权限对话框 -->
    <el-dialog
      v-model="permissionDialogVisible"
      :title="`为角色「${currentRole?.roleName}」分配权限`"
      width="700px"
      :close-on-click-modal="false"
    >
      <div class="permission-dialog">
        <div class="permission-dialog__assigned">
          <h4>已分配权限</h4>
          <el-tag
            v-for="permId in rolePermissions"
            :key="permId"
            closable
            @close="handleRemovePermission(permId)"
            style="margin: 4px"
          >
            {{ allPermissions.find((p) => p.id === permId)?.permissionName || permId }}
          </el-tag>
          <el-empty v-if="rolePermissions.length === 0" description="暂无已分配权限" />
        </div>
        <el-divider />
        <div class="permission-dialog__available">
          <h4>可用权限</h4>
          <el-table :data="allPermissions" max-height="300" border>
            <el-table-column prop="permissionCode" label="权限编码" width="180" />
            <el-table-column prop="permissionName" label="权限名称" width="150" />
            <el-table-column prop="resourceType" label="资源类型" width="120" />
            <el-table-column prop="action" label="操作" width="100" />
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button
                  v-if="!isPermissionAssigned(row.id)"
                  size="small"
                  type="primary"
                  @click="handleAssignPermission(row.id)"
                >
                  分配
                </el-button>
                <el-tag v-else type="success">已分配</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="permissionDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detailDrawerVisible" title="角色详情" size="500px">
      <el-descriptions v-if="currentRole" :column="1" border>
        <el-descriptions-item label="角色ID">{{ currentRole.id }}</el-descriptions-item>
        <el-descriptions-item label="角色编码">{{ currentRole.roleCode }}</el-descriptions-item>
        <el-descriptions-item label="角色名称">{{ currentRole.roleName }}</el-descriptions-item>
        <el-descriptions-item label="描述">{{ currentRole.description || '-' }}</el-descriptions-item>
        <el-descriptions-item label="租户">{{ currentRole.tenantId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">
          {{ dayjs(currentRole.createTime).format('YYYY-MM-DD HH:mm:ss') }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentRole.updateTime" label="更新时间">
          {{ dayjs(currentRole.updateTime).format('YYYY-MM-DD HH:mm:ss') }}
        </el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </div>
</template>

<style scoped>
.roles {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.roles__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.roles__header h3 {
  margin: 0;
}

.roles__header p {
  margin: 4px 0 0;
  color: #86909c;
}

.permission-dialog {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.permission-dialog__assigned h4,
.permission-dialog__available h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
}

.permission-dialog__assigned {
  min-height: 80px;
}
</style>

