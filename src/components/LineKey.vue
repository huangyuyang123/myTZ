<script setup>
import {lineStyles} from '../utils/series.js'
defineProps({index:Number})
</script>
<template>
  <i aria-hidden="true" class="line-key" :data-line="index" :style="{maskImage:lineStyles[index].mask}"></i>
</template>
