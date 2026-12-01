<template>
  <ListPageLayout
    title="Employés"
    :subtitle="`${store.employees.length} employé(s) enregistré(s)`"
    :columns="columns"
    :items="pageItems"
    :total="totalCount"
    :total-text="`${totalCount} employé(s)`"
    search-placeholder="Rechercher un employé..."
    :page-size-options="[15, 25, 50]"
    scope-label="Statut :"
    :scope-options="scopeOptions"
    v-model:scope="activeScope"
    v-model:search-query="searchQuery"
    v-model:sort-key="sortKey"
    v-model:sort-dir="sortDir"
    v-model:page="page"
    v-model:page-size="pageSize"
    @reset-filters="resetFilters"
    @open-card="openCard"
  >
    <template #header-actions>
      <div class="flex gap-2">
        <button :class="L.btnOutline" @click="showImport = true">
          <Upload class="w-4 h-4" /> Importer
        </button>
        <button :class="L.btnPrimary" @click="showCreate = true">
          <UserPlus class="w-4 h-4" /> Nouvel employé
        </button>
      </div>
    </template>

    <!-- KPIs -->
    <template #above-table>
      <div class="grid grid-cols-4 gap-2.5 mb-3.5 max-md:grid-cols-2">
        <!-- Total -->
        <div :class="kpiItem">
          <div :class="kpiIcon" class="bg-[#1a3c6e]/10">
            <Users class="w-[18px] h-[18px] text-[#1a3c6e]" />
          </div>
          <div>
            <div :class="kpiVal">{{ store.employees.length }}</div>
            <div :class="kpiLbl">Total</div>
          </div>
        </div>
        <!-- Actifs -->
        <div :class="kpiItem">
          <div :class="kpiIcon" class="bg-success-bg">
            <UserCheck class="w-[18px] h-[18px] text-success" />
          </div>
          <div>
            <div :class="kpiVal">{{ activeCount }}</div>
            <div :class="kpiLbl">Actifs</div>
          </div>
        </div>
        <!-- Chauffeurs -->
        <div :class="kpiItem">
          <div :class="kpiIcon" class="bg-info-bg">
            <Truck class="w-[18px] h-[18px] text-info" />
          </div>
          <div>
            <div :class="kpiVal">{{ chauffeurCount }}</div>
            <div :class="kpiLbl">Chauffeurs</div>
          </div>
        </div>
        <!-- Sortis -->
        <div :class="kpiItem">
          <div :class="kpiIcon" class="bg-danger-bg">
            <UserX class="w-[18px] h-[18px] text-danger" />
          </div>
          <div>
            <div :class="kpiVal">{{ sortiCount }}</div>
            <div :class="kpiLbl">Sortis</div>
          </div>
        </div>
      </div>

      <ImportWizardModal
        v-if="showImport"
        :open="showImport"
        :config="employeeImportConfig"
        @close="showImport = false"
        @imported="showImport = false"
      />
    </template>

    <!-- Filtres -->
    <template #filters>
      <div :class="L.fpField">
        <label :class="L.fpFieldLabel">Société</label>
        <SearchableDropdown
          v-model="fSociete"
          :items="optfSociete"
          placeholder="Toutes les sociétés"
          compact
        />
      </div>
      <div :class="L.fpField">
        <label :class="L.fpFieldLabel">Fonction</label>
        <SearchableDropdown
          v-model="fFonction"
          :items="optfFonction"
          placeholder="Toutes les fonctions"
          compact
        />
      </div>
      <button
        class="mt-auto py-[7px] bg-transparent border-0 text-xs text-muted-foreground cursor-pointer text-left hover:text-[#1a3c6e]"
        @click="resetFilters"
      >
        Réinitialiser
      </button>
    </template>

    <!-- Cellule : Employé -->
    <template #cell-employee="{ item }">
      <div class="flex items-center gap-2.5">
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
          :style="{ background: item.avatarBg, color: item.avatarText }"
        >
          {{ item.initials }}
        </div>
        <div class="min-w-0">
          <div class="font-medium text-sm truncate flex items-center gap-1.5">
            <button
              class="hover:text-[#1a3c6e] hover:underline transition-colors text-left bg-transparent border-0 p-0 cursor-pointer"
              @click="openCard(item)"
            >{{ item.name }}</button>
            <Truck
              v-if="item.fonction === 'Chauffeur'"
              class="w-3.5 h-3.5 text-info shrink-0"
              title="Chauffeur"
            />
          </div>
          <div class="text-xs text-muted-foreground truncate">{{ item.fonction || item.jobTitle }}</div>
        </div>
      </div>
    </template>

    <!-- Cellule : Matricule -->
    <template #cell-code="{ item }">
      <span class="font-mono text-xs font-semibold text-[#1a3c6e]">{{ item.code }}</span>
    </template>

    <!-- Cellule : CIN -->
    <template #cell-cin="{ item }">
      <span class="font-mono text-xs text-muted-foreground">{{ item.cin || '—' }}</span>
    </template>

    <!-- Cellule : Société -->
    <template #cell-societe="{ item }">
      <span class="text-xs text-muted-foreground truncate">{{ item.societe || '—' }}</span>
    </template>

    <!-- Cellule : Fonction -->
    <template #cell-fonction="{ item }">
      <span
        class="text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap"
        :class="fonctionBadge(item.fonction)"
      >
        {{ item.fonction || '—' }}
      </span>
    </template>

    <!-- Cellule : Date embauche -->
    <template #cell-hireDate="{ item }">
      <span class="text-muted-foreground text-xs">{{ item.hireDate }}</span>
    </template>

    <!-- Cellule : Statut -->
    <template #cell-status="{ item }">
      <span
        class="text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap"
        :class="statusPill(item.status)"
      >
        {{ statusLabel(item.status) }}
      </span>
    </template>

    <!-- Aperçu rapide -->
    <template #details-panel="{ item }">
      <div class="flex flex-col gap-3.5">
        <div class="flex items-center gap-2.5">
          <div
            class="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
            :style="{ background: item.avatarBg, color: item.avatarText }"
          >
            {{ item.initials }}
          </div>
          <div class="min-w-0">
            <div class="text-sm font-semibold text-foreground truncate flex items-center gap-1.5">
              {{ item.name }}
              <Truck v-if="item.fonction === 'Chauffeur'" class="w-3.5 h-3.5 text-info shrink-0" />
            </div>
            <div class="text-xs text-muted-foreground">{{ item.fonction || item.jobTitle }}</div>
          </div>
        </div>
        <div>
          <span
            class="text-xs font-semibold px-2.5 py-1 rounded-full"
            :class="statusPill(item.status)"
          >
            {{ statusLabel(item.status) }}
          </span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div><div class="text-muted-foreground text-xs">Matricule</div>{{ item.code }}</div>
          <div><div class="text-muted-foreground text-xs">CIN</div>{{ item.cin || '—' }}</div>
          <div><div class="text-muted-foreground text-xs">Société</div>{{ item.societe || '—' }}</div>
          <div><div class="text-muted-foreground text-xs">Fonction</div>{{ item.fonction || '—' }}</div>
          <div><div class="text-muted-foreground text-xs">Embauche</div>{{ item.hireDate }}</div>
        </div>
        <div v-if="item.email" class="text-xs">
          <div class="text-muted-foreground text-xs">Email</div>{{ item.email }}
        </div>
        <button :class="L.btnPrimary" class="w-full justify-center" @click="openCard(item)">
          Ouvrir la fiche
        </button>
      </div>
    </template>

    <template #empty>
      <Users class="w-8 h-8" />
      <p class="text-sm">Aucun employé trouvé.</p>
    </template>

    <EmployeeFormModal v-model="showCreate" />

    <EmployeeCard
      v-if="openCardId !== null"
      :employees="store.employees"
      :employee-id="openCardId"
      @close="openCardId = null"
    />
  </ListPageLayout>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import SearchableDropdown from '../../components/ui/SearchableDropdown.vue'
