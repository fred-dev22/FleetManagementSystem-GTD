<script setup lang="ts">
/**
 * Section de formulaire repliable (pattern frontdesk : Lead Card / Customer Card).
 * En-tête = chevron + titre + soulignage primaire. Une fois repliée, affiche des
 * petits récapitulatifs (chips) à droite. Le contenu (champs) est dans le slot
 * par défaut ; les récaps via la prop `recaps` ou le slot `#recap`.
 */
import { ref } from 'vue'
import { ChevronRight } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    title: string
    /** Valeurs récap affichées en chips quand la section est repliée (les valeurs nulles/vides sont ignorées) */
    recaps?: (string | number | null | undefined)[]
    /** Section ouverte par défaut */
    defaultOpen?: boolean
  }>(),
  { recaps: () => [], defaultOpen: true },
)

const open = ref(props.defaultOpen)
</script>

<template>
  <section class="mb-6">
    <button
      type="button"
      class="w-full flex items-center justify-between gap-4 mb-4 border-b-[3px] border-primary text-left cursor-pointer"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span class="flex items-center gap-2 min-w-0">
        <ChevronRight
          class="w-4 h-4 transition-transform text-muted-foreground shrink-0"
          :class="open ? 'rotate-90' : ''"
        />
        <h2 class="text-lg font-semibold text-card-foreground">{{ title }}</h2>
      </span>
      <span v-if="!open" class="flex items-center gap-2 flex-wrap justify-end text-sm shrink-0">
        <slot name="recap">
          <span
            v-for="(r, i) in recaps.filter(v => v !== '' && v != null)"
            :key="i"
            class="bg-muted text-muted-foreground py-1.5 px-3 rounded max-w-[220px] truncate"
          >{{ r }}</span>
        </slot>
      </span>
    </button>
    <transition name="section-expand">
      <div v-show="open">
        <slot />
      </div>
    </transition>
  </section>
</template>

<style scoped>
.section-expand-enter-active,
.section-expand-leave-active {
  transition: all 0.25s ease;
  overflow: hidden;
}
.section-expand-enter-from,
.section-expand-leave-to {
  opacity: 0;
  max-height: 0;
}
.section-expand-enter-to,
.section-expand-leave-from {
  max-height: 1000px;
}
</style>
