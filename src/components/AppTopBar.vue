<template>
  <!-- ── BARRE 1 : TopBar (sombre) ── -->
  <div class="bg-header text-header-foreground shrink-0 relative z-60">
    <div class="flex items-center justify-between px-4 py-2">
      <h1 class="text-base font-semibold">{{ t('nav.app_name') }}</h1>

      <div v-if="!searchOpen" class="flex items-center gap-2">
        <button
          type="button"
          class="p-2 hover:bg-white/10 rounded flex items-center gap-2 group"
          :title="t('topbar.search_placeholder')"
          @click="openSearch"
        >
          <Search class="w-4 h-4" />
          <span class="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-gray-300 bg-white/10 rounded border border-white/20 group-hover:border-white/30">
            Ctrl+K
          </span>
        </button>

        <button
          type="button"
          class="hidden md:block p-2 hover:bg-white/10 rounded"
          :title="navMode === 'topbar' ? 'Afficher la barre latérale' : 'Afficher le menu en haut'"
          @click="toggleNavMode"
        >
          <PanelLeft v-if="navMode === 'topbar'" class="w-4 h-4" />
          <PanelTop v-else class="w-4 h-4" />
        </button>

        <div class="relative">
          <button
            type="button"
            class="p-2 hover:bg-white/10 rounded relative"
            :title="t('topbar.notifications')"
            @click.stop="toggleDropdown('notif')"
          >
            <Bell class="w-4 h-4" />
            <span
              v-if="notifStore.unreadCount > 0"
              class="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-destructive text-white text-[10px] font-semibold leading-4 text-center"
            >{{ notifStore.unreadCount }}</span>
          </button>
          <div
            v-if="activeDropdown === 'notif'"
            class="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1rem)] bg-white text-gray-900 rounded-lg shadow-lg z-50 overflow-hidden"
            @click.stop
          >
            <div class="flex items-center justify-between px-3 py-2 border-b border-gray-200">
              <span class="text-xs font-semibold uppercase text-gray-500">Notifications</span>
              <button
                v-if="notifStore.unreadCount > 0"
                type="button"
                class="text-xs text-primary hover:underline cursor-pointer"
                @click="notifStore.markAllAsRead()"
              >
                Tout marquer lu
              </button>
            </div>
            <div class="max-h-80 overflow-y-auto divide-y divide-gray-200 text-sm">
              <div
                v-for="n in notifStore.notifications"
                :key="n.id"
                class="flex gap-2.5 px-3 py-2 cursor-pointer hover:bg-gray-100"
                :class="{ 'bg-primary/10': !n.read }"
                @click="notifStore.markAsRead(n.id)"
              >
                <span class="w-2 h-2 rounded-full shrink-0 mt-1.5" :class="NOTIF_DOT[n.type] ?? NOTIF_DOT.system"></span>
                <div class="flex-1 min-w-0">
                  <div class="font-medium truncate">{{ n.title }}</div>
                  <div class="text-xs text-gray-600 truncate">{{ n.message }}</div>
                  <div class="text-[11px] text-gray-500">{{ n.date }}</div>
                </div>
              </div>
              <div v-if="notifStore.notifications.length === 0" class="p-4 text-center text-gray-500">
                Aucune notification
              </div>
            </div>
          </div>
        </div>

        <button type="button" class="p-2 hover:bg-white/10 rounded" :title="t('topbar.settings')">
          <Settings class="w-4 h-4" />
        </button>

        <div class="relative">
          <button
            type="button"
            class="p-2 hover:bg-white/10 rounded flex items-center gap-1 text-sm"
            :title="t('topbar.language')"
            @click.stop="toggleDropdown('lang')"
          >
            <Globe class="w-4 h-4" />
            <span class="uppercase text-xs font-medium">{{ locale }}</span>
          </button>
          <div
            v-if="activeDropdown === 'lang'"
            class="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg z-50 overflow-hidden"
            @click.stop
          >
            <button
              v-for="l in LANGS"
              :key="l.code"
              type="button"
              class="w-full px-4 py-2 text-left text-sm transition-colors flex items-center justify-between cursor-pointer"
              :class="locale === l.code ? 'bg-primary/10 text-primary font-medium' : 'text-gray-700 hover:bg-gray-100'"
              @click="switchLanguage(l.code)"
            >
              {{ l.label }}
              <span v-if="locale === l.code" class="text-primary">✓</span>
            </button>
          </div>
        </div>

        <div class="relative">
          <button
            type="button"
            class="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold text-sm ml-1 hover:opacity-80 transition-opacity cursor-pointer"
            :title="user?.name"
            @click.stop="toggleDropdown('user')"
          >
            {{ userInitial }}
          </button>
          <div
            v-if="activeDropdown === 'user'"
            class="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg z-50 overflow-hidden"
            @click.stop
          >
            <div class="px-4 py-3 border-b border-gray-200">
              <p class="text-sm font-semibold text-gray-900 truncate">{{ user?.name }}</p>
              <p class="text-xs text-gray-500 truncate">{{ roleLabel }}<template v-if="user?.entityName"> · {{ user?.entityName }}</template></p>
            </div>
            <button
              type="button"
              class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 transition-colors flex items-center gap-2 cursor-pointer"
              @click="goToProfile"
            >
              <CircleUser class="w-4 h-4" /> Mon profil
            </button>
            <button
              type="button"
              class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 transition-colors flex items-center gap-2 cursor-pointer"
              @click="handleLogout"
            >
              <LogOut class="w-4 h-4" /> {{ t('topbar.logout') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Recherche -->
      <div v-else class="flex items-center gap-2 flex-1 justify-end">
        <input
          ref="searchInput"
          class="w-60 bg-white/10 text-white rounded px-3 py-1.5 text-sm outline-none placeholder:text-gray-400"
          type="text"
          :placeholder="t('topbar.search_placeholder')"
          v-model="searchQuery"
          @keydown.escape="closeSearch"
        />
        <button type="button" class="p-2 hover:bg-white/10 rounded" @click="closeSearch"><X class="w-4 h-4" /></button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Search, Bell, Settings, CircleUser, Globe, LogOut, X, PanelLeft, PanelTop } from 'lucide-vue-next'
import { useNavLayout } from '../composables/useNavLayout'
import { useAuthStore } from '../stores/auth'
import { useNotificationStore } from '../stores/notifications'
import type { AuthUser } from '../types'

const props = defineProps<{ user: AuthUser | null }>()

const router       = useRouter()
const auth         = useAuthStore()
const notifStore   = useNotificationStore()
const { t, locale } = useI18n()

const NOTIF_DOT: Record<string, string> = {
  leave:   'bg-primary',
  mission: 'bg-info',
  expense: 'bg-warning',
  system:  'bg-neutral',
}

const roleLabel = computed(() => {
  const map: Record<string, string> = {
    admin:    'Administrateur',
    manager:  'Gestionnaire',
    driver:   'Chauffeur',
    viewer:   'Observateur',
  }
  return map[auth.role ?? ''] ?? ''
})

const activeDropdown = ref<'user' | 'notif' | 'lang' | null>(null)
const { mode: navMode, toggleMode: toggleNavMode } = useNavLayout()
const LANGS = [{ code: 'fr' as const, label: 'Français' }, { code: 'en' as const, label: 'English' }]
const userInitial = computed(() => (props.user?.name ?? '?').charAt(0).toUpperCase())
const searchOpen     = ref(false)
const searchQuery    = ref('')
const searchInput    = ref<HTMLInputElement | null>(null)

function toggleDropdown(name: 'user' | 'notif' | 'lang') {
  activeDropdown.value = activeDropdown.value === name ? null : name
}

function switchLanguage(lang: 'fr' | 'en') {
  locale.value = lang
  localStorage.setItem('gtd-locale', lang)
  activeDropdown.value = null
}

function goToProfile() {
  activeDropdown.value = null
  /* La route 'profile' n'existe pas : le routeur expose 'hr-profile' et
     'employee-profile'. Le côté est déterminé par le rôle. */
  router.push({ name: auth.isHRSide ? 'hr-profile' : 'employee-profile' })
}

async function openSearch() {
  searchOpen.value = true; await nextTick(); searchInput.value?.focus()
}
function closeSearch() { searchOpen.value = false; searchQuery.value = '' }

function handleLogout() {
  activeDropdown.value = null; auth.logout(); router.push({ name: 'login' })
}

function onDocClick()              { activeDropdown.value = null }
function onKeydown(e: KeyboardEvent) {
  if (e.ctrlKey && e.key === 'k') { e.preventDefault(); openSearch() }
  if (e.key === 'Escape')         { closeSearch(); activeDropdown.value = null }
}

onMounted(() => { document.addEventListener('click', onDocClick); document.addEventListener('keydown', onKeydown) })
onUnmounted(() => { document.removeEventListener('click', onDocClick); document.removeEventListener('keydown', onKeydown) })
</script>
