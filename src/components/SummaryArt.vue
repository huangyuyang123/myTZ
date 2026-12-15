<script setup>
import {computed} from 'vue'
import {bytes} from '../utils/metrics.js'
import {t} from '../composables/useTheme.js'
import stack from '../../assets/manga/servers.webp'
import plug from '../../assets/manga/plug.webp'
const props=defineProps({kind:String,rate:Number,speeds:{type:Array,default:()=>[]}})
const bars=computed(()=>props.speeds.filter(s=>s.value!==null).sort((a,b)=>a.value-b.value).slice(-12))
const peak=computed(()=>bars.value.at(-1)?.value || 1)
</script>
<template>
  <div class="summary-art" :class="'summary-art-'+kind" aria-hidden="true">
    <img v-if="kind==='servers' || kind==='offline'" :src="kind==='servers'?stack:plug" data-optional class="sticker" alt="" decoding="async" :width="kind==='servers'?244:230" :height="kind==='servers'?193:231">
    <svg v-else-if="kind==='online'" viewBox="-52 -52 104 104" class="saw-ring">
      <g fill="currentColor" stroke="currentColor" stroke-width="1.2">
        <path v-for="n in 32" :key="n" :transform="'rotate('+n*11.25+')'" d="M-6-42L-11-51Q-2-50 6-42Z"/>
        <circle r="44" fill="var(--panel)"/>
      </g>
      <circle r="37" fill="none" stroke="var(--track)" stroke-width="12"/>
      <circle v-if="rate>0" r="37" fill="none" stroke="currentColor" stroke-width="12" pathLength="100" :stroke-dasharray="rate+' 100'" transform="rotate(-90)"/>
      <text y="8" text-anchor="middle" class="ring-text" fill="currentColor">{{rate==null?'—':Math.round(rate)+'%'}}</text>
    </svg>
    <div v-else-if="kind==='network' && bars.length" class="network-distribution">
      <svg viewBox="0 0 96 63" fill="currentColor">
        <path d="M1 60H95V61H1Z M3 63H93V62Z M1 24L39 5L10 21L53 4L20 20L36 13L3 29L10 22Z"/>
        <rect v-for="(bar,i) in bars" :key="i" :x="94-(bars.length-i)*Math.min(14,90/bars.length)" :y="58-bar.value/peak*48" :width="Math.min(14,90/bars.length)*.72" :height="bar.value/peak*48"><title>{{bar.name}} · {{bytes(bar.value,'/s')}}</title></rect>
      </svg>
      <span>{{t('节点下载','Node download')}}</span>
    </div>
  </div>
</template>
