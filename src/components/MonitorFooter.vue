<script setup>
import {config} from '../composables/useTheme.js'
import running from '../../assets/manga/run.webp'
</script>
<template>
  <footer>
    <div class="cord" aria-hidden="true">
      <img data-optional class="sticker" :src="running" width="93" height="54" alt="" loading="lazy">
      <i></i>
      <svg viewBox="0 0 32 28" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M2 14L22 2Q29-1 29 6V22Q29 29 22 26Z M9 14L24 6V22Z"/>
      </svg>
    </div>
    <a href="https://github.com/huilang-me/CF-Server-Monitor/" target="_blank" rel="noopener">Powered by CF-Server-Monitor</a>
    <span v-if="config.version">v{{config.version}}</span>
    <b aria-hidden="true">END OF CH. {{$route.params.id ? '02' : '01'}}</b>
  </footer>
</template>
