<template>
  <ListPageLayout
    title="Attelages"
    subtitle="Gestion des attelages tracteur ↔ remorque"
    :columns="columns"
    :items="pageItems"
    :total="totalCount"
    :total-text="`${totalCount} attelage(s)`"
    search-placeholder="Rechercher par tracteur ou remorque…"
    scope-label="Attelages :"
    :scope-options="scopeOptions"
    v-model:scope="activeScope"
    v-model:search-query="searchQuery"
    v-model:sort-key="sortKey"
    v-model:sort-dir="sortDir"
    v-model:page="page"
    v-model:page-size="pageSize"
    @reset-filters="resetFilters"
  >
    <template #header-actions>
      <button :class="L.btnPrimary" @click="showForm = true">Nouvel attelage</button>
    </template>

    <template #above-table>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3.5">
        <div v-for="k in kpis" :key="k.label" class="bg-card rounded border border-border px-4 py-3">
          <p class="text-2xl font-semibold leading-none tabular-nums" :class="k.color ?? 'text-card-foreground'">{{ k.value }}</p>
          <p class="text-xs text-muted-foreground mt-1">{{ k.label }}</p>
        </div>
      </div>

      <!-- Formulaire nouvel attelage -->
      <div v-if="showForm" class="bg-card rounded border border-border mb-3.5">
        <div class="px-4 py-3 border-b border-border flex items-center justify-between">
          <h2 class="text-base font-semibold text-card-foreground">Nouvel attelage</h2>
        </div>
        <div class="p-4">
          <div class="grid grid-cols-1 xl:grid-cols-2 gap-x-12 gap-y-3">
            <div>
              <label :class="L.fpFieldLabel">Tracteur *</label>
              <SearchableDropdown
                :model-value="newAtt.tracteurId" :items="optionsTracteurs"
                placeholder="Sélectionner un tracteur" compact
                @update:model-value="onTracteurChange"
              />
            </div>
            <div>
              <label :class="L.fpFieldLabel">Remorque *</label>
              <SearchableDropdown
                :model-value="newAtt.remorqueId" :items="optionsRemorques"
                placeholder="Sélectionner une remorque" compact
                @update:model-value="onRemorqueChange"
              />
            </div>
            <div>
              <label :class="L.fpFieldLabel">Date début *</label>
              <input v-model="newAtt.dateDebut" type="date" :class="L.fpFieldInput" />
            </div>
          </div>
          <p v-if="submitError" class="flex items-center gap-1.5 text-xs text-destructive mt-3">
            <AlertCircle class="w-3.5 h-3.5" /> {{ submitError }}
          </p>
          <div class="flex gap-2 mt-4 justify-end">
            <button :class="L.btnOutline" @click="showForm = false; resetForm()">Annuler</button>
            <button :class="L.btnPrimary" :disabled="!canSubmit" @click="submitAtt">
              <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
              Atteler
            </button>
          </div>
        </div>
      </div>
    </template>

    <template #filters>
      <div>
        <label :class="L.fpFieldLabel">Type de remorque</label>
        <SearchableDropdown v-model="filterType" :items="optionsTypes" placeholder="Tous" compact />
      </div>
    </template>

    <template #cell-tracteur="{ item }">
      <span class="font-mono font-semibold text-card-foreground">{{ item.tracteurPlaque }}</span>
    </template>
    <template #cell-remorque="{ item }">
      <span class="font-mono font-semibold text-card-foreground">{{ item.remorquePlaque }}</span>
    </template>
    <template #cell-type="{ item }">
      <span class="text-xs text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">{{ getRemorqueType(item.remorqueId) }}</span>
    </template>
    <template #cell-debut="{ item }">{{ formatDate(item.dateDebut) }}</template>
    <template #cell-fin="{ item }">{{ formatDate(item.dateFin) }}</template>
    <template #cell-duree="{ item }">{{ duree(item.dateDebut, item.dateFin) }}</template>
    <template #cell-statut="{ item }">
      <span
        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
        :class="item.dateFin ? 'bg-neutral-bg text-neutral' : 'bg-success-bg text-success'"
      >{{ item.dateFin ? 'Terminé' : 'Actif' }}</span>
    </template>
    <template #cell-actions="{ item }">
      <button v-if="!item.dateFin" class="text-xs text-destructive hover:underline cursor-pointer"
        @click.stop="detelerAtt = item; showDeteler = true">Dételer</button>
    </template>

    <template #empty>
      <p class="text-muted-foreground text-center">Aucun attelage ne correspond.</p>
    </template>
  </ListPageLayout>

  <!-- Modal dételer -->
  <Teleport to="body">
    <div v-if="showDeteler" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md">
      <div class="bg-card rounded border border-border shadow-lg p-6 w-full max-w-sm">
        <h3 class="text-base font-semibold text-card-foreground mb-2">Dételer</h3>
        <p class="text-sm text-muted-foreground mb-4">
          <strong>{{ detelerAtt?.tracteurPlaque }}</strong> ↔ <strong>{{ detelerAtt?.remorquePlaque }}</strong>
        </p>
        <div class="mb-4">
          <label :class="L.fpFieldLabel">Date de fin *</label>
          <input v-model="dateFin" type="date" :class="L.fpFieldInput" />
        </div>
        <div class="flex gap-2 justify-end">
          <button :class="L.btnOutline" @click="showDeteler = false">Annuler</button>
          <button :class="L.btnPrimary" :disabled="!dateFin" @click="confirmDeteler">Confirmer</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch } from 'vue'
