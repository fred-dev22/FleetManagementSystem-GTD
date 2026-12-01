<template>
  <!-- Mode « barre latérale » (écrans larges) : barre de modules à pastilles -->
  <header
    v-if="mode === 'sidebar'"
    class="hidden md:block bg-card border-b border-border shadow-xs shrink-0 z-30 relative"
  >
    <div class="flex items-center gap-6 px-4 py-2">
      <div class="inline-flex items-center gap-2 shrink-0">
        <img src="@/assets/logo-gtd.png" class="h-7 w-auto object-contain" alt="GTD" />
        <span class="pt-1 text-base font-semibold text-card-foreground whitespace-nowrap">{{ t('nav.company') }}</span>
      </div>
      <div class="h-4 w-px bg-border"></div>
      <nav class="flex items-center gap-1 overflow-x-auto min-w-0">
        <button
          v-for="menu in modules"
          :key="menu.key"
          type="button"
          class="cursor-pointer px-3 py-2 text-sm whitespace-nowrap rounded transition-colors"
          :class="
            isMenuActive(menu)
              ? 'bg-primary/10 text-primary font-semibold'
              : 'text-muted-foreground hover:bg-accent hover:text-card-foreground'
          "
          @click="pickMenu(menu)"
        >
          {{ menu.label }}
        </button>
      </nav>
      <span class="ml-auto text-sm font-medium text-primary whitespace-nowrap hidden lg:inline">{{ contextLabel }}</span>
    </div>
  </header>

  <!-- Mode « barre du haut » : onglets de modules avec menus déroulants -->
  <header
    :class="['shadow-xs shrink-0 z-30 relative', mode === 'sidebar' ? 'md:hidden' : '']"
  >
    <div class="bg-white border-b border-gray-200 px-0 sm:px-2 md:px-4 lg:px-14 xl:px-16">
      <div class="flex items-center px-4 py-2">
        <div class="flex items-center gap-8 flex-1 min-w-0">
          <div class="inline-flex items-center gap-2 shrink-0">
            <img src="@/assets/logo-gtd.png" class="h-7 w-auto object-contain" alt="GTD" />
            <span class="hidden sm:inline pt-1 text-base font-semibold text-gray-900 whitespace-nowrap">{{ t('nav.company') }}</span>
          </div>

          <div class="h-4 w-px bg-gray-200"></div>

          <nav class="nav-scroll-area flex items-center gap-0 overflow-x-auto overflow-y-visible flex-1 min-w-0">
            <div v-for="(menu, index) in modules" :key="menu.key" class="nav-menu-item relative">
              <button
                type="button"
                :class="[
                  'nav-top-link px-3 py-2 text-sm rounded flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer',
                  openMenuIndex === index ? 'bg-gray-100 text-gray-900' : 'text-gray-700 hover:bg-gray-100',
                  isMenuActive(menu) ? 'nav-top-link--active' : '',
                ]"
                :ref="(el) => setTriggerEl(index, el as HTMLElement | null)"
                :aria-expanded="openMenuIndex === index"
                aria-haspopup="menu"
                @click.stop="toggleMenu(index)"
                @mouseenter="hoverMenu(index)"
              >
                {{ menu.label }}
                <ChevronDown
                  :class="[
                    'w-3 h-3 transition-transform',
                    openMenuIndex === index ? 'text-gray-600 rotate-180' : 'text-gray-400',
                  ]"
                />
              </button>

              <teleport to="body">
                <transition name="dropdown-fade">
                  <div
                    v-if="openMenuIndex === index"
                    :ref="(el) => (panelEl = el as HTMLElement | null)"
                    class="fixed mt-0.5 z-9999"
                    :style="{
                      left: `${pos.left}px`,
                      top: `${pos.top}px`,
                      width: `${pos.width}px`,
                      maxWidth: 'calc(100vw - 16px)',
                    }"
                  >
                    <div
                      class="bg-white rounded-b-md border border-gray-200 shadow-lg py-2 grid gap-0 max-h-[75vh] overflow-y-auto"
                      :style="{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }"
                    >
                      <section v-for="group in menu.groups" :key="group.label" class="min-w-0 pb-1">
                        <p class="px-4 pt-2 pb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground truncate">
                          {{ group.label }}
                        </p>
                        <template v-for="item in group.items" :key="item.label">
                          <RouterLink
                            v-if="isAvailable(item)"
                            :to="item.to"
                            :class="[
                              'block min-w-0 px-4 py-1.5 text-sm text-gray-700 hover:bg-primary hover:text-white transition-colors whitespace-nowrap truncate',
                              isItemActive(menu, item) ? 'nav-sub-link--active' : '',
                            ]"
                            @click="onItemClick(menu)"
                          >
                            {{ item.label }}
                          </RouterLink>
                          <span
                            v-else
                            class="block px-4 py-1.5 text-sm text-gray-700 opacity-40 cursor-not-allowed whitespace-nowrap truncate"
                            title="Écran non installé"
                          >{{ item.label }}</span>
                        </template>
                      </section>
                    </div>
                  </div>
                </transition>
              </teleport>
            </div>
          </nav>
        </div>

        <div class="flex items-center gap-2 ml-4 shrink-0">
          <span class="hidden md:inline text-sm font-medium text-primary whitespace-nowrap">{{ contextLabel }}</span>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ChevronDown } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useNavigationStore } from '../stores/navigation'
