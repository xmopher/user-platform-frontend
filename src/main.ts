import { createApp } from 'vue'

import ElementPlus from 'element-plus'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import 'element-plus/dist/index.css'
import './style.css'

import App from './App.vue'
import { setupHttpInterceptors } from './api/setupInterceptors'
import router from './router'
import { pinia } from './stores'

const app = createApp(App)

app.use(pinia)
setupHttpInterceptors()
app.use(router)
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')
