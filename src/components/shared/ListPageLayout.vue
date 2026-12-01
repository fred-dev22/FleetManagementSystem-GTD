<script setup lang="ts" generic="T extends Record<string, any>">
/**
 * ListPageLayout — contenu de page liste partagé du HRM (rendu DANS le
 * DashboardLayout). Calqué sur le `ListPageLayout` du frontdesk
 * (P247_FD_LWL_APP), tokens Galana.
 *
 * Toolbar style frontdesk : `sous-liste | recherche (collapsible) | actions
 * contextuelles | filtre/aperçu/colonnes`, séparée par des traits verticaux.
 * - sélection de ligne (clic) ; **double-clic → `open-card`** ;
 * - actions contextuelles via `#row-actions` (visible si une ligne est sélectionnée) ;
 * - **aperçu rapide** via le toggle « i » → panneau `#details-panel` à droite ;
 * - colonnes : masquer / **épingler (sticky)** / **réordonner par glisser** ;
 * - tri, pagination, dropdown de sous-listes.
 *
 * La VUE fournit `items` (page déjà filtrée/triée/paginée) + le contenu via slots.
 */
import { computed, ref, watch, nextTick, useSlots, onMounted, onBeforeUnmount, getCurrentInstance, type Component } from 'vue'
import {
  Search, Funnel, LayoutList, Info, X, GripVertical, Pin, PinOff, ChevronDown,
  ChevronLeft, ChevronRight, ArrowUp, ArrowDown, ArrowUpDown, Inbox, Eye, Ellipsis,
} from 'lucide-vue-next'

export interface ListColumn {
  key: string
  label: string
  sortable?: boolean
  align?: 'left' | 'center' | 'right'
  hideable?: boolean
  pinnable?: boolean
  width?: number | string
}

const DEFAULT_COL_W = 160

const props = withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    columns: ListColumn[]
    items: T[]
    rowKey?: string
    total?: number
    totalText?: string
    pageSizeOptions?: number[]
    showSearch?: boolean
    searchPlaceholder?: string
    loading?: boolean
    hidePagination?: boolean
    scopeLabel?: string
    scopeOptions?: { value: string; label: string }[]
    /** Modes d'affichage (liste / hiérarchique / organigramme…) → boutons de bascule dans la toolbar */
    viewModes?: { value: string; label: string; icon: Component }[]
    /** Valeur du mode "liste" (table intégrée). Les autres modes utilisent le slot #custom-view */
    listMode?: string
  }>(),
  {
    rowKey: 'id',
    total: 0,
    pageSizeOptions: () => [10, 15, 20, 25, 30, 50, 100],
    showSearch: true,
    searchPlaceholder: 'Rechercher…',
    loading: false,
    hidePagination: false,
    scopeOptions: () => [],
    viewModes: () => [],
    listMode: 'list',
  },
)

const emit = defineEmits<{
  'reset-filters': []
  /** Double-clic sur une ligne → ouverture de la fiche */
  'open-card': [item: T]
  /** Ligne sélectionnée (ou null) */
  select: [item: T | null]
}>()

const slots = useSlots()

/* ── v-model partagés avec la vue ───────────────────────────── */
const searchQuery = defineModel<string>('searchQuery', { default: '' })
const sortKey = defineModel<string>('sortKey', { default: '' })
const sortDir = defineModel<'asc' | 'desc'>('sortDir', { default: 'asc' })
const page = defineModel<number>('page', { default: 1 })
const pageSize = defineModel<number>('pageSize', { default: 10 })
const scope = defineModel<string>('scope', { default: '' })
const viewMode = defineModel<string>('viewMode', { default: 'list' })

/* ── Modes d'affichage ──────────────────────────────────────── */
const hasViewModes = computed(() => props.viewModes.length > 0)
const isListMode = computed(() => !hasViewModes.value || viewMode.value === props.listMode)

/* ── Slots disponibles ──────────────────────────────────────── */
const hasFilters = computed(() => !!slots.filters)
const hasRowActions = computed(() => !!slots['row-actions'])
const hasDetailsPanel = computed(() => !!slots['details-panel'])

