<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
} from 'element-plus'
import dayjs from 'dayjs'

import {
  createPermission,
  deletePermission,
  getPermissionList,
  getPermissionById,
  updatePermission,
} from '@/api/permissions'
import { resolveErrorMessage } from '@/utils/error-map'
import type {
  CreatePermissionPayload,
  PermissionVO,
  UpdatePermissionPayload,
} from '@/types/permission'

const loading = ref(false)
const permissionList = ref<PermissionVO[]>([])
const currentPermission = ref<PermissionVO | null>(null)
const resourceTypeFilter = ref('')

const createDialogVisible = ref(false)
const editDialogVisible = ref(false)
const detailDrawerVisible = ref(false)

const createFormRef = ref<FormInstance>()
const editFormRef = ref<FormInstance>()

const createForm = reactive<CreatePermissionPayload>({
  permissionCode: '',
  permissionName: '',
  resourceType: '',
  action: '',
  description: '',
})

const editForm = reactive<UpdatePermissionPayload>({
  permissionCode: '',
  permissionName: '',
  resourceType: '',
  action: '',
  description: '',
})

const createRules: FormRules<CreatePermissionPayload> = {
  permissionCode: [{ required: true, message: '请输入权限编码', trigger: 'blur' }],
  permissionName: [{ required: true, message: '请输入权限名称', trigger: 'blur' }],
  resourceType: [{ required: true, message: '请输入资源类型', trigger: 'blur' }],
  action: [{ required: true, message: '请输入操作', trigger: 'blur' }],
}

const editRules: FormRules<UpdatePermissionPayload> = {
  permissionCode: [{ required: true, message: '请输入权限编码', trigger: 'blur' }],
  permissionName: [{ required: true, message: '请输入权限名称', trigger: 'blur' }],
  resourceType: [{ required: true, message: '请输入资源类型', trigger: 'blur' }],
  action: [{ required: true, message: '请输入操作', trigger: 'blur' }],
}

const filteredList = computed(() => {
  if (!resourceTypeFilter.value) {
    return permissionList.value
  }
  return permissionList.value.filter(
    (p) => p.resourceType === resourceTypeFilter.value
  )
})

const resourceTypes = computed(() => {
  const types = new Set<string>()
  permissionList.value.forEach((p) => {
    if (p.resourceType) {
      types.add(p.resourceType)
    }
  })
  return Array.from(types).sort()
})

const fetchPermissionList = async () => {
  loading.value = true
  try {
    permissionList.value = await getPermissionList()
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  } finally {
    loading.value = false
  }
}

const resetCreateForm = () => {
  createForm.permissionCode = ''
  createForm.permissionName = ''
  createForm.resourceType = ''
  createForm.action = ''
  createForm.description = ''
}

const openCreateDialog = () => {
  resetCreateForm()
  createDialogVisible.value = true
}