import { useNavLayout, type NavModule } from '../composables/useNavLayout'

const route = useRoute()
const auth = useAuthStore()
const navStore = useNavigationStore()
const { t } = useI18n()
const { mode, modules, isAvailable, isItemActive, isMenuActive, pickMenu } = useNavLayout()

const contextLabel = computed(() => {
  if (auth.role === 'admin')       return 'ADMINISTRATEUR · GTD'
  if (auth.role === 'rh')          return 'RH · GTD'
  if (auth.role === 'operations')  return 'GESTIONNAIRE OPS · GTD'
  if (auth.role === 'maintenance') return 'MAINTENANCE · GTD'
  if (auth.role === 'chauffeur')   return 'CHAUFFEUR · GTD'
  return 'GTD FLEET'
})

/* ── Menus déroulants ─────────────────────────────────────── */
const openMenuIndex = ref<number | null>(null)
const triggerEls = ref<Array<HTMLElement | null>>([])
const panelEl = ref<HTMLElement | null>(null)
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1024)
const pos = ref({ left: 0, top: 0, width: 660 })
const cols = ref(3)

const GUTTER = 8
const COL_WIDTH = 210

function setTriggerEl(i: number, el: HTMLElement | null) { triggerEls.value[i] = el }

function updatePosition() {
  const idx = openMenuIndex.value
  if (idx == null) return
  const trigger = triggerEls.value[idx]
  if (!trigger) return
  const rect = trigger.getBoundingClientRect()
  const maxWidth = Math.max(280, viewportWidth.value - GUTTER * 2)
  const groupCount = modules.value[idx]?.groups.length ?? 3
  const wanted = groupCount > 1 ? Math.min(4, groupCount) : 1
  const c = Math.max(1, Math.min(wanted, Math.floor(maxWidth / COL_WIDTH)))
  cols.value = c
  const width = Math.min(maxWidth, Math.max(Math.round(rect.width), c * COL_WIDTH))
  const maxLeft = viewportWidth.value - width - GUTTER
  const left = Math.min(Math.max(Math.round(rect.left), GUTTER), Math.max(GUTTER, Math.round(maxLeft)))
  pos.value = { left, top: Math.round(rect.bottom + 2), width }
}

function toggleMenu(i: number) { openMenuIndex.value = openMenuIndex.value === i ? null : i }
function closeMenu() { openMenuIndex.value = null }
function hoverMenu(i: number) {
  if (openMenuIndex.value === null || openMenuIndex.value === i) return
  openMenuIndex.value = i
}
function onItemClick(menu: NavModule) {
  navStore.setModule(menu.key)
  closeMenu()
}

function onDocumentClick(e: MouseEvent) {
  if (openMenuIndex.value === null) return
  const target = e.target as HTMLElement
  if (target.closest('.nav-menu-item')) return
  if (panelEl.value?.contains(target)) return
  closeMenu()
}
function onKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  const idx = openMenuIndex.value
  closeMenu()
  if (idx !== null) triggerEls.value[idx]?.focus()
}
function onResize() { viewportWidth.value = window.innerWidth; updatePosition() }

onMounted(() => {
  document.addEventListener('click', onDocumentClick, true)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
})
onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick, true)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
})

watch(openMenuIndex, async (idx) => {
  if (idx == null) return
  await nextTick()
  updatePosition()
})

/**
 * Détermine le module actif à partir de l'adresse courante.
 * Cette fonction doit connaître TOUS les préfixes de module : un préfixe
 * oublié renverrait « administration » et écraserait le module choisi.
 */
function detectModule(path: string): string {
  if (path.startsWith('/maintenance')) return 'maintenance'
  if (path.startsWith('/fleet'))       return 'fleet'
  return 'administration'
}

watch(() => route.path, (p) => {
  navStore.setModule(detectModule(p))
  closeMenu()
}, { immediate: true })
</script>

<style scoped>
.nav-scroll-area {
  scrollbar-width: none;
}
.nav-scroll-area::-webkit-scrollbar {
  display: none;
}
.nav-top-link:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}
.nav-top-link--active:hover {
  background-color: #f3f4f6;
}
.nav-top-link--active {
  color: var(--color-primary);
  font-weight: 600;
  box-shadow: inset 0 -2px 0 0 var(--color-primary);
}
.nav-sub-link--active {
  color: var(--color-primary);
  font-weight: 600;
}
.nav-sub-link--active:hover {
  color: white;
}
.dropdown-fade-enter-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.dropdown-fade-leave-active { transition: opacity 0.1s ease, transform 0.1s ease; }
.dropdown-fade-enter-from,
.dropdown-fade-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
