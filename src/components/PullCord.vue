<script setup>
import sleeping from '../../assets/manga/sleep.webp'
import standing from '../../assets/manga/run.webp'

defineProps({broken:Boolean})
</script>
<template>
  <div class="cord" :class="{'cord-broken':broken}" aria-hidden="true">
    <img data-optional class="sticker" :src="broken?sleeping:standing"
      :width="broken?290:196" :height="broken?133:116" alt="" loading="lazy">
    <svg class="pull-line" viewBox="0 0 300 22" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.5">
      <path v-if="broken" d="M0 13 Q26 9 48 14T92 12l9 -3 -1 4 9 -2M148 17l8 -5 -1 4 8 -3Q189 10 210 14T252 14T300 16"/>
      <path v-else d="M0 12C23 14 29 5 52 11S95 18 121 12S147 12 164 14S199 6 223 13S256 10 274 13Q287 15 300 12"/>
    </svg>
    <svg class="cord-door" viewBox="0 0 66 104" fill="currentColor">
      <path d="M6 100V4h54v96h-3V7H9v93Z M11 9H55V100H11Z M1 100H65v1H1Z"/>
      <circle cx="47" cy="56" r="3.2" fill="var(--panel)"/>
      <path d="M47 61V68" stroke="var(--panel)" stroke-width="2"/>
      <path v-if="broken" d="M3 69V36L0 49M61 77V20l4 42M7 3L38 1H6M3 94v-9H1M63 13l1-6 2 3M6 102h51l-36 2"/>
    </svg>
  </div>
</template>