/* ── Panneaux toolbar ───────────────────────────────────────── */
const showFilters = ref(false)
const showColumns = ref(false)
const showScope = ref(false)
const showDetailsPanel = ref(true)
const searchExpanded = ref(false)
const colsBtnRef = ref<HTMLElement | null>(null)
const colsDropRef = ref<HTMLElement | null>(null)
const scopeWrapRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)

const hasScopeDropdown = computed(() => props.scopeOptions.length > 0)
const currentScopeLabel = computed(
  () => props.scopeOptions.find(o => o.value === scope.value)?.label ?? props.scopeOptions[0]?.label ?? '',
)
function selectScope(value: string) { scope.value = value; showScope.value = false }

function toggleSearch() {
  searchExpanded.value = !searchExpanded.value
  if (searchExpanded.value) nextTick(() => searchInputRef.value?.focus())
  else searchQuery.value = ''
}

function onClickOutside(e: MouseEvent) {
  const target = e.target as Node
  if (showColumns.value && colsDropRef.value && !colsDropRef.value.contains(target) && colsBtnRef.value && !colsBtnRef.value.contains(target)) {
    showColumns.value = false
  }
  if (showScope.value && scopeWrapRef.value && !scopeWrapRef.value.contains(target)) {
    showScope.value = false
  }
}
onMounted(() => document.addEventListener('mousedown', onClickOutside))
onBeforeUnmount(() => document.removeEventListener('mousedown', onClickOutside))

/* ── État d'affichage des colonnes (ordre / masquées / épinglées) ── */
const order = ref<string[]>(props.columns.map(c => c.key))
const hidden = ref<Set<string>>(new Set())
const pinned = ref<Set<string>>(new Set())

watch(
  () => props.columns.map(c => c.key).join('|'),
  (keysStr) => {
    const keys = keysStr ? keysStr.split('|') : []
    order.value = keys
    hidden.value = new Set([...hidden.value].filter(k => keys.includes(k)))
    pinned.value = new Set([...pinned.value].filter(k => keys.includes(k)))
  },
)

const colByKey = computed(() => new Map(props.columns.map(c => [c.key, c])))
const orderedColumns = computed(() =>
  order.value.map(k => colByKey.value.get(k)).filter((c): c is ListColumn => !!c),
)
const visibleOrdered = computed(() => orderedColumns.value.filter(c => !hidden.value.has(c.key)))
const renderColumns = computed(() => [
  ...visibleOrdered.value.filter(c => pinned.value.has(c.key)),
  ...visibleOrdered.value.filter(c => !pinned.value.has(c.key)),
])
const stickyCount = computed(() => visibleOrdered.value.filter(c => pinned.value.has(c.key)).length)

function colWidth(col: ListColumn): number {
  const w = col.width
  if (w == null) return DEFAULT_COL_W
  if (typeof w === 'number') return w
  const m = String(w).match(/(\d+)/)
  return m ? Number(m[1]) : DEFAULT_COL_W
}
const stickyLeftOffsets = computed(() => {
  const offs: number[] = []
  let acc = 0
  for (let i = 0; i < stickyCount.value; i++) { offs.push(acc); acc += colWidth(renderColumns.value[i]!) }
  return offs
})

function isHideable(col: ListColumn): boolean { return col.hideable !== false }
function isPinnable(col: ListColumn): boolean { return col.pinnable !== false }
function toggleColumn(key: string) {
  const next = new Set(hidden.value)
  if (next.has(key)) next.delete(key); else next.add(key)
  hidden.value = next
}
function togglePin(key: string) {
  const next = new Set(pinned.value)
  if (next.has(key)) next.delete(key); else next.add(key)
  pinned.value = next
}
function resetColumns() {
  order.value = props.columns.map(c => c.key)
  hidden.value = new Set()
  pinned.value = new Set()
}