const submitCreate = async () => {
  if (!createFormRef.value) return
  try {
    await createFormRef.value.validate()
    await createPermission(createForm)
    createDialogVisible.value = false
    ElMessage.success('创建成功')
    await fetchPermissionList()
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const openEditDialog = async (permission: PermissionVO) => {
  try {
    const detail = await getPermissionById(permission.id)
    editForm.permissionCode = detail.permissionCode
    editForm.permissionName = detail.permissionName
    editForm.resourceType = detail.resourceType
    editForm.action = detail.action
    editForm.description = detail.description || ''
    currentPermission.value = detail
    editDialogVisible.value = true
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const submitEdit = async () => {
  if (!editFormRef.value || !currentPermission.value) return
  try {
    await editFormRef.value.validate()
    await updatePermission(currentPermission.value.id, editForm)
    editDialogVisible.value = false
    ElMessage.success('更新成功')
    await fetchPermissionList()
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

const handleDelete = async (permission: PermissionVO) => {
  try {
    await ElMessageBox.confirm(
      `确认要删除权限 "${permission.permissionName}" 吗？`,
      '删除确认',
      {
        type: 'warning',
      }
    )
    await deletePermission(permission.id)
    ElMessage.success('删除成功')
    await fetchPermissionList()
  } catch (error: any) {
    if (error === 'cancel') return
    const code = error?.code ?? error?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, error?.message || '删除失败'))
  }
}

const openDetailDrawer = async (permission: PermissionVO) => {
  try {
    const detail = await getPermissionById(permission.id)
    currentPermission.value = detail
    detailDrawerVisible.value = true
  } catch (error) {
    const code = (error as any)?.code ?? (error as any)?.response?.data?.code
    ElMessage.error(resolveErrorMessage(code, (error as Error)?.message))
  }
}

onMounted(() => {
  fetchPermissionList()
})
</script>

<template>
  <div class="permissions">
    <el-card shadow="never">
      <template #header>
        <div class="permissions__header">
          <div>
            <h3>权限管理</h3>
            <p>管理系统权限，支持创建、编辑和删除</p>
          </div>
          <el-button type="primary" @click="openCreateDialog">创建权限</el-button>
        </div>
      </template>

      <div class="permissions__filter">
        <el-form :inline="true">
          <el-form-item label="资源类型">
            <el-select
              v-model="resourceTypeFilter"
              placeholder="全部"
              clearable
              style="width: 200px"
            >
              <el-option
                v-for="type in resourceTypes"
                :key="type"
                :label="type"
                :value="type"
              />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <el-table v-loading="loading" :data="filteredList" border stripe>
        <el-table-column prop="permissionCode" label="权限编码" width="200" />
        <el-table-column prop="permissionName" label="权限名称" width="180" />
        <el-table-column prop="resourceType" label="资源类型" width="120" />
        <el-table-column prop="action" label="操作" width="100" />
        <el-table-column prop="description" label="描述" show-overflow-tooltip />
        <el-table-column prop="createTime" label="创建时间" width="180">
          <template #default="{ row }">
            {{ dayjs(row.createTime).format('YYYY-MM-DD HH:mm:ss') }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="openDetailDrawer(row)">查看详情</el-button>
            <el-button size="small" type="primary" @click="openEditDialog(row)">
              编辑
            </el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 创建权限对话框 -->
    <el-dialog
      v-model="createDialogVisible"
      title="创建权限"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        :model="createForm"
        :rules="createRules"
        ref="createFormRef"
        label-width="100px"
      >
        <el-form-item label="权限编码" prop="permissionCode">
          <el-input v-model="createForm.permissionCode" placeholder="如：USER:DELETE" />
        </el-form-item>
        <el-form-item label="权限名称" prop="permissionName">
          <el-input v-model="createForm.permissionName" placeholder="如：删除用户" />
        </el-form-item>
        <el-form-item label="资源类型" prop="resourceType">
          <el-input v-model="createForm.resourceType" placeholder="如：USER" />
        </el-form-item>
        <el-form-item label="操作" prop="action">
          <el-input v-model="createForm.action" placeholder="如：DELETE" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="createForm.description"
            type="textarea"
            :rows="3"
            placeholder="权限描述"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">提交</el-button>
      </template>
    </el-dialog>

    <!-- 编辑权限对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      title="编辑权限"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="editForm" :rules="editRules" ref="editFormRef" label-width="100px">
        <el-form-item label="权限编码" prop="permissionCode">
          <el-input v-model="editForm.permissionCode" />
        </el-form-item>
        <el-form-item label="权限名称" prop="permissionName">
          <el-input v-model="editForm.permissionName" />
        </el-form-item>
        <el-form-item label="资源类型" prop="resourceType">
          <el-input v-model="editForm.resourceType" />
        </el-form-item>
        <el-form-item label="操作" prop="action">
          <el-input v-model="editForm.action" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editForm.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detailDrawerVisible" title="权限详情" size="500px">
      <el-descriptions v-if="currentPermission" :column="1" border>
        <el-descriptions-item label="权限ID">{{ currentPermission.id }}</el-descriptions-item>
        <el-descriptions-item label="权限编码">
          {{ currentPermission.permissionCode }}
        </el-descriptions-item>
        <el-descriptions-item label="权限名称">
          {{ currentPermission.permissionName }}
        </el-descriptions-item>
        <el-descriptions-item label="资源类型">
          {{ currentPermission.resourceType }}
        </el-descriptions-item>
        <el-descriptions-item label="操作">{{ currentPermission.action }}</el-descriptions-item>
        <el-descriptions-item label="描述">
          {{ currentPermission.description || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">
          {{ dayjs(currentPermission.createTime).format('YYYY-MM-DD HH:mm:ss') }}
        </el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </div>
</template>

<style scoped>
.permissions {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.permissions__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.permissions__header h3 {
  margin: 0;
}

.permissions__header p {
  margin: 4px 0 0;
  color: #86909c;
}

.permissions__filter {
  margin-bottom: 16px;
}
</style>

