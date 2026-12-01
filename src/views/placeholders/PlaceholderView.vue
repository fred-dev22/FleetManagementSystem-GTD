<template>
  <div class="px-2 py-4">
    <ComingSoonView :title="(route.meta.title as string) ?? 'Module en développement'" />
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { ComingSoonView } from '../../components'

const route = useRoute()
</script>