/* ── Réordonnancement par glisser (clé→clé) ─────────────────── */
const dragKey = ref<string | null>(null)
const dragOverKey = ref<string | null>(null)
function onDragStart(key: string) { dragKey.value = key }
function onDragOver(e: DragEvent, key: string) { e.preventDefault(); dragOverKey.value = key }
function onDragEnd() { dragKey.value = null; dragOverKey.value = null }
function onDrop(targetKey: string) {
  const from = dragKey.value
  onDragEnd()
  if (!from || from === targetKey) return
  const o = [...order.value]
  const fi = o.indexOf(from)
  const ti = o.indexOf(targetKey)
  if (fi < 0 || ti < 0) return
  o.splice(ti, 0, o.splice(fi, 1)[0]!)
  order.value = o
}

/* ── Tri ────────────────────────────────────────────────────── */
function toggleSort(col: ListColumn) {
  if (!col.sortable) return
  if (sortKey.value === col.key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  else { sortKey.value = col.key; sortDir.value = 'asc' }
}
function sortIcon(key: string): Component {
  if (sortKey.value !== key) return ArrowUpDown
  return sortDir.value === 'asc' ? ArrowUp : ArrowDown
}

/* ── Cellules ───────────────────────────────────────────────── */
function hasCellSlot(key: string): boolean { return !!slots[`cell-${key}`] }
function cellAlign(col: ListColumn): string {
  if (col.align === 'right') return 'text-right'
  if (col.align === 'center') return 'text-center'
  return ''
}

/* ── Sélection de ligne ─────────────────────────────────────── */
/**
 * Identifiant de ligne. Une ligne dont la clé vaut undefined rend toutes
 * les lignes indistinguables : la sélection s'applique alors au tableau
 * entier et l'aperçu affiche toujours la première ligne. Le défaut est
 * silencieux à l'exécution, il est donc signalé en développement.
 */
function rowId(item: T): string | number {
  const v = item[props.rowKey] as string | number | undefined
  if (import.meta.env.DEV && v == null) {
    console.warn(
      `[ListPageLayout] Les lignes n'ont pas de propriété « ${props.rowKey} ». `
      + `Passez row-key avec le nom d'un champ unique, sinon la sélection `
      + `portera sur toutes les lignes à la fois.`,
    )
  }
  return v as string | number
}
const selectedKey = ref<string | number | null>(null)
const selectedItem = computed<T | null>(() =>
  selectedKey.value == null
    ? null
    : props.items.find(i => rowId(i) === selectedKey.value) ?? null)
function isSelected(item: T): boolean {
  const k = rowId(item)
  return k != null && selectedKey.value === k
}
function selectRow(item: T) {
  selectedKey.value = rowId(item)
  emit('select', item)
  // Auto-ouvrir le panneau d'aperçu dès qu'une ligne est sélectionnée
  if (hasDetailsPanel.value) showDetailsPanel.value = true
}
function openCard(item: T) { emit('open-card', item) }

// Réinitialiser la sélection si la ligne disparaît (changement de page/filtre)
watch(() => props.items, (items) => {
  if (selectedKey.value != null && !items.some(i => rowId(i) === selectedKey.value)) {
    selectedKey.value = null
    emit('select', null)
  }
})

/* ── Pagination ─────────────────────────────────────────────── */
const totalPages = computed(() => Math.max(1, Math.ceil((props.total || 0) / pageSize.value)))
const totalText = computed(() => props.totalText ?? `${props.total} élément(s)`)
const sizeOptions = computed(() =>
  [...new Set([...props.pageSizeOptions, pageSize.value])].sort((a, b) => a - b))
function goToPage(p: number) { page.value = Math.min(Math.max(1, p), totalPages.value) }

/** Fenêtre de pages avec points de suspension, identique à la barre de pagination d'UCODIS. */
const pageSlots = computed<(number | 'ellipsis')[]>(() => {
  const total = totalPages.value
  const current = page.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const out: (number | 'ellipsis')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) out.push('ellipsis')
  for (let p = start; p <= end; p++) out.push(p)
  if (end < total - 1) out.push('ellipsis')
  out.push(total)
  return out
})

