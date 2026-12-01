<template>
  <div class="px-2 py-4 max-w-2xl mx-auto space-y-6">
    <!-- Header -->
    <div class="flex items-center gap-3">
      <MapPinned class="w-7 h-7 text-info" />
      <div>
        <h1 class="text-2xl font-bold text-card-foreground">{{ isEdit ? 'Modifier le site' : 'Nouveau site' }}</h1>
        <p class="text-sm text-muted-foreground">{{ isEdit ? 'Mise à jour des informations du site' : 'Enregistrer un nouveau site géographique' }}</p>
      </div>
    </div>

    <!-- Form -->
    <form @submit.prevent="handleSubmit" class="bg-card rounded border border-border p-6 space-y-5">
      <!-- Code -->
      <div>
        <label class="block text-sm font-medium text-card-foreground mb-1">Code <span class="text-danger">*</span></label>
        <input
          v-model="form.code"
          type="text"
          required
          placeholder="ex: GAR-TNR-01"
          @input="form.code = (form.code as string).toUpperCase()"
          class="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
        />
        <p v-if="codeError" class="text-danger text-xs mt-1">{{ codeError }}</p>
      </div>

      <!-- Nom complet -->
      <div>
        <label class="block text-sm font-medium text-card-foreground mb-1">Nom complet <span class="text-danger">*</span></label>
        <input
          v-model="form.nom"
          type="text"
          required
          placeholder="ex: Garage principal Antananarivo"
          class="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <!-- Ville & Région -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-card-foreground mb-1">Ville <span class="text-danger">*</span></label>
          <input
            v-model="form.ville"
            type="text"
            required
            placeholder="ex: Antananarivo"
            class="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-card-foreground mb-1">Région</label>
          <input
            v-model="form.region"
            type="text"
            placeholder="ex: Lagunes"
            class="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <!-- Type -->
      <div>
        <label class="block text-sm font-medium text-card-foreground mb-1">Type <span class="text-danger">*</span></label>
        <SearchableDropdown
          v-model="form.type"
          :items="optform_type"
          placeholder="Sélectionner un type"
        />
      </div>

      <!-- Latitude & Longitude -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-card-foreground mb-1">Latitude</label>
          <input
            v-model.number="form.latitude"
            type="number"
            step="any"
            placeholder="ex: 5.3600"
            class="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-card-foreground mb-1">Longitude</label>
          <input
            v-model.number="form.longitude"
            type="number"
            step="any"
            placeholder="ex: -4.0083"
            class="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <!-- Rayon géofence -->
      <div>
        <label class="block text-sm font-medium text-card-foreground mb-1">Rayon géofence (mètres)</label>
        <input
          v-model.number="form.rayon"
          type="number"
          min="50"
          max="50000"
          placeholder="500"
          class="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p class="text-xs text-muted-foreground mt-1">Par défaut : 500 m</p>
      </div>

      <!-- Type alerte -->
      <div>
        <label class="block text-sm font-medium text-card-foreground mb-1">Type d'alerte</label>
        <SearchableDropdown
          v-model="form.typeAlerte"
          :items="optform_typeAlerte"
          placeholder="Sélectionner…"
        />
      </div>

      <!-- Actif -->
      <div class="flex items-center gap-3">
        <input
          id="actif"
          v-model="form.actif"
          type="checkbox"
          class="w-4 h-4 text-info border-border rounded focus:ring-blue-500"
        />
        <label for="actif" class="text-sm font-medium text-card-foreground">Site actif</label>
      </div>

      <!-- Actions -->
      <div class="flex items-center justify-end gap-3 pt-2 border-t border-border">
        <router-link
          to="/fleet/sites"
          class="px-4 py-2 text-sm text-muted-foreground hover:text-card-foreground border border-border rounded transition-colors"
        >
          Annuler
        </router-link>
        <button
          type="submit"
          class="inline-flex items-center gap-2 bg-info hover:bg-info text-white px-5 py-2 rounded text-sm font-medium transition-colors"
        >
          <Save class="w-4 h-4" />
          {{ isEdit ? 'Mettre à jour' : 'Enregistrer' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import SearchableDropdown from '../../components/ui/SearchableDropdown.vue'
import type { DropdownItem } from '../../components/ui/SearchableDropdown.vue'
import { useRouter, useRoute } from 'vue-router'
import { MapPinned, Save } from 'lucide-vue-next'
import type { Site } from '../../types'
import { useSitesStore } from '../../stores/sites'

const router = useRouter()
const route = useRoute()
const siteStore = useSitesStore()

const isEdit = computed(() => !!route.params.id)
const codeError = ref('')

const form = ref({
  code: '',
  nom: '',
  ville: '',
  region: '',
  type: '',
  latitude: null as number | null,
  longitude: null as number | null,
  rayon: 500,
  typeAlerte: 'entree_sortie',
  actif: true,
})

onMounted(() => {
  if (isEdit.value) {
    const site = siteStore.getSiteById(route.params.id as string)
    if (site) {
      form.value = { ...form.value, ...site }
    }
  }
})

/** Normalise le formulaire vers la forme attendue par le store. */
function payloadSite(): Omit<Site, 'id'> {
  const f = form.value
  return {
    code: f.code,
    nom: f.nom,
    ville: f.ville,
    region: f.region || undefined,
    type: f.type as Site['type'],
    latitude: f.latitude ?? undefined,
    longitude: f.longitude ?? undefined,
    rayon: f.rayon,
    alerteType: (f.typeAlerte || undefined) as Site['alerteType'],
    actif: f.actif,
    createdAt: new Date().toISOString(),
  }
}

function handleSubmit() {
  codeError.value = ''

  // Check code uniqueness
  const existing = siteStore.sites.find(
    (s: any) => s.code === form.value.code && s.id !== route.params.id
  )
  if (existing) {
    codeError.value = 'Ce code est déjà utilisé par un autre site.'
    return
  }

  if (isEdit.value) {
    siteStore.updateSite(route.params.id as string, payloadSite())
  } else {
    siteStore.createSite(payloadSite())
  }

  router.push('/fleet/sites')
}

const optform_type: DropdownItem[] = [
          { id: 'Garage', label: "Garage" },
          { id: 'Dépôt chargement', label: "Dépôt chargement" },
          { id: 'Dépôt déchargement', label: "Dépôt déchargement" },
          { id: 'Zone à risque', label: "Zone à risque" },
          { id: 'Point de contrôle', label: "Point de contrôle" },
]

const optform_typeAlerte: DropdownItem[] = [
          { id: 'entree', label: "Entrée seulement" },
          { id: 'sortie', label: "Sortie seulement" },
          { id: 'entree_sortie', label: "Entrée & Sortie" },
]
</script>
