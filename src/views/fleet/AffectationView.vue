<template>
  <ListPageLayout
    title="Affectations chauffeurs"
    subtitle="Gestion des affectations chauffeur ↔ tracteur"
    :columns="columns"
    :items="pageItems"
    :total="totalCount"
    :total-text="`${totalCount} affectation(s)`"
    search-placeholder="Rechercher par chauffeur ou tracteur…"
    scope-label="Affectations :"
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
      <button :class="L.btnPrimary" @click="showForm = true">Nouvelle affectation</button>
    </template>

    <template #above-table>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3.5">
        <div v-for="k in kpis" :key="k.label" class="bg-card rounded border border-border px-4 py-3">
          <p class="text-2xl font-semibold leading-none tabular-nums" :class="k.color ?? 'text-card-foreground'">{{ k.value }}</p>
          <p class="text-xs text-muted-foreground mt-1">{{ k.label }}</p>
        </div>
      </div>

      <!-- Formulaire nouvelle affectation -->
      <div v-if="showForm" class="bg-card rounded border border-border mb-3.5">
        <div class="px-4 py-3 border-b border-border">
          <h2 class="text-base font-semibold text-card-foreground">Nouvelle affectation</h2>
        </div>
        <div class="p-4">
          <div v-if="alerteBlockage" class="mb-4 flex items-start gap-2 px-4 py-2 bg-destructive text-white rounded text-sm">
            <AlertCircle class="w-4 h-4 mt-0.5 shrink-0" />
            <span>{{ alerteBlockage }}</span>
          </div>

          <div class="grid grid-cols-1 xl:grid-cols-2 gap-x-12 gap-y-3">
            <div>
              <label :class="L.fpFieldLabel">Chauffeur *</label>
              <SearchableDropdown
                :model-value="newAff.chauffeurId"
                :items="optionsChauffeurs"
                placeholder="Sélectionner un chauffeur"
                show-avatar compact
                @update:model-value="onChauffeurChange"
              />
            </div>
            <div>
              <label :class="L.fpFieldLabel">Tracteur *</label>
              <SearchableDropdown
                :model-value="newAff.tracteurId"
                :items="optionsTracteurs"
                placeholder="Sélectionner un tracteur"
                compact
                @update:model-value="onTracteurChange"
              />
            </div>
            <div>
              <label :class="L.fpFieldLabel">Date début *</label>
              <input v-model="newAff.dateDebut" type="date" :class="L.fpFieldInput" />
            </div>
          </div>
          <p v-if="submitError" class="flex items-center gap-1.5 text-xs text-destructive mt-3">
            <AlertCircle class="w-3.5 h-3.5" /> {{ submitError }}
          </p>
          <div class="flex gap-2 mt-4 justify-end">
            <button :class="L.btnOutline" @click="showForm = false; resetForm()">Annuler</button>
            <button :class="L.btnPrimary" :disabled="!canSubmit || !!alerteBlockage" @click="submitAff">
              <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
              Affecter
            </button>
          </div>
        </div>
      </div>
    </template>

    <template #filters>
      <div>
        <label :class="L.fpFieldLabel">Alerte permis</label>
        <select v-model="filterPermis" :class="L.fpSelect">
          <option value="">Toutes</option>
          <option value="alerte">Permis expiré</option>
          <option value="ok">Permis valide</option>
        </select>
      </div>
    </template>

    <template #cell-chauffeur="{ item }">
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">
          {{ item.chauffeurNom.slice(0, 2).toUpperCase() }}
        </div>
        <span class="font-medium text-card-foreground truncate">{{ item.chauffeurNom }}</span>
      </div>
    </template>
    <template #cell-tracteur="{ item }">
      <span class="font-mono font-semibold text-card-foreground">{{ item.tracteurPlaque }}</span>
    </template>
    <template #cell-debut="{ item }">{{ formatDate(item.dateDebut) }}</template>
    <template #cell-fin="{ item }">{{ formatDate(item.dateFin) }}</template>
    <template #cell-duree="{ item }">{{ duree(item.dateDebut, item.dateFin) }}</template>
    <template #cell-permis="{ item }">
      <span v-if="item.dateFin" class="text-muted-foreground">-</span>
      <span v-else-if="getAlertePermis(item.chauffeurId)" class="flex items-center gap-1 text-xs text-destructive font-medium">
        <AlertCircle class="w-3.5 h-3.5" /> Permis expiré
      </span>
      <span v-else class="text-xs text-success font-medium">OK</span>
    </template>
    <template #cell-statut="{ item }">
      <span
        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
        :class="item.dateFin ? 'bg-neutral-bg text-neutral' : 'bg-success-bg text-success'"
      >{{ item.dateFin ? 'Terminée' : 'Active' }}</span>
    </template>
    <template #cell-actions="{ item }">
      <button v-if="!item.dateFin" class="text-xs text-destructive hover:underline cursor-pointer"
        @click.stop="terminerAff = item; showTerminer = true">Terminer</button>
    </template>

    <template #empty>
      <p class="text-muted-foreground text-center">Aucune affectation ne correspond.</p>
    </template>
  </ListPageLayout>

  <!-- Modal terminer -->
  <Teleport to="body">
    <div v-if="showTerminer" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md">
      <div class="bg-card rounded border border-border shadow-lg p-6 w-full max-w-sm">
        <h3 class="text-base font-semibold text-card-foreground mb-2">Terminer l'affectation</h3>
        <p class="text-sm text-muted-foreground mb-4">Chauffeur : <strong>{{ terminerAff?.chauffeurNom }}</strong></p>
        <div class="mb-4">
          <label :class="L.fpFieldLabel">Date de fin *</label>
          <input v-model="dateFin" type="date" :class="L.fpFieldInput" />
        </div>
        <div class="flex gap-2 justify-end">
          <button :class="L.btnOutline" @click="showTerminer = false">Annuler</button>
          <button :class="L.btnPrimary" :disabled="!dateFin" @click="confirmTerminer">Confirmer</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch } from 'vue'
