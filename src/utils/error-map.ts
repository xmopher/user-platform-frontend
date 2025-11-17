const ERROR_MESSAGE_MAP: Record<string, string> = {
  '000002': '请求参数有误，请检查输入',
  '000003': '资源不存在',
  '010001': '用户不存在或已删除',
  '010002': '用户名已存在',
  '020001': '认证失败，请检查账号或密码',
  '020003': '登录状态已失效，请重新登录',
  '020004': '会话已过期，请重新登录',
  '020006': '刷新令牌已过期，请重新登录',
  '030002': '角色不存在',
  '030003': '权限不存在',
  '030004': '角色已存在',
  '030005': '权限已存在',
}

export const resolveErrorMessage = (code?: string, fallback?: string) => {
  if (!code) {
    return fallback ?? '操作失败，请稍后再试'
  }

  return ERROR_MESSAGE_MAP[code] ?? fallback ?? '操作失败，请稍后再试'
}

export const extractValidationMessages = (details?: Record<string, string[]>) => {
  if (!details) return []

  return Object.entries(details).flatMap(([field, messages]) =>
    messages.map((msg) => `${field}: ${msg}`)
  )
}

