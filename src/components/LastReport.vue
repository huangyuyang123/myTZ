<script setup>
import {computed} from 'vue'
import {t} from '../composables/useTheme.js'
import ThemeIcon from './ThemeIcon.vue'
const props = defineProps({value:[Number,String,Boolean]})
const time = computed(()=>{
  const date = new Date(Number(props.value))
  if (typeof props.value==='boolean' || !(date.getTime()>0)) return '—'
  return date.toLocaleString(t('zh-CN','en-GB'), {month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
})
</script>
<template>
  <span class="last-report"><ThemeIcon name="history"/>{{t('上次上报','Last report')}} {{time}}</span>
</template>
