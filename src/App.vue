<script setup>
import {computed,watchEffect,onMounted,onBeforeUnmount,ref} from 'vue'
import {bootstrap,sites,pageState,continueLive,problem} from './composables/useMonitor.js'
import {applyAppearance,config,resolvedTheme,syncStoredTheme,syncSystemTheme,t,toggleTheme,describeProblem} from './composables/useTheme.js'
import {adminUrl} from './utils/config.js'
import BrandMark from './components/BrandMark.vue'
import ThemeIcon from './components/ThemeIcon.vue'
import {challengeState} from './composables/challenge.js'
import MonitorFooter from './components/MonitorFooter.vue'
import TurnstileGate from './components/TurnstileGate.vue'
const fatal=ref('')
const themeLabel=computed(()=>resolvedTheme.value==='dark'?t('切换为浅色主题','Switch to light theme'):t('切换为深色主题','Switch to dark theme'))
watchEffect(applyAppearance)
const media=matchMedia('(prefers-color-scheme: dark)')
onMounted(()=>{bootstrap().catch(e=>fatal.value=problem(e));media.addEventListener('change',syncSystemTheme);window.addEventListener('storage',syncStoredTheme)})
onBeforeUnmount(()=>{media.removeEventListener('change',syncSystemTheme);window.removeEventListener('storage',syncStoredTheme)})
</script>
<template>
  <div class="app-shell" :inert="!!challengeState">
    <header class="topbar">
      <RouterLink to="/" class="brand">
        <BrandMark/>
        <span>{{config.site_title || 'myTZ'}}</span>
      </RouterLink>
      <nav :aria-label="t('站点导航','Site navigation')">
        <button type="button" class="theme-toggle" @click="toggleTheme" :aria-label="themeLabel" :title="themeLabel"><ThemeIcon :name="resolvedTheme==='dark'?'sun':'moon'"/></button>
        <a class="admin-link" :href="sites[0]?adminUrl(sites[0].base):'/admin#/admin'" :aria-label="t('管理','Admin')" :title="t('管理','Admin')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 3-.6 2.3-1.6.9-2.3-.6-2.5 4.3 1.7 1.7v1.8l-1.7 1.7L5 19.4l2.3-.6 1.6.9.6 2.3h5l.6-2.3 1.6-.9 2.3.6 2.5-4.3-1.7-1.7v-1.8l1.7-1.7L19 5.6l-2.3.6-1.6-.9L14.5 3Z"/><circle cx="12" cy="12.5" r="3"/></svg></a>
      </nav>
    </header>
    <main>
      <div v-if="fatal || pageState.error" role="alert" class="error-banner"><ThemeIcon name="alert"/><span>{{describeProblem(fatal || pageState.error)}}</span></div>
      <div v-if="pageState.paused" role="status" class="pause-banner">
        <div><b>{{t('实时订阅已暂停','Live subscription paused')}}</b>
          <p v-if="sites.length>1">{{sites.filter(s=>s.paused && ($route.params.id==null || s.index===Number($route.query.site||0))).map(s=>s.config?.site_title || s.base).join(' · ')}}</p>
          <p>{{t('已达到后台设置的订阅时长。保留最后一次数据，继续需由你确认。','The configured session limit was reached. Choose Continue to resume live updates.')}}</p></div>
        <button @click="continueLive">{{t('继续实时更新','Continue live updates')}}</button>
      </div>
      <RouterView :key="$route.fullPath"/>
    </main>
    <MonitorFooter/>
  </div>
  <TurnstileGate/>
</template>
