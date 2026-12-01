<template>
  <div class="min-h-screen flex items-center justify-center bg-muted/50 p-4">
    <div class="w-full max-w-md bg-card rounded-lg">
      <div class="text-center space-y-4 p-6">
        <div class="flex justify-center">
          <img src="@/assets/logo-gtd.png" class="h-12 w-auto object-contain" alt="GTD Logo" />
        </div>
        <h1 class="text-2xl font-semibold text-card-foreground">{{ t('login.title') }}</h1>
        <p class="text-sm text-muted-foreground">{{ t('login.subtitle') }}</p>
      </div>

      <div class="space-y-6 px-6 pb-6">
        <form class="space-y-4" @submit.prevent="handleLogin">
          <p v-if="error" class="text-sm text-destructive bg-destructive/10 border border-destructive/30 px-3 py-2 rounded">{{ error }}</p>

          <div class="space-y-2">
            <label for="userCode" :class="labelClass">{{ t('login.username') }}</label>
            <input
              id="userCode"
              v-model="userCode"
              type="text"
              placeholder="USER001"
              autocomplete="username"
              :class="inputClass"
            />
          </div>

          <div class="space-y-2">
            <label for="password" :class="labelClass">{{ t('login.password') }}</label>
            <div class="relative">
              <input
                id="password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="••••••••"
                autocomplete="current-password"
                :class="[inputClass, 'pr-10']"
              />
              <button
                type="button"
                tabindex="-1"
                class="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="h-4 w-4" />
                <Eye v-else class="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            class="w-full h-9 px-4 bg-primary text-primary-foreground rounded text-sm font-medium cursor-pointer transition hover:opacity-90 flex items-center justify-center gap-2"
          >
            <LogIn class="h-4 w-4" />
            {{ t('login.submit') }}
          </button>
        </form>

        <!-- Comptes de démonstration (retiré en production) -->
        <section class="space-y-2">
          <h2 class="text-sm font-medium text-card-foreground">{{ t('login.role_label') }}</h2>
          <p class="text-xs text-muted-foreground">{{ t('login.demo_hint') }}</p>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="role in ROLES" :key="role.value"
              type="button"
              class="text-left rounded border px-3 py-2 transition hover:border-primary cursor-pointer"
              :class="selectedRole === role.value ? 'border-primary bg-primary/5' : 'border-border'"
              @click="selectedRole = role.value"
            >
              <span class="block text-sm font-medium text-card-foreground">{{ role.label }}</span>
              <span class="block text-xs text-muted-foreground">{{ role.sub }}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Eye, EyeOff, LogIn } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import type { UserRole } from '../types'

const router   = useRouter()
const auth     = useAuthStore()
const { t }    = useI18n()

const userCode     = ref('')
const password     = ref('')
const showPassword = ref(false)
const selectedRole = ref<UserRole>('admin')
const error        = ref('')

// ── Classes du design system ─────────────────────────────────
const labelClass = 'block text-sm font-medium text-card-foreground'
const inputClass = 'w-full h-9 min-w-0 px-3 py-1.5 border border-border rounded text-sm text-card-foreground bg-card focus:outline-none focus:border-primary'

const ROLES = [
  { value: 'admin'       as UserRole, label: 'Administrateur',          sub: 'Accès complet Personnel + Flotte' },
  { value: 'rh'          as UserRole, label: 'RH',                      sub: 'Module Personnel complet' },
  { value: 'operations'  as UserRole, label: 'Gestionnaire Opérations', sub: 'Module Flotte complet' },
  { value: 'maintenance' as UserRole, label: 'Maintenance',             sub: 'Flotte : lecture + diagnostics' },
  { value: 'chauffeur'   as UserRole, label: 'Chauffeur',               sub: 'Espace personnel uniquement' },
]

function handleLogin() {
  if (!userCode.value || !password.value) {
    error.value = t('login.error_fields')
    return
  }
  error.value = ''
  auth.login(selectedRole.value, userCode.value)
  router.push(auth.isHRSide ? { name: 'hr-dashboard' } : { name: 'employee-dashboard' })
}
</script>
