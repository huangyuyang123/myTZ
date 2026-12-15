<script setup>
import {t} from '../composables/useTheme.js'
</script>
<template>
  <section class="panel empty not-found">
    <svg class="hallway" viewBox="-240 -100 480 200" aria-hidden="true" fill="currentColor">
      <path d="M-240-100 0 0 240-100ZM-240 100 0 0 240 100Z"/>
      <g v-for="side in [-1,1]" :key="side" :transform="'scale('+side+' 1)'">
        <path d="M1 0L240 87 240 88ZM1 0L240-87 240-88Z"/>
        <g v-for="i in 6" :key="i" :transform="'scale('+Math.pow(.58,i-1)+')'">
          <path d="M144 58V-40L214-61V86ZM141 57V-43L219-67V89L216 87V-63L142-41Z" fill-rule="evenodd"/>
          <circle cx="154" cy="12" r="2.4" fill="var(--panel)"/>
          <path d="M143 60L210 89L118 74Z" opacity=".4"/>
        </g>
      </g>
      <path d="M-5-10H5V9H-5Z"/>
      <circle r=".9" cx="3" cy="0" fill="var(--panel)"/>
    </svg>
    <h1>404</h1>
    <p role="alert">{{t('找不到此页面','Page not found')}}</p>
    <RouterLink to="/" class="back-link">← {{t('全部服务器','All servers')}}</RouterLink>
  </section>
</template>
