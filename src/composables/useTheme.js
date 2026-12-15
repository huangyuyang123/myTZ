import { computed } from 'vue'
import { sites } from './useMonitor.js'
export const config = computed(() => sites.value[0]?.config || {})
export const language = computed(() => config.value.default_language === 'auto' || !config.value.default_language ? navigator.language.startsWith('zh') ? 'zh' : 'en' : config.value.default_language.startsWith('zh') ? 'zh' : 'en')
export const t = (zh, en) => language.value === 'zh' ? zh : en
export function describeProblem(code) {
  return ({
    network:t('网络连接失败，请检查网络和跨域设置。','Network unavailable. Check the connection and CORS or CSP settings.'),
    verification:t('访问验证失败，请重试。','Verification failed. Please try again.'),
    access:t('没有访问权限，请检查登录状态。','Access denied. Check your sign-in.'),
    missing:t('找不到请求的数据。','Requested data not found.'),
    blocked:t('浏览器阻止了实时连接，请检查 CSP 设置。','Live connection blocked. Check CSP settings.'),
    exhausted:t('重连已停止，请检查登录状态或刷新页面。','Live retries stopped. Check your sign-in or refresh.'),
    reconnecting:t('正在重连，当前展示上次数据。','Reconnecting. Showing the last report.'),
    'invalid-message':t('实时数据格式异常，已保留上次数据。','Invalid live data. Showing the last report.')
  })[code] || t('数据加载失败，请稍后重试。','Data unavailable. Please try again.')
}
export const defaults = {density:'comfortable', accent:'#f26b38', showCharts:true}
export const options = computed(() => ({...defaults, ...(config.value.theme_options && !Array.isArray(config.value.theme_options) ? config.value.theme_options : {})}))
const initialTitle = document.title
const initialBackground = document.querySelector('meta[name="backgroundImage"]')?.content
let injected = false
export function applyAppearance() {
  const c = config.value
  document.title = c.site_title || initialTitle || 'myTZ'
  document.documentElement.lang = language.value
  document.documentElement.dataset.theme = ['light','dark'].includes(c.preferred_theme) ? c.preferred_theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  const accent = /^#[0-9a-f]{6}$/i.test(options.value.accent) ? options.value.accent : defaults.accent
  document.documentElement.style.setProperty('--accent', accent)
  const rgb=accent.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  const luminance=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
  document.documentElement.style.setProperty('--accent-ink',luminance>.179?'#000000':'#ffffff')
  document.documentElement.dataset.density = options.value.density === 'compact' ? 'compact' : 'comfortable'
  const background = c.background_image || c.site_background || initialBackground
  document.body.style.removeProperty('--site-background')
  if (background) {
    try {
      const u = new URL(background, location.origin)
      if (['https:', 'http:'].includes(u.protocol) && !u.username && !u.password) {
        document.body.style.setProperty('--site-background', 'url(' + JSON.stringify(u.href) + ')')
      }
    } catch { /* Keep the default paper if the optional background is invalid. */ }
  }
  if (!injected && sites.value[0]?.config) {
    injected = true
    // These snippets are explicitly trusted administrator appearance configuration.
    for (const [parent, html] of [[document.head, c.custom_head || c.custom_html_head]]) {
      if (!html) continue
      const template = document.createElement('template'); template.innerHTML = html
      for (const node of [...template.content.childNodes]) {
        if (node.nodeName === 'SCRIPT') {
          const script = document.createElement('script')
          for (const a of node.attributes) script.setAttribute(a.name,a.value)
          script.textContent = node.textContent; parent.append(script)
        } else parent.append(node)
      }
    }
    if (c.custom_script || c.custom_js) {
      const script = document.createElement('script'); script.textContent = c.custom_script || c.custom_js; document.body.append(script)
    }
  }
}