/* ── Bouton « Afficher » (visible si la vue écoute `open-card`) ─ */
const inst = getCurrentInstance()
const hasOpenCardListener = computed(() => !!inst?.vnode.props?.onOpenCard)

/* ── Largeur du panneau de filtres (redimensionnable, mémorisée) ─ */
const FP_KEY = 'filter-panel.width'
function readFpWidth(): number {
  try {
    const n = Number(localStorage.getItem(FP_KEY))
    return n ? Math.min(720, Math.max(240, n)) : 288
  } catch { return 288 }
}
const fpWidth = ref(readFpWidth())
let fpStartX = 0
let fpStartW = 0
function fpMove(e: MouseEvent) { fpWidth.value = Math.min(720, Math.max(240, fpStartW + e.clientX - fpStartX)) }
function fpEnd() {
  document.removeEventListener('mousemove', fpMove)
  document.removeEventListener('mouseup', fpEnd)
  document.body.style.userSelect = ''
  document.body.style.cursor = ''
  try { localStorage.setItem(FP_KEY, String(fpWidth.value)) } catch { /* largeur non mémorisée */ }
}
function fpStart(e: MouseEvent) {
  e.preventDefault()
  fpStartX = e.clientX
  fpStartW = fpWidth.value
  document.addEventListener('mousemove', fpMove)
  document.addEventListener('mouseup', fpEnd)
  document.body.style.userSelect = 'none'
  document.body.style.cursor = 'col-resize'
}
onBeforeUnmount(fpEnd)

/* ── Ombre sticky au défilement horizontal ──────────────────── */
const scrolledX = ref(false)
function onTableScroll(e: Event) { scrolledX.value = (e.currentTarget as HTMLElement).scrollLeft > 0 }

function stickyStyle(index: number): Record<string, string> | undefined {
  if (index >= stickyCount.value) return undefined
  return { position: 'sticky', left: `${stickyLeftOffsets.value[index] ?? 0}px`, zIndex: '3' }
}

</script>