import type { DropdownItem } from '../../components/ui/SearchableDropdown.vue'
import { UserPlus, Upload, Users, UserCheck, UserX, Truck } from 'lucide-vue-next'
import ImportWizardModal from '../../components/shared/import/ImportWizardModal.vue'
import { buildEmployeeImportConfig } from '../../components/shared/import/configs/employeeImportConfig'
import { ListPageLayout } from '../../components'
import type { ListColumn } from '../../components/shared/ListPageLayout.vue'
import EmployeeFormModal from '../../components/employees/EmployeeFormModal.vue'
import EmployeeCard from '../../components/employees/EmployeeCard.vue'
import * as L from '../../lib/listClasses'
import { useEmployeeStore } from '../../stores/employees'
import type { Employee } from '../../types'

const store = useEmployeeStore()

// ── KPI style tokens ──────────────────────────────────────────────────────────
const kpiItem = 'bg-card border border-border rounded px-3.5 py-3 flex items-center gap-3'
const kpiIcon = 'w-9 h-9 rounded flex items-center justify-center shrink-0'
const kpiVal  = 'text-[22px] font-bold leading-none'
const kpiLbl  = 'text-xs text-muted-foreground mt-0.5'

// ── Modal flags ───────────────────────────────────────────────────────────────
const showCreate = ref(false)
const showImport = ref(false)
const employeeImportConfig = buildEmployeeImportConfig()
const openCardId = ref<string | null>(null)

function openCard(item: Employee) { openCardId.value = item.id }

// ── KPI computed counts ───────────────────────────────────────────────────────
const activeCount    = computed(() => store.employees.filter((e: any) => e.status === 'actif').length)
const chauffeurCount = computed(() => store.employees.filter((e: any) => e.fonction === 'Chauffeur').length)
const sortiCount     = computed(() => store.employees.filter((e: any) => e.status === 'sorti').length)

// ── Status helpers ────────────────────────────────────────────────────────────
type GTDStatus = 'actif' | 'suspendu' | 'sorti' | 'en_conge'

