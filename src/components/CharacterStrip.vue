<script setup>
import {computed} from 'vue'
import {characterFor} from '../utils/characters.js'

const props = defineProps({base:String, id:[String,Number], detail:Boolean, priority:Boolean})
const portraits = import.meta.glob('../../assets/manga/*.webp', {eager:true, import:'default'})
const character = computed(()=>characterFor(props.base, props.id))
</script>

<template>
  <div class="character-strip" :data-character="character" :class="{'detail-portrait':detail}" aria-hidden="true">
    <img :key="character" data-optional :src="portraits['../../assets/manga/'+character+'.webp']" alt=""
      width="640" height="279" :loading="priority || detail ? 'eager' : 'lazy'" decoding="async">
    <span>{{character.toUpperCase()}}</span>
  </div>
</template>
