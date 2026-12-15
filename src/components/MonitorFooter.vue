<script setup>
import {config} from '../composables/useTheme.js'
import PullCord from './PullCord.vue'
</script>
<template>
  <footer>
    <PullCord/>
    <a href="https://github.com/huilang-me/CF-Server-Monitor/" target="_blank" rel="noopener">Powered by CF-Server-Monitor</a>
    <span v-if="config.version">v{{config.version}}</span>
    <b aria-hidden="true">END OF CHAPTER</b>
  </footer>
</template>
