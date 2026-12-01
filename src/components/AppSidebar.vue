<template>
  <aside
    v-if="currentMenu && currentMenu.groups.length"
    ref="asideEl"
    class="hidden md:block w-60 shrink-0 bg-card border-r border-border overflow-y-auto py-2"
    @scroll.passive="rememberScroll"
  >
    <section v-for="section in sections" :key="section.id" class="mb-1.5">
      <button
        type="button"
        class="w-full flex items-center justify-between px-5 pt-2.5 pb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground hover:text-card-foreground cursor-pointer"
        :aria-expanded="isOpen(section.id)"
        :title="isOpen(section.id) ? 'Replier la section' : 'Déplier la section'"
        @click="toggle(section.id)"
      >
        <span class="text-left">{{ section.group.label }}</span>
        <ChevronDown
          class="w-3.5 h-3.5 shrink-0 transition-transform"
          :class="isOpen(section.id) ? '' : '-rotate-90'"
        />
      </button>
      <nav v-show="isOpen(section.id)" class="px-2 space-y-0.5">
        <template v-for="item in section.group.items" :key="item.label">
          <RouterLink
            v-if="isAvailable(item)"
            :to="item.to"
            :data-active="isItemActive(currentMenu, item)"
            class="flex items-center gap-2.5 px-3 py-1.5 text-sm rounded border-l-2 transition-colors"
            :class="
              isItemActive(currentMenu, item)
                ? 'border-primary bg-primary/10 text-primary font-medium'
                : 'border-transparent text-card-foreground hover:bg-accent'
            "
          >
            <component :is="item.icon" class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span class="truncate flex-1">{{ item.label }}</span>
            <span
              v-if="item.badge && item.badge > 0"
              :class="[
                'text-[10px] font-bold px-1.5 py-px rounded-full text-white',
                item.badgeOrange ? 'bg-orange-500' : 'bg-primary',
              ]"
            >{{ item.badge }}</span>
          </RouterLink>
          <div
            v-else
            class="flex items-center gap-2.5 px-3 py-1.5 text-sm rounded border-l-2 border-transparent text-card-foreground opacity-40 cursor-not-allowed"
            title="Écran non installé"
          >
            <component :is="item.icon" class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span class="truncate">{{ item.label }}</span>
          </div>
        </template>
      </nav>
    </section>
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronDown } from 'lucide-vue-next'
import { useNavLayout } from '../composables/useNavLayout'

const COLLAPSED_STORAGE_KEY = 'gtd:nav-collapsed-sections'

function readChoices(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(COLLAPSED_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, boolean>)
      : {}
  } catch {
    return {}
  }
}

/* Choix de l'utilisateur conservés hors du composant : un clic ne ramène pas le menu en haut. */
let savedScroll = 0
const choices = ref<Record<string, boolean>>(readChoices())

function writeChoices(): void {
  try { localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(choices.value)) } catch { /* sans stockage */ }
}

const route = useRoute()
const { currentMenu, isAvailable, isItemActive } = useNavLayout()
const asideEl = ref<HTMLElement | null>(null)

const sections = computed(() => {
  const menu = currentMenu.value
  if (!menu) return []
  return menu.groups.map((group) => ({
    group,
    id: `${menu.key}:${group.label}`,
    hasActive: group.items.some((item) => isItemActive(menu, item)),
  }))
})

function isOpen(id: string): boolean {
  return choices.value[id] ?? true
}

function toggle(id: string): void {
  choices.value = { ...choices.value, [id]: !isOpen(id) }
  writeChoices()
}

/** Arriver sur un écran déplie sa section : l'entrée active n'est jamais cachée. */
function openActiveSection(): void {
  const active = sections.value.find((s) => s.hasActive)
  if (active && !isOpen(active.id)) {
    choices.value = { ...choices.value, [active.id]: true }
    writeChoices()
  }
}

function keepActiveInView(): void {
  const el = asideEl.value
  if (!el) return
  const active = el.querySelector<HTMLElement>('[data-active="true"]')
  if (!active) return
  const box = el.getBoundingClientRect()
  const item = active.getBoundingClientRect()
  if (item.top < box.top || item.bottom > box.bottom) active.scrollIntoView({ block: 'nearest' })
}

onMounted(() => {
  openActiveSection()
  void nextTick(() => {
    if (asideEl.value) asideEl.value.scrollTop = savedScroll
    keepActiveInView()
  })
})

watch(() => route.path, openActiveSection)

function rememberScroll(): void {
  if (asideEl.value) savedScroll = asideEl.value.scrollTop
}
</script>
