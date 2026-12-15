<script setup>
import lost from '../../assets/manga/lost.webp'
import {t} from '../composables/useTheme.js'
</script>
<template>
  <section class="panel empty not-found">
    <img data-optional class="sticker" :src="lost" width="138" height="118" alt="">
    <h1>404</h1>
    <p role="alert">{{t('找不到此页面','Page not found')}}</p>
    <RouterLink to="/" class="back-link">← {{t('全部服务器','All servers')}}</RouterLink>
  </section>
</template>