import { AlertCircle, Loader2 } from 'lucide-vue-next'
import { ListPageLayout } from '../../components'
import type { ListColumn } from '../../components/shared/ListPageLayout.vue'
import SearchableDropdown from '../../components/ui/SearchableDropdown.vue'
import type { DropdownItem } from '../../components/ui/SearchableDropdown.vue'
import { useAffectationsChauffeursStore } from '../../stores/affectationsChauffeurs'
import { useTracteurStore } from '../../stores/tracteurs'
import { useEmployeeStore } from '../../stores/employees'
import { useConduceteursProfilesStore } from '../../stores/conducteursProfiles'
import { useDocumentsVehiculesStore } from '../../stores/documentsVehicules'
import type { AffectationChauffeur } from '../../types'
import * as L from '../../lib/listClasses'

const affStore   = useAffectationsChauffeursStore()
/* Comme pour AttelageView : basculé de `stores/vehicules.ts` (jeu de
   données isolé) vers `stores/tracteurs.ts`, la source utilisée par le
   reste de l'application. */
const tracStore  = useTracteurStore()
const empStore   = useEmployeeStore()
const profStore  = useConduceteursProfilesStore()
const docsStore  = useDocumentsVehiculesStore()

const showForm     = ref(false)
const showTerminer = ref(false)
const loading       = ref(false)
const submitError   = ref('')
const terminerAff  = ref<AffectationChauffeur | null>(null)
const dateFin      = ref('')
const alerteBlockage = ref('')

const newAff = reactive({ chauffeurId: '', chauffeurNom: '', tracteurId: '', tracteurPlaque: '', dateDebut: '' })

const actives    = computed(() => affStore.affectations.filter(a => !a.dateFin))
const historique = computed(() => affStore.affectations.filter(a => !!a.dateFin))

const kpis = computed(() => [
  { label: 'Affectations actives', value: actives.value.length,                                              color: 'text-primary'  },
  { label: 'Tracteurs libres',     value: tracteursLibres.value.length,                                       color: 'text-success'  },
  { label: 'Total historique',     value: historique.value.length,                                            color: 'text-card-foreground' },
  { label: 'Alertes permis',       value: actives.value.filter(a => getAlertePermis(a.chauffeurId)).length,   color: 'text-danger'   },
])

const conducteursDisponibles = computed(() => {
  const affectesIds = new Set(actives.value.map(a => a.chauffeurId))
  return (empStore.employees ?? []).filter((e: any) => e.fonction === 'Chauffeur' && e.status === 'actif' && !affectesIds.has(e.id))
})

/* Un tracteur déjà affecté à un chauffeur (`chauffeurId` sur sa fiche) ou
   déjà couvert par une affectation active dans ce registre n'est plus
   proposé - les deux sources doivent rester cohérentes. */
const tracteursLibres = computed(() => {
  const affectesIds = new Set(actives.value.map(a => a.tracteurId))
  return tracStore.tracteurActifs.filter(t => !t.chauffeurId && !affectesIds.has(t.id))
})

/* La plaque identifie le camion, la marque et le modèle le confirment :
   le sous-titre évite d'allonger le libellé et reste cherchable. */
const optionsTracteurs = computed<DropdownItem[]>(() =>
  tracteursLibres.value.map(t => ({
    id: t.id,
    label: t.plaque,
    sublabel: [t.marque, t.modele].filter(Boolean).join(' '),
  })))

const optionsChauffeurs = computed<DropdownItem[]>(() =>
  conducteursDisponibles.value.map(c => ({
    id: c.id,
    label: `${c.lastName ?? ''} ${c.firstName ?? ''}`.trim(),
    sublabel: c.code,
  })))

function onChauffeurChange(id: string) {
  newAff.chauffeurId = id
  const emp = (empStore.employees ?? []).find((e: any) => e.id === id)
  newAff.chauffeurNom = emp ? `${emp.lastName} ${emp.firstName}` : ''
  checkBlockage()
}

function onTracteurChange(id: string) {
  newAff.tracteurId = id
  const t = tracStore.getTracteurById(id)
  newAff.tracteurPlaque = t?.plaque ?? ''
  checkBlockage()
}