import { Loader2, AlertCircle } from 'lucide-vue-next'
import { ListPageLayout } from '../../components'
import type { ListColumn } from '../../components/shared/ListPageLayout.vue'
import SearchableDropdown from '../../components/ui/SearchableDropdown.vue'
import type { DropdownItem } from '../../components/ui/SearchableDropdown.vue'
import { useAttelagesStore } from '../../stores/attelages'
import { useTracteurStore } from '../../stores/tracteurs'
import { useRemorquesStore } from '../../stores/remorques'
import type { Attelage } from '../../types'
import * as L from '../../lib/listClasses'

const attStore  = useAttelagesStore()
/* Auparavant, cet écran lisait `stores/vehicules.ts` - un jeu de données
   séparé, non synchronisé avec le reste de l'application (plaques et
   IDs différents de la flotte réelle). Basculé sur `tracteurs.ts` /
   `remorques.ts`, les stores que tout le reste de l'app utilise déjà. */
const tracStore = useTracteurStore()
const remStore  = useRemorquesStore()

const showForm    = ref(false)
const showDeteler = ref(false)
const loading     = ref(false)
const submitError = ref('')
const detelerAtt  = ref<Attelage | null>(null)
const dateFin     = ref('')

const newAtt = reactive({ tracteurId: '', tracteurPlaque: '', remorqueId: '', remorquePlaque: '', dateDebut: '' })

const actifs     = computed(() => attStore.attelages.filter(a => !a.dateFin))
const historique = computed(() => attStore.attelages.filter(a => !!a.dateFin))

const kpis = computed(() => [
  { label: 'Attelages actifs',  value: actifs.value.length,                       color: 'text-primary'  },
  { label: 'Tracteurs libres',  value: tracteursLibres.value.length,               color: 'text-success'  },
  { label: 'Remorques libres',  value: remorquesLibres.value.length,               color: 'text-card-foreground' },
  { label: 'Total historique',  value: historique.value.length,                   color: 'text-muted-foreground' },
])

/* Un tracteur/une remorque n'est proposé(e) que s'il/elle est à la fois
   sans lien sur sa propre fiche ET sans attelage actif dans l'historique
   (attelages.ts) - les deux sources doivent être d'accord, pas une seule,
   pour éviter qu'un attelage refuse silencieusement un choix qui semblait
   valide dans la liste. */
const tracteursOccupesIds = computed(() => new Set(actifs.value.map(a => a.tracteurId)))
const remorquesOccupeesIds = computed(() => new Set(actifs.value.map(a => a.remorqueId)))

const tracteursLibres = computed(() =>
  tracStore.tracteursSansRemorque.filter(t => !tracteursOccupesIds.value.has(t.id)))
const remorquesLibres = computed(() =>
  remStore.remorquesSansTracteur.filter(r => !remorquesOccupeesIds.value.has(r.id)))

const optionsTracteurs = computed<DropdownItem[]>(() =>
  tracteursLibres.value.map(t => ({
    id: t.id, label: t.plaque,
    sublabel: [t.marque, t.modele].filter(Boolean).join(' '),
  })))

const optionsRemorques = computed<DropdownItem[]>(() =>
  remorquesLibres.value.map(r => ({
    id: r.id, label: r.plaque,
    sublabel: [r.type, r.capacite].filter(Boolean).join(' · '),
  })))

function getRemorqueType(remorqueId: string) {
  return remStore.getRemorqueById(remorqueId)?.type ?? '-'
}

function onTracteurChange(id: string) {
  newAtt.tracteurId = id
  newAtt.tracteurPlaque = tracStore.getTracteurById(id)?.plaque ?? ''
}

function onRemorqueChange(id: string) {
  newAtt.remorqueId = id
  newAtt.remorquePlaque = remStore.getRemorqueById(id)?.plaque ?? ''
}

const canSubmit = computed(() => !!newAtt.tracteurId && !!newAtt.remorqueId && !!newAtt.dateDebut)

