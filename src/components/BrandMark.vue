<template>
  <svg viewBox="-20 -20 76 40" fill="currentColor" aria-hidden="true" class="brand-symbol">
    <path v-for="i in 12" :key="i" :transform="'rotate('+i*30+')'" d="M-6-12 -2-20 0-16 5-13 0-9Z"/>
    <circle r="15"/>
    <path d="M10 0h13l3-7 5 16 5-23 6 25 4-11h10" fill="none" stroke="currentColor" stroke-width="2.7"/>
    <path d="M-14 0h6l2-5 3 10 4-14 4 18 3-9h7" stroke="var(--panel)" fill="none" stroke-width="2" stroke-linejoin="round"/>
  </svg>
</template>