<template>
  <div class="h-full flex flex-col bg-white">

    <!-- Barre d'outils (même structure que le ListPageToolbar d'UCODIS) -->
    <div class="bg-card border-b border-border px-2 py-1 shrink-0">
      <div class="flex flex-wrap items-center min-w-0 gap-y-1">

        <!-- Titre + sous-liste -->
        <div class="flex shrink-0 items-center gap-1">
          <h1 class="text-sm font-medium text-card-foreground">
            {{ title }}<template v-if="hasScopeDropdown">:</template>
          </h1>
          <div v-if="hasScopeDropdown" ref="scopeWrapRef" class="relative">
            <button
              type="button"
              class="px-3 text-sm font-medium text-card-foreground transition hover:bg-primary/5 rounded flex items-center gap-0.5"
              :aria-expanded="showScope"
              aria-haspopup="listbox"
              :title="scopeLabel"
              @click="showScope = !showScope"
            >
              <span class="text-sm font-medium text-primary">{{ currentScopeLabel }}</span>
              <ChevronDown class="w-4 h-4 text-primary" />
            </button>
            <div
              v-show="showScope"
              class="absolute left-0 top-full z-50 mt-0.5 min-w-[180px] rounded border border-border bg-card py-1 shadow-lg"
              role="listbox"
            >
              <p v-if="scopeLabel" class="px-3 pt-1 pb-1 text-xs text-muted-foreground">{{ scopeLabel.replace(/\s*:\s*$/, '') }}</p>
              <button
                v-for="opt in scopeOptions" :key="opt.value" type="button" role="option"
                :aria-selected="scope === opt.value"
                class="w-full px-3 py-2 text-left text-sm transition hover:bg-accent"
                :class="scope === opt.value ? 'bg-primary/10 text-primary font-medium' : 'text-card-foreground'"
                @click="selectScope(opt.value)"
              >{{ opt.label }}</button>
            </div>
          </div>
          <slot v-else name="scope" />
          <span v-if="subtitle" class="hidden 2xl:inline ml-2 text-xs text-muted-foreground truncate max-w-[24rem]">{{ subtitle }}</span>
        </div>

        <!-- Recherche (icône + champ déployable) -->
        <template v-if="showSearch">
          <div class="border-l border-border h-6 mx-2 shrink-0" aria-hidden="true" />
          <div class="flex shrink-0 items-center">
            <button
              type="button"
              class="w-7.5 h-7.5 flex items-center justify-center text-muted-foreground hover:bg-accent rounded transition shrink-0"
              :class="{ 'bg-primary/50 text-primary-foreground': searchExpanded || !!searchQuery }"
              title="Rechercher" aria-label="Rechercher"
              @click="toggleSearch"
            >
              <Search class="w-4 h-4" />
            </button>
            <div
              class="overflow-hidden transition-[max-width] duration-200 ease-out flex items-center py-1"
              :class="searchExpanded || searchQuery ? 'max-w-[22rem] min-w-0' : 'max-w-0 min-w-0'"
            >
              <div class="relative w-72 pl-2 pr-2">
                <input
                  ref="searchInputRef" v-model="searchQuery" type="text" :placeholder="searchPlaceholder"
                  class="w-full px-4 py-1 pr-10 border border-border rounded-lg focus:outline-none focus:ring focus:ring-ring focus:border-primary text-sm bg-card"
                />
                <button
                  v-if="searchQuery" type="button" title="Effacer la recherche"
                  class="absolute right-5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-card-foreground"
                  @click="searchQuery = ''"
                ><X class="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        </template>

        <!-- Actions sur la ligne sélectionnée -->
        <template v-if="hasOpenCardListener || hasRowActions">
          <div class="border-l border-border h-6 mx-2 shrink-0" aria-hidden="true" />
          <div class="flex shrink-0 items-center gap-1.5">
            <button
              v-if="hasOpenCardListener" type="button"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-card-foreground bg-card border border-border rounded hover:bg-accent transition shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              :disabled="!selectedItem" title="Afficher" aria-label="Afficher"
              @click="selectedItem && openCard(selectedItem)"
            >
              <Eye class="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
              Afficher
            </button>
            <slot v-if="selectedItem" name="row-actions" :item="selectedItem" />
          </div>
        </template>

        <div class="flex-1 min-w-0" />

        <!-- Icônes de droite -->
        <div class="flex shrink-0 flex-wrap items-center justify-end gap-2 ml-auto pl-2">
          <div v-if="hasViewModes" class="flex items-center gap-0.5" role="group">
            <button
              v-for="m in viewModes" :key="m.value" type="button" :title="m.label" :aria-label="m.label"
              :aria-pressed="viewMode === m.value"
              :class="['p-2 rounded transition', viewMode === m.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent']"
              @click="viewMode = m.value"
            ><component :is="m.icon" class="w-4 h-4" /></button>
          </div>

          <slot name="toolbar-actions" />

          <button
            v-if="hasFilters" type="button"
            :class="['relative p-2 rounded transition', showFilters ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent']"
            :title="showFilters ? 'Masquer le volet de filtres' : 'Afficher le volet de filtres'"
            @click="showFilters = !showFilters"
          ><Funnel class="w-4 h-4" /></button>

          <button
            v-if="hasDetailsPanel && isListMode" type="button"
            :class="['p-2 rounded transition', showDetailsPanel ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent']"
            :title="showDetailsPanel ? 'Masquer les détails' : 'Afficher les détails'"
            @click="showDetailsPanel = !showDetailsPanel"
          ><Info class="w-4 h-4" /></button>

          <div v-if="isListMode" class="relative shrink-0">
            <button
              ref="colsBtnRef" type="button"
              :class="['p-2 rounded transition', showColumns ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent']"
              title="Colonnes" aria-label="Colonnes" :aria-expanded="showColumns"
              @click="showColumns = !showColumns"
            ><LayoutList class="w-4 h-4" /></button>

            <!-- Sélecteur de colonnes -->
            <div v-show="showColumns" ref="colsDropRef" class="absolute right-0 top-full z-50 mt-0.5" @click.stop>
              <div class="min-w-[260px] max-h-[70vh] overflow-y-auto rounded-md border border-border bg-card py-1 shadow-lg" role="menu" aria-label="Colonnes">
                <div class="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Colonnes</div>
                <div class="space-y-0.5 px-1">
                  <div
                    v-for="col in orderedColumns" :key="col.key"
                    class="flex items-center gap-2 px-2 py-1.5 rounded text-sm text-card-foreground hover:bg-accent group"
                    :class="{ 'ring-1 ring-primary ring-inset bg-accent/50': dragOverKey === col.key && dragKey }"
                    @dragover="onDragOver($event, col.key)" @drop="onDrop(col.key)"
                  >
                    <span draggable="true" class="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground touch-none" :class="{ 'opacity-50': dragKey === col.key }" @dragstart="onDragStart(col.key)" @dragend="onDragEnd">
                      <GripVertical class="w-4 h-4" />
                    </span>
                    <label class="flex flex-1 min-w-0 cursor-pointer items-center gap-2" @click.stop>
                      <input type="checkbox" class="rounded border-border shrink-0" :checked="!hidden.has(col.key)" :disabled="!isHideable(col)" @change="toggleColumn(col.key)" />
                      <span class="flex-1 min-w-0 truncate">{{ col.label }}</span>
                    </label>
                    <button
                      v-if="!hidden.has(col.key) && isPinnable(col)" type="button"
                      class="shrink-0 flex items-center gap-1 px-2 py-1 rounded border transition text-xs"
                      :class="pinned.has(col.key) ? 'border-primary bg-primary/10 text-primary hover:bg-primary/20 hover:border-primary' : 'border-border text-muted-foreground hover:bg-muted hover:text-card-foreground'"
                      :title="pinned.has(col.key) ? 'Défiger' : 'Figer la colonne'" @click.stop="togglePin(col.key)"
                    >
                      <PinOff v-if="pinned.has(col.key)" class="w-3.5 h-3.5" /><Pin v-else class="w-3.5 h-3.5" />
                      <span class="hidden sm:inline">{{ pinned.has(col.key) ? 'Défiger' : 'Épingler' }}</span>
                    </button>
                  </div>
                </div>
                <div class="border-t border-border mt-1 pt-1 px-1">
                  <button type="button" class="w-full px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent hover:text-card-foreground rounded transition" @click="resetColumns">
                    Réinitialiser les colonnes
                  </button>
                </div>
              </div>
            </div>
          </div>

          <slot name="header-actions-inline" />

          <template v-if="$slots['header-actions']">
            <div class="border-l border-border h-6 mx-1"></div>
            <div class="lpl-create flex items-center gap-2"><slot name="header-actions" /></div>
          </template>
        </div>
      </div>
    </div>

    <!-- Contenu optionnel au-dessus de la table (ex. bandeau de KPIs) -->
    <div v-if="$slots['above-table']" class="px-2 pt-3 shrink-0"><slot name="above-table" /></div>

    <!-- Corps : filtres | tableau | aperçu -->
    <div class="flex flex-1 min-h-0 overflow-hidden gap-4 px-2 py-3">

      <!-- Panneau de filtres -->
      <transition name="filter-slide">
        <div
          v-if="hasFilters && showFilters"
          class="relative bg-card rounded border border-border flex flex-col shrink-0 overflow-visible"
          :style="{ width: fpWidth + 'px' }"
        >
          <div class="flex items-center justify-between px-4 py-3 border-b border-border">
            <h3 class="text-sm font-semibold text-card-foreground">Filtres</h3>
            <button type="button" class="text-muted-foreground hover:text-card-foreground transition" title="Fermer" @click="showFilters = false">
              <X class="w-4 h-4" />
            </button>
          </div>
          <div class="lpl-filters px-4 py-3 flex-1 min-h-0 overflow-y-auto overflow-x-visible flex flex-col gap-3">
            <slot name="filters" :close="() => (showFilters = false)" :reset="() => emit('reset-filters')" />
          </div>
          <div class="px-4 py-2 border-t border-border">
            <button type="button" class="text-sm text-muted-foreground hover:text-primary hover:underline block" @click="emit('reset-filters')">
              Réinitialiser les filtres
            </button>
          </div>
          <div class="absolute top-0 right-0 h-full w-1.5 cursor-col-resize select-none lpl-resize" title="Redimensionner" @mousedown="fpStart" />
        </div>
      </transition>

      <!-- Carte du tableau -->
      <div class="flex-1 min-w-0 bg-card rounded border border-border overflow-hidden flex flex-col">
        <template v-if="isListMode">
          <div class="overflow-auto flex-1 flex flex-col table-scroll-container" :class="{ 'lpl-scrolled': scrolledX }" @scroll="onTableScroll">
            <table v-if="loading || items.length > 0" class="w-full text-sm table-fixed">
              <colgroup>
                <col v-for="col in renderColumns" :key="col.key" :style="{ width: colWidth(col) + 'px', minWidth: colWidth(col) + 'px' }" />
              </colgroup>
              <thead class="lpl-thead border-b border-border sticky top-0 z-10 bg-muted">
                <tr>
                  <th
                    v-for="(col, ci) in renderColumns" :key="col.key"
                    :class="[
                      'group px-2 py-2 text-xs font-semibold whitespace-nowrap min-w-0 select-none transition relative overflow-hidden text-muted-foreground',
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                      col.sortable ? 'cursor-pointer hover:bg-primary/20' : 'cursor-default',
                      ci < stickyCount && 'lpl-sticky-th', ci === stickyCount - 1 && 'lpl-sticky-last',
                      dragOverKey === col.key && dragKey && 'ring-1 ring-primary ring-inset bg-primary/10',
                      dragKey === col.key && 'opacity-50',
                    ]"
                    :style="stickyStyle(ci)" :title="col.label"
                    @click="toggleSort(col)" @dragover="onDragOver($event, col.key)" @drop="onDrop(col.key)"
                  >
                    <span class="inline-flex items-center gap-0.5 min-w-0 w-full">
                      <span draggable="true" class="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground touch-none self-center" @click.stop @dragstart="onDragStart(col.key)" @dragend="onDragEnd">
                        <GripVertical class="w-3.5 h-3.5" />
                      </span>
                      <span class="min-w-0 flex-1 truncate">{{ col.label }}</span>
                      <ArrowUp v-if="col.sortable && sortKey === col.key && sortDir === 'asc'" class="w-3 h-3 shrink-0" />
                      <ArrowDown v-else-if="col.sortable && sortKey === col.key && sortDir === 'desc'" class="w-3 h-3 shrink-0" />
                      <ArrowUpDown v-else-if="col.sortable" class="hidden group-hover:block w-3 h-3 shrink-0 opacity-60" />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-if="loading">
                  <td :colspan="renderColumns.length" class="px-4 py-8 text-center text-muted-foreground text-sm">Chargement…</td>
                </tr>
                <tr
                  v-else
                  v-for="item in items" :key="rowId(item)"
                  class="cursor-pointer transition-colors"
                  :class="isSelected(item) ? 'bg-accent' : 'hover:bg-accent'"
                  @click="selectRow(item)"
                  @dblclick="openCard(item)"
                >
                  <td
                    v-for="(col, ci) in renderColumns" :key="col.key"
                    class="px-2 py-1 whitespace-nowrap text-card-foreground overflow-hidden text-ellipsis min-w-0 text-xs lg:text-sm"
                    :class="[cellAlign(col) && cellAlign(col) + ' tabular-nums', ci < stickyCount && 'lpl-sticky', ci === stickyCount - 1 && 'lpl-sticky-last']"
                    :style="stickyStyle(ci)"
                  >
                    <slot v-if="hasCellSlot(col.key)" :name="`cell-${col.key}`" :item="item" :value="item[col.key]" />
                    <span v-else class="block min-w-0 truncate">{{ item[col.key] }}</span>
                  </td>
                </tr>
              </tbody>
            </table>

            <div v-else class="flex items-center justify-center flex-1 text-muted-foreground">
              <slot name="empty">
                <div class="flex flex-col items-center gap-2 p-10"><Inbox class="w-8 h-8" /><p class="text-sm">Aucun résultat</p></div>
              </slot>
            </div>
          </div>
        </template>

        <!-- Affichage alternatif (hiérarchique / organigramme…) -->
        <div v-else class="flex-1 min-w-0 overflow-auto"><slot name="custom-view" /></div>

        <!-- Pagination (même barre qu'UCODIS) -->
        <div v-if="!hidePagination && isListMode" class="border-t border-border px-4 py-3 bg-background flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-4">
            <span class="text-xs text-muted-foreground">{{ totalText }}</span>
            <label class="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Par page</span>
              <select v-model.number="pageSize" class="h-8 min-w-16 rounded border border-border bg-background px-2 py-1 text-sm text-card-foreground focus:outline-none focus:ring-2 focus:ring-primary">
                <option v-for="opt in sizeOptions" :key="opt" :value="opt">{{ opt }}</option>
              </select>
            </label>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" aria-label="Page précédente" :disabled="page <= 1"
              class="inline-flex h-8 w-8 items-center justify-center rounded border border-border text-sm hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              @click="goToPage(page - 1)"><ChevronLeft class="w-4 h-4" /></button>
            <template v-for="(sl, i) in pageSlots" :key="i">
              <button v-if="sl === 'ellipsis'" type="button" class="h-8 min-w-8 px-1.5 rounded text-sm text-muted-foreground cursor-default" disabled><Ellipsis class="w-4 h-4" /></button>
              <button v-else type="button"
                :class="['h-8 min-w-8 rounded text-sm font-medium transition hover:bg-accent cursor-pointer', page === sl ? 'text-primary font-semibold' : 'text-muted-foreground']"
                @click="goToPage(sl)">{{ sl }}</button>
            </template>
            <button type="button" aria-label="Page suivante" :disabled="page >= totalPages"
              class="inline-flex h-8 w-8 items-center justify-center rounded border border-border text-sm hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              @click="goToPage(page + 1)"><ChevronRight class="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      <!-- Panneau d'aperçu -->
      <transition name="filter-slide">
        <div v-if="hasDetailsPanel && showDetailsPanel && isListMode && selectedItem" class="w-96 bg-card rounded border border-border overflow-y-auto flex flex-col shrink-0">
          <div class="px-4 py-4 flex-1 overflow-y-auto text-sm">
            <slot name="details-panel" :item="selectedItem" />
          </div>
        </div>
      </transition>
    </div>

    <!-- Slot par défaut : modales / overlays propres à la vue -->
    <slot />
  </div>
</template>

<style scoped>
.filter-slide-enter-active,
.filter-slide-leave-active { transition: all 0.25s ease; overflow: hidden; }
.filter-slide-enter-from,
.filter-slide-leave-to { opacity: 0; width: 0; min-width: 0; padding-left: 0; padding-right: 0; margin-right: -1rem; }

.lpl-thead { box-shadow: 0 2px 4px rgba(0, 0, 0, 0.06); }
.lpl-sticky { background: var(--color-card); transition: none; }
tr:hover .lpl-sticky { background: var(--color-accent); }
tr.bg-accent .lpl-sticky { background: var(--color-accent); }
.lpl-sticky-th { background: var(--color-muted); }
.lpl-scrolled .lpl-sticky-last { box-shadow: 2px 0 6px rgba(0, 0, 0, 0.08); }

.lpl-resize { background-color: transparent; transition: background-color 0.15s ease; }
.lpl-resize:hover { background-color: var(--color-primary); opacity: 0.4; }

/* Les vues fournissent leur propre bouton « Réinitialiser » : le pied du panneau s'en charge. */
.lpl-filters :deep(button.mt-auto) { display: none; }
/* Bouton de création : même rendu que « + Nouveau » d'UCODIS. */
.lpl-create :deep(button > svg:first-child) { display: none; }
</style>
