<script setup>
import {computed} from 'vue'
import {t} from '../composables/useTheme.js'
import ThemeIcon from './ThemeIcon.vue'
const props=defineProps({label:String,value:Number,caption:String,gauge:Boolean})
const level=computed(()=>Number.isFinite(props.value)?Math.max(0,Math.min(100,props.value)):0)
</script>
<template>
  <div class="metric" :class="{hot:level>85}">
    <div class="metric-line">
      <span>{{label}} <em v-if="level>85"><ThemeIcon name="alert"/>{{t('高负载','High')}}</em></span>
      <b>{{Number.isFinite(value) ? value.toFixed(1)+'%' : '—'}}</b>
    </div>
    <div class="bar" aria-hidden="true">
      <svg v-if="gauge" viewBox="0 0 100 8" preserveAspectRatio="none">
        <path v-if="level>0" class="gauge-value" d="M0 4H100" stroke="currentColor" stroke-width="8" pathLength="100" :stroke-dasharray="level+' 100'"/>
      </svg>
      <span v-else :style="{width:level+'%'}"></span>
      <i v-if="level>85" :style="{width:level+'%'}"></i>
    </div>
    <small v-if="caption" class="muted">{{caption}}</small>
  </div>
</template>