function statusLabel(s: GTDStatus | string): string {
  const m: Record<string, string> = {
    actif:    'Actif',
    suspendu: 'Suspendu',
    sorti:    'Sorti',
    en_conge: 'En congé',
  }
  return m[s] ?? s
}

function statusPill(s: GTDStatus | string): string {
  const m: Record<string, string> = {
    actif:    'bg-success-bg text-success',
    suspendu: 'bg-warning-bg text-warning',
    sorti:    'bg-danger-bg text-danger',
    en_conge: 'bg-info-bg text-info',
  }
  return m[s] ?? 'bg-muted text-muted-foreground'
}

// ── Fonction badge ────────────────────────────────────────────────────────────
function fonctionBadge(f: string): string {
  const m: Record<string, string> = {
    'Chauffeur':  'bg-info-bg text-info',
    'RH':         'bg-primary/10 text-primary',
    'Direction':  'bg-warning-bg text-warning',
    'Opérations': 'bg-success-bg text-success',
    'Logistique': 'bg-info-bg text-info',
    'Commercial': 'bg-info-bg text-info',
    'Maintenance':'bg-warning-bg text-warning',
    'Comptabilité':'bg-danger-bg text-danger',
  }
  return m[f] ?? 'bg-muted text-muted-foreground'
}

// ── Table columns ─────────────────────────────────────────────────────────────
const columns = computed<ListColumn[]>(() => [
  { key: 'code',     label: 'Matricule', sortable: true,  hideable: false, width: 110 },
  { key: 'employee', label: 'Employé',   sortable: true,  width: 240 },
  { key: 'cin',      label: 'CIN',       sortable: false, width: 130 },
  { key: 'societe',  label: 'Société',   sortable: true,  width: 190 },
  { key: 'fonction', label: 'Fonction',  sortable: true,  width: 150 },
  { key: 'hireDate', label: 'Embauche',  sortable: true,  width: 120 },
  { key: 'status',   label: 'Statut',    width: 120 },
])

// ── Scope (tab bar) ───────────────────────────────────────────────────────────
const scopeOptions = [
  { value: '',         label: 'Tous' },
  { value: 'actif',    label: 'Actifs' },
  { value: 'en_conge', label: 'En congé' },
  { value: 'suspendu', label: 'Suspendus' },
  { value: 'sorti',    label: 'Sortis' },
]
const activeScope = ref('')

// ── Filter state ──────────────────────────────────────────────────────────────
const fSociete    = ref('')
const fFonction   = ref('')
const searchQuery = ref('')
const sortKey     = ref('')
const sortDir     = ref<'asc' | 'desc'>('asc')
const page        = ref(1)
const pageSize    = ref(15)

watch([activeScope, fSociete, fFonction, searchQuery, pageSize], () => { page.value = 1 })

function resetFilters() {
  fSociete.value = ''
  fFonction.value = ''
  searchQuery.value = ''
  activeScope.value = ''
  page.value = 1
}

// ── Filtered + sorted rows ────────────────────────────────────────────────────
const filtered = computed(() => {
  let rows = store.employees.filter((e: any) => {
    if (activeScope.value && e.status !== activeScope.value) return false
    if (fSociete.value && e.societe !== fSociete.value) return false
    if (fFonction.value && e.fonction !== fFonction.value) return false
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      if (
        !e.name?.toLowerCase().includes(q) &&
        !e.code?.toLowerCase().includes(q) &&
        !e.cin?.toLowerCase().includes(q) &&
        !e.fonction?.toLowerCase().includes(q)
      ) return false
    }
    return true
  })

  if (sortKey.value) {
    const fieldMap: Record<string, string> = {
      code:     'code',
      employee: 'name',
      societe:  'societe',
      fonction: 'fonction',
      hireDate: 'hireDate',
    }
    const f = fieldMap[sortKey.value]
    if (f) {
      rows = [...rows].sort((a: any, b: any) => {
        const cmp = String(a[f] ?? '').localeCompare(String(b[f] ?? ''))
        return sortDir.value === 'asc' ? cmp : -cmp
      })
    }
  }
  return rows
})

const totalCount = computed(() => filtered.value.length)
const pageItems  = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

const optfSociete: DropdownItem[] = [
          { id: 'GTD', label: "GTD" },
          { id: 'Logistics Sarl', label: "Logistics Sarl" },
          { id: 'Damdjee Nadir Transporteur', label: "Damdjee Nadir Transporteur" },
]

const optfFonction: DropdownItem[] = [
          { id: 'Chauffeur', label: "Chauffeur" },
          { id: 'RH', label: "RH" },
          { id: 'Opérations', label: "Opérations" },
          { id: 'Comptabilité', label: "Comptabilité" },
          { id: 'Direction', label: "Direction" },
          { id: 'Logistique', label: "Logistique" },
          { id: 'Commercial', label: "Commercial" },
          { id: 'Maintenance', label: "Maintenance" },
]
</script>