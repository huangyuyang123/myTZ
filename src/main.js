import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.js'
import './chainsaw.css'
const app = createApp(App)
function showFailure() {
  if (document.querySelector('.fatal-error')) return
  const node = document.createElement('div')
  node.className = 'fatal-error'
  node.setAttribute('role','alert')
  node.textContent = document.documentElement.lang.startsWith('zh')
    ? '页面加载失败，请检查网络后刷新。' : 'Page could not load. Check your connection and refresh.'
  document.body.append(node)
}
app.config.errorHandler = showFailure
window.addEventListener('error', event => {
  const target = event.target
  if (target === window || target?.dataset?.cfsmRetryable === 'turnstile') return
  if (target instanceof HTMLImageElement && target.hasAttribute('data-optional')) {
    target.hidden = true
    return
  }
  // Browser errors and resource URLs may contain credentials.
  showFailure()
}, true)
app.use(router).mount('#app')