function checkBlockage() {
  alerteBlockage.value = ''
  if (newAff.chauffeurId) {
    const profil = profStore.getByEmployeId(newAff.chauffeurId)
    if (profil?.dateExpirationPermis && new Date(profil.dateExpirationPermis) < new Date()) {
      alerteBlockage.value = `Blocage : permis de ${newAff.chauffeurNom} expiré (${formatDate(profil.dateExpirationPermis)}).`
      return
    }
    if (profil?.dateExpirationVisiteMedicale && new Date(profil.dateExpirationVisiteMedicale) < new Date()) {
      alerteBlockage.value = `Blocage : visite médicale de ${newAff.chauffeurNom} expirée.`
      return
    }
  }
  /* US 2.7.1 - le contrôle portait sur la seule assurance. Il porte
     désormais sur toutes les pièces réglementaires bloquantes : barémage,
     visite Madauto, certificat APAVE, vetting et contre-visite. Le motif
     nomme la pièce et son code, pour que l'exploitant sache quoi régulariser. */
  if (newAff.tracteurId) {
    const motif = docsStore.motifBlocage(newAff.tracteurId)
    if (motif) {
      alerteBlockage.value = `Blocage : ${newAff.tracteurPlaque} en indisponibilité réglementaire. ${motif}`
    }
  }
}

const canSubmit = computed(() => !!newAff.chauffeurId && !!newAff.tracteurId && !!newAff.dateDebut)

function submitAff() {
  if (!canSubmit.value || alerteBlockage.value) return
  loading.value = true
  submitError.value = ''
  try {
    affStore.affecter(newAff.chauffeurId, newAff.chauffeurNom, newAff.tracteurId, newAff.tracteurPlaque, newAff.dateDebut)
    tracStore.assignerChauffeur(newAff.tracteurId, newAff.chauffeurId, newAff.chauffeurNom)
    resetForm()
    showForm.value = false
  } catch (err: any) {
    submitError.value = err?.message ?? "Une erreur est survenue, l'affectation n'a pas été enregistrée."
  } finally {
    loading.value = false
  }
}

function resetForm() {
  Object.assign(newAff, { chauffeurId: '', chauffeurNom: '', tracteurId: '', tracteurPlaque: '', dateDebut: '' })
  alerteBlockage.value = ''
  submitError.value = ''
}

function confirmTerminer() {
  if (!terminerAff.value || !dateFin.value) return
  try {
    affStore.terminerAffectation(terminerAff.value.id, dateFin.value)
    tracStore.desassignerChauffeur(terminerAff.value.tracteurId)
    showTerminer.value = false
    dateFin.value = ''
    terminerAff.value = null
  } catch (err: any) {
    submitError.value = err?.message ?? "La fin d'affectation a échoué."
  }
}

function getAlertePermis(chauffeurId: string) {
  const profil = profStore.getByEmployeId(chauffeurId)
  return profil?.dateExpirationPermis && new Date(profil.dateExpirationPermis) < new Date()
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
const searchQuery  = ref('')
const activeScope  = ref('active')
const filterPermis = ref('')
const sortKey      = ref('')
const sortDir      = ref<'asc' | 'desc'>('asc')
const page         = ref(1)
const pageSize     = ref(15)

const scopeOptions = [
  { value: 'active',     label: 'Actives' },
  { value: 'historique', label: 'Historique' },
  { value: '',           label: 'Toutes les affectations' },
]

const columns = computed<ListColumn[]>(() => [
  { key: 'chauffeur', label: 'Chauffeur', sortable: true, width: 220 },
  { key: 'tracteur',  label: 'Tracteur',  sortable: true, width: 140 },
  { key: 'debut',     label: 'Début',     sortable: true, width: 120 },
  { key: 'fin',       label: 'Fin',       width: 120 },
  { key: 'duree',     label: 'Durée',     width: 90 },
  { key: 'permis',    label: 'Alerte permis', width: 140 },
  { key: 'statut',    label: 'Statut',    width: 110 },
  { key: 'actions',   label: 'Actions',   width: 100 },
])

watch([activeScope, filterPermis, searchQuery, pageSize], () => { page.value = 1 })

function resetFilters() {
  activeScope.value = 'active'; filterPermis.value = ''; searchQuery.value = ''; page.value = 1
}

const SORT_FIELD: Record<string, keyof AffectationChauffeur> = {
  chauffeur: 'chauffeurNom', tracteur: 'tracteurPlaque', debut: 'dateDebut',
}

const filtered = computed(() => {
  let rows = affStore.affectations.filter(a => {
    if (activeScope.value === 'active' && a.dateFin) return false
    if (activeScope.value === 'historique' && !a.dateFin) return false
    if (filterPermis.value) {
      const alerte = !a.dateFin && !!getAlertePermis(a.chauffeurId)
      if (filterPermis.value === 'alerte' && !alerte) return false
      if (filterPermis.value === 'ok' && alerte) return false
    }
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      if (!`${a.chauffeurNom} ${a.tracteurPlaque}`.toLowerCase().includes(q)) return false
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