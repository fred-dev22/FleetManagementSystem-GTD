<template>
  <div class="flex flex-col items-center justify-center min-h-[400px] text-center text-muted-foreground">
    <Wrench class="w-12 h-12 mb-4 text-border" />
    <h2 class="text-xl font-semibold text-card-foreground mb-2">{{ title }}</h2>
    <p class="text-sm mb-1">Ce module est en cours de développement.</p>
    <p class="text-sm">Il sera disponible prochainement.</p>
  </div>
</template>

<script setup lang="ts">
import { Wrench } from 'lucide-vue-next'
defineProps<{ title: string }>()
</script>
