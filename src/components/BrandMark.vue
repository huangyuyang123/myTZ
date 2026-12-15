<template>
  <svg viewBox="-20 -20 40 40" fill="currentColor" aria-hidden="true" class="brand-symbol">
    <path v-for="i in 12" :key="i" :transform="'rotate('+i*30+')'" d="M-6-12 -2-20 0-16 5-13 0-9Z"/>
    <circle r="15"/>
    <circle r="10.5" fill="var(--text)"/>
    <path d="M-9 0h5l2-6 4 12 2-6h5" stroke="var(--panel)" fill="none" stroke-width="2" stroke-linejoin="round"/>
  </svg>
</template>
