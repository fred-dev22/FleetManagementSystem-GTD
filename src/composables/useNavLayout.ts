import { computed, ref, type Component } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import {
  Building, CalendarClock, CalendarDays, CalendarOff, PackageSearch, CalendarRange,
  ClipboardCheck, ClipboardList, Coins, Cpu, FileText, Fuel, Gauge, LayoutDashboard,
  LayoutGrid, Link2, MapPin, MapPinned, Network, Package, PieChart, Plane, Receipt,
  Settings, ShieldAlert, ShieldCheck, Truck, UserCheck, UserCheck2, Users, Wrench,
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useNavigationStore } from '../stores/navigation'
import { useAbsenceStore } from '../stores/absences'

export type NavLayoutMode = 'topbar' | 'sidebar'

export interface NavItem {
  label: string
  icon: Component
  to: RouteLocationRaw & { name?: string }
  badge?: number
  badgeOrange?: boolean
  forceActive?: boolean
}
export interface NavGroup { label: string; items: NavItem[] }
export interface NavModule {
  key: string
  label: string
  defaultRoute: string
  groups: NavGroup[]
}

const STORAGE_KEY = 'gtd:nav-layout'

function storedMode(): NavLayoutMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'sidebar' ? 'sidebar' : 'topbar'
  } catch {
    return 'topbar'
  }
}

/** État partagé : le choix de disposition survit à la navigation et au rechargement. */
const mode = ref<NavLayoutMode>(storedMode())

