<script setup>
defineProps({name:{type:String,required:true}})
const paths = {
  server:'M3 4h18v6H3z M3 14h18v6H3z M7 7h1 M7 17h1',
  offline:'M4 4l16 16M9 3a9 9 0 0 1 12 12M15 21A9 9 0 0 1 3 9',
  online:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
  network:'M7 4v16m-4-4 4 4 4-4M17 20V4m-4 4 4-4 4 4',
  pulse:'M2 12h5l3-9 4 18 3-9h5',
  history:'M3 12a9 9 0 1 0 2-6L3 8m0-5v5h5M12 7v5l4 2',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8.5 12l2.5 2.5 5-5',
  download:'M12 3v13m-5-5 5 5 5-5M4 18v3h16v-3',
  upload:'M12 16V3M7 8l5-5 5 5M4 18v3h16v-3',
  sort:'M6 20V4L3 7m3-3 3 3m3 0h9m-9 5h7m-7 5h4',
  alert:'M12 3 2 21h20zM12 10v4m0 3v.2',
  sun:'M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9ZM12 2.5v2.2M12 19.3v2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M2.5 12h2.2M19.3 12h2.2M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6',
  moon:'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
}
</script>
<template>
  <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]"/>
  </svg>
</template>
