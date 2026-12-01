<script setup lang="ts">
/**
 * Coquille de page principale (calquée sur le DashboardLayout d'UCODIS).
 *
 * AppTopBar (barre sombre) au-dessus d'une zone `#below-topbar` qui contient
 * la navigation puis le contenu. Deux dispositions au choix de l'utilisateur :
 *  - « barre du haut » : onglets de modules avec menus déroulants, pas de barre latérale ;
 *  - « barre latérale » : barre de modules + menu latéral du module.
 * Les fiches (CardModalShell / CreateModalShell) se téléportent dans
 * `#below-topbar` et le recouvrent, en gardant seulement la barre sombre visible.
 */
import AppTopBar from '../components/AppTopBar.vue'
import AppNavBar from '../components/AppNavBar.vue'
import AppSidebar from '../components/AppSidebar.vue'
import { useAuthStore } from '../stores/auth'
import { useNavLayout } from '../composables/useNavLayout'

const auth = useAuthStore()
const { mode } = useNavLayout()
</script>

<template>
  <div class="flex flex-col h-screen overflow-hidden bg-white">
    <AppTopBar :user="auth.user" />
    <div id="below-topbar" class="flex flex-col flex-1 min-h-0 relative">
      <AppNavBar />
      <div class="flex flex-1 min-h-0">
        <AppSidebar v-if="mode === 'sidebar'" />
        <main
          class="flex-1 min-w-0 flex flex-col overflow-hidden"
          :class="mode === 'sidebar' ? 'px-0 sm:px-2 md:px-4' : 'px-0 sm:px-2 md:px-4 lg:px-14 xl:px-16'"
        >
          <div class="flex-1 min-h-0 overflow-y-auto bg-white dashboard-scroll">
            <slot />
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard-scroll::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
.dashboard-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.dashboard-scroll::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 4px;
}
.dashboard-scroll::-webkit-scrollbar-thumb:hover {
  background: var(--color-muted-foreground);
}
</style>