function normalizePath(path: string): string {
  const trimmed = path.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

export function useNavLayout() {
  const route = useRoute()
  const router = useRouter()
  const auth = useAuthStore()
  const navStore = useNavigationStore()
  const absenceStore = useAbsenceStore()

  const pendingCount = computed(() => absenceStore.pendingLeaves.length)
  const myPendingCount = computed(() => absenceStore.myPendingLeaves.length)

  const modules = computed<NavModule[]>(() => {
    if (!auth.isHRSide) {
      const groups: NavGroup[] = [
        { label: 'Mon espace', items: [
          { icon: LayoutDashboard, label: 'Tableau de bord', to: { name: 'employee-dashboard' } },
          { icon: CalendarRange, label: 'Mon planning', to: { name: 'employee-planning' } },
        ] },
        { label: 'Mes demandes', items: [
          { icon: CalendarOff, label: 'Congés & Absences', to: { name: 'employee-absences' }, badge: myPendingCount.value },
          { icon: Plane, label: 'Mes missions', to: { name: 'employee-missions' } },
          { icon: Receipt, label: 'Notes de frais', to: { name: 'employee-expenses' } },
        ] },
      ]
      if (auth.isValidator) {
        groups.push({ label: 'Mon équipe', items: [
          { icon: ClipboardCheck, label: 'À valider', to: { name: 'employee-to-validate' }, badge: pendingCount.value, badgeOrange: true },
          { icon: Users, label: 'Membres', to: { name: 'employee-team' } },
          { icon: PieChart, label: 'Soldes équipe', to: { name: 'team-balances' } },
        ] })
      }
      return [{ key: 'administration', label: 'Mon espace', defaultRoute: 'employee-dashboard', groups }]
    }

    return [
      {
        key: 'administration', label: 'Personnel', defaultRoute: 'hr-dashboard',
        groups: [
          { label: 'Tableau de bord', items: [
            { icon: LayoutDashboard, label: "Vue d'ensemble", to: { name: 'hr-dashboard' } },
            { icon: CalendarRange, label: 'Mon planning', to: { name: 'hr-planning' } },
          ] },
          { label: 'Congés & Absences', items: [
            { icon: CalendarOff, label: 'Demandes', to: { name: 'hr-absences' }, badge: pendingCount.value },
            { icon: PieChart, label: 'Soldes', to: { name: 'hr-leave-balances' } },
          ] },
          { label: 'Personnel', items: [
            { icon: Users, label: 'Employés', to: { name: 'hr-employees' } },
            { icon: Building, label: 'Départements', to: { name: 'hr-entities' }, forceActive: route.name === 'hr-entity-detail' },
            { icon: Network, label: 'Organigramme', to: { name: 'hr-org-chart' } },
          ] },
          { label: 'RH', items: [
            { icon: Plane, label: 'Missions', to: { name: 'hr-missions' } },
            { icon: Receipt, label: 'Frais', to: { name: 'hr-expenses' } },
          ] },
          { label: 'Configuration', items: [
            { icon: CalendarDays, label: 'Calendrier', to: { name: 'hr-config-calendar' } },
            { icon: Coins, label: 'Frais de mission', to: { name: 'hr-config-mission-fees' } },
          ] },
        ],
      },
      {
        key: 'fleet', label: 'Flotte', defaultRoute: 'fleet-dashboard',
        groups: [
          { label: 'Tableau de bord', items: [
            { icon: LayoutDashboard, label: "Vue d'ensemble", to: { name: 'fleet-dashboard' } },
            { icon: MapPin, label: 'Carte temps réel', to: { name: 'fleet-carte' } },
          ] },
          { label: 'Exploitation', items: [
            { icon: Package, label: 'Voyages', to: { name: 'fleet-voyages' } },
            { icon: ShieldAlert, label: 'Conformité', to: { name: 'fleet-ecarts' } },
            { icon: Fuel, label: 'Carburant', to: { name: 'fleet-carburant' } },
          ] },
          { label: 'Parc véhicules', items: [
            { icon: Truck, label: 'Véhicules', to: { name: 'fleet-vehicules' } },
            { icon: ClipboardList, label: 'État de flotte', to: { name: 'fleet-etat-flotte' } },
            { icon: ClipboardCheck, label: 'Contrôles', to: { name: 'fleet-controles' } },
            { icon: ShieldCheck, label: 'Départs', to: { name: 'fleet-autorisations' } },
            { icon: ShieldAlert, label: 'Assurances', to: { name: 'fleet-assurances' } },
            { icon: UserCheck2, label: 'Conducteurs', to: { name: 'fleet-conducteurs' } },
            { icon: Link2, label: 'Attelages', to: { name: 'fleet-attelages' } },
            { icon: UserCheck, label: 'Affectations', to: { name: 'fleet-affectations' } },
          ] },
          { label: 'Suivi & Télémétrie', items: [
            { icon: Cpu, label: 'Télémétrie', to: { name: 'fleet-telemetrie' } },
          ] },
          { label: 'Sites & Géofences', items: [
            { icon: MapPinned, label: 'Sites', to: { name: 'fleet-sites' } },
          ] },
          { label: 'Documents', items: [
            { icon: FileText, label: 'Documents', to: { name: 'fleet-documents' } },
          ] },
          { label: 'Paramétrage', items: [
            { icon: Settings, label: 'Configuration', to: { name: 'fleet-configuration' } },
          ] },
        ],
      },
      {
        key: 'maintenance', label: 'Maintenance', defaultRoute: 'maintenance-dashboard',
        groups: [
          { label: 'Tableau de bord', items: [
            { icon: LayoutGrid, label: "Vue d'ensemble", to: { name: 'maintenance-dashboard' } },
          ] },
          { label: 'Atelier', items: [
            { icon: Wrench, label: 'Interventions', to: { name: 'maintenance-ordres' } },
            { icon: CalendarClock, label: 'Échéances', to: { name: 'maintenance-echeances' } },
            { icon: ClipboardList, label: 'Charge atelier', to: { name: 'maintenance-atelier' } },
            { icon: Users, label: 'Équipe mobile', to: { name: 'maintenance-equipe-mobile' } },
          ] },
          { label: 'Suivi & Fiabilité', items: [
            { icon: Gauge, label: 'Fiabilité', to: { name: 'maintenance-fiabilite' } },
            { icon: CalendarOff, label: 'Immobilisations', to: { name: 'maintenance-indisponibilites' } },
          ] },
          { label: 'Paramétrage', items: [
            { icon: ClipboardList, label: "Plans d'entretien", to: { name: 'maintenance-plans' } },
            { icon: PackageSearch, label: 'Achats & stock', to: { name: 'maintenance-achats' } },
            { icon: Settings, label: 'Paramètres atelier', to: { name: 'maintenance-parametres' } },
          ] },
        ],
      },
    ]
  })

  const currentMenu = computed<NavModule | null>(
    () => modules.value.find((m) => m.key === navStore.activeModule) ?? modules.value[0] ?? null,
  )

  /** Une route nommée absente ne doit pas faire planter le menu : l'entrée est grisée. */
  function isAvailable(item: NavItem): boolean {
    const name = item.to.name
    return !name || router.hasRoute(name)
  }

  function pathOf(item: NavItem): string {
    try { return normalizePath(router.resolve(item.to).path) } catch { return '' }
  }

  function isRouteMatch(target: string): boolean {
    if (!target) return false
    const current = normalizePath(route.path)
    return current === target || current.startsWith(`${target}/`)
  }

  /** Parmi les entrées d'un module, seule la correspondance la plus précise est active. */
  function isItemActive(menu: NavModule, item: NavItem): boolean {
    if (item.forceActive) return true
    if (!isAvailable(item)) return false
    const path = pathOf(item)
    if (!isRouteMatch(path)) return false
    return !menu.groups.some((g) =>
      g.items.some((other) => {
        if (other === item || !isAvailable(other)) return false
        const p = pathOf(other)
        return p.length > path.length && isRouteMatch(p)
      }),
    )
  }

  function isMenuActive(menu: NavModule): boolean {
    return navStore.activeModule === menu.key
  }

  function pickMenu(menu: NavModule) {
    navStore.setModule(menu.key)
    if (router.hasRoute(menu.defaultRoute)) void router.push({ name: menu.defaultRoute })
  }

  function toggleMode() {
    mode.value = mode.value === 'topbar' ? 'sidebar' : 'topbar'
    try { localStorage.setItem(STORAGE_KEY, mode.value) } catch { /* le choix ne survivra pas au rechargement */ }
  }

  return { mode, modules, currentMenu, isAvailable, isItemActive, isMenuActive, pickMenu, toggleMode }
}
