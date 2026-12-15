<script setup>
import {computed} from 'vue'
import {pageState,retrySite} from '../composables/useMonitor.js'
import {t,describeProblem} from '../composables/useTheme.js'
import ThemeIcon from './ThemeIcon.vue'

const props = defineProps({site:Object,dashboard:Boolean})
const failure = computed(()=>props.dashboard && props.site.error)
const notice = computed(()=>failure.value || (['blocked','exhausted','reconnecting','invalid-message'].includes(props.site.status) ? props.site.status : ''))
</script>
<template>
  <div v-if="notice" :role="failure?'alert':'status'" class="error-banner">
    <ThemeIcon name="alert"/>
    <span><strong>{{site.config?.site_title || site.base}}</strong> · {{describeProblem(notice)}}</span>
    <button v-if="failure" :disabled="site.retrying || pageState.loading" @click="retrySite(site)">
      {{site.retrying ? t('正在重试…','Retrying…') : t('重试','Retry')}}
    </button>
  </div>
</template>