function submitAtt() {
  if (!canSubmit.value) return
  loading.value = true
  submitError.value = ''
  try {
    // 1. Trace l'attelage dans l'historique (US 2.3.3)
    attStore.attacher(newAtt.tracteurId, newAtt.tracteurPlaque, newAtt.remorqueId, newAtt.remorquePlaque, newAtt.dateDebut)
    // 2. Répercute l'attelage sur les deux fiches véhicule (US 2.3.1 :
    //    « le tracteur affiche le nom/ID de sa remorque attelée actuelle »)
    tracStore.assignerRemorque(newAtt.tracteurId, newAtt.remorqueId, newAtt.remorquePlaque)
    remStore.assignerTracteur(newAtt.remorqueId, newAtt.tracteurId, newAtt.tracteurPlaque)
    resetForm()
    showForm.value = false
  } catch (err: any) {
    submitError.value = err?.message ?? "Une erreur est survenue, l'attelage n'a pas été enregistré."
  } finally {
    loading.value = false
  }
}

function resetForm() {
  Object.assign(newAtt, { tracteurId: '', tracteurPlaque: '', remorqueId: '', remorquePlaque: '', dateDebut: '' })
  submitError.value = ''
}

function confirmDeteler() {
  if (!detelerAtt.value || !dateFin.value) return
  try {
    attStore.detacher(detelerAtt.value.id, dateFin.value)
    tracStore.desassignerRemorque(detelerAtt.value.tracteurId)
    remStore.desassignerTracteur(detelerAtt.value.remorqueId)
    showDeteler.value = false
    dateFin.value = ''
    detelerAtt.value = null
  } catch (err: any) {
    // Réutilise le même bandeau d'erreur que le formulaire d'attelage.
    submitError.value = err?.message ?? 'Le dételage a échoué.'
  }
}

function formatDate(d?: string) {
  return d ? new Date(d).toLocaleDateString('fr-FR') : '-'
}

function duree(debut: string, fin?: string) {
  if (!fin) return '-'
  const d = Math.ceil((new Date(fin).getTime() - new Date(debut).getTime()) / 86400000)
  return `${d} j`
}

/* ── Liste (même coquille que les autres écrans) ──────────────── */
const searchQuery = ref('')
const activeScope = ref('actif')
const filterType  = ref('')
const sortKey     = ref('')
const sortDir     = ref<'asc' | 'desc'>('asc')
const page        = ref(1)
const pageSize    = ref(15)

const scopeOptions = [
  { value: 'actif',      label: 'Actifs' },
  { value: 'historique', label: 'Historique' },
  { value: '',           label: 'Tous les attelages' },
]

const columns = computed<ListColumn[]>(() => [
  { key: 'tracteur', label: 'Tracteur',  sortable: true, width: 140 },
  { key: 'remorque', label: 'Remorque',  sortable: true, width: 140 },
  { key: 'type',     label: 'Type remorque', width: 150 },
  { key: 'debut',    label: 'Début',     sortable: true, width: 120 },
  { key: 'fin',      label: 'Fin',       width: 120 },
  { key: 'duree',    label: 'Durée',     width: 90 },
  { key: 'statut',   label: 'Statut',    width: 110 },
  { key: 'actions',  label: 'Actions',   width: 100 },
])

const optionsTypes = computed<DropdownItem[]>(() =>
  [...new Set(attStore.attelages.map(a => getRemorqueType(a.remorqueId)).filter(t => t !== '-'))]
    .sort().map(t => ({ id: t, label: t })))

watch([activeScope, filterType, searchQuery, pageSize], () => { page.value = 1 })

function resetFilters() {
  activeScope.value = 'actif'; filterType.value = ''; searchQuery.value = ''; page.value = 1
}

const SORT_FIELD: Record<string, keyof Attelage> = {
  tracteur: 'tracteurPlaque', remorque: 'remorquePlaque', debut: 'dateDebut',
}

const filtered = computed(() => {
  let rows = attStore.attelages.filter(a => {
    if (activeScope.value === 'actif' && a.dateFin) return false
    if (activeScope.value === 'historique' && !a.dateFin) return false
    if (filterType.value && getRemorqueType(a.remorqueId) !== filterType.value) return false
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      if (!`${a.tracteurPlaque} ${a.remorquePlaque}`.toLowerCase().includes(q)) return false
    }
    return true
  })
  const f = SORT_FIELD[sortKey.value]
  if (f) {
    rows = [...rows].sort((a, b) => {
      const cmp = String(a[f] ?? '').localeCompare(String(b[f] ?? ''), 'fr', { numeric: true })
      return sortDir.value === 'asc' ? cmp : -cmp
    })
  }
  return rows
})

const totalCount = computed(() => filtered.value.length)
const pageItems = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})
</script>