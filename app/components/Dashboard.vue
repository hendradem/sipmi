<script setup lang="ts">
import {
  catalog,
  serviceLabel,
  requirements,
  isPatient,
  money,
} from '../../shared/domain/operations'
import { useAssignments } from '../stores/assignments'
import {
  LayoutDashboard,
  Ambulance,
  Calculator,
  ClipboardCheck,
  FileText,
  BookOpen,
  Settings,
  Menu,
  Truck,
  Fuel,
  Wifi,
  WifiOff,
  Plus,
  ChevronRight,
  ChevronDown,
  LockKeyhole,
  RadioTower,
  Siren,
  ShieldAlert,
  Droplets,
  HandHeart,
  GraduationCap,
  UserCircle,
  ShieldCheck,
} from 'lucide-vue-next'
const route = useRoute(),
  store = useAssignments()
const path = computed(() => route.path.replace(/\/$/, '') || '/')
const base = '/services/non-emergency'
const links = [
  { title: 'Transportasi Pasien', url: base + '/patient' },
  { title: 'Transportasi Jenazah', url: base + '/funeral' },
  { title: 'Penugasan', url: base + '/assignments' },
  { title: 'Pusat Dokumen', url: base + '/documents' },
  { title: 'Laporan Non-Emergency', url: base + '/reports' },
]
const locked = [
  { title: 'Posko', icon: RadioTower },
  { title: 'Emergency', icon: Siren },
  { title: 'Penanggulangan Bencana', icon: ShieldAlert },
  { title: 'Pelayanan Darah', icon: Droplets },
  { title: 'Yansos Kesmas', icon: HandHeart },
  { title: 'Diklat & Kompetensi', icon: GraduationCap },
]
const support = [
  { title: 'Kalkulator tarif', url: base + '/calculator', icon: Calculator },
  { title: 'Persyaratan', url: base + '/requirements', icon: ClipboardCheck },
  { title: 'Daftar tilik', url: base + '/checklists', icon: ClipboardCheck },
  { title: 'Navigator SPO', url: base + '/sop', icon: BookOpen },
  { title: 'Unit cost armada', url: '/tools/unit-cost', icon: Truck },
  { title: 'BBM & durasi', url: '/tools/fuel', icon: Fuel },
  { title: 'Konfigurasi', url: '/settings/configuration', icon: Settings },
]
const all = [
  ...links,
  ...support,
  { title: 'Dashboard', url: '/' },
  { title: 'Non-Emergency', url: base },
  { title: 'Penugasan baru', url: base + '/new' },
  { title: 'Detail Penugasan', url: base + '/assignments/detail' },
]
const title = computed(
  () =>
    all.find((n) => n.url === path.value)?.title ?? 'Halaman tidak ditemukan',
)
const online = ref(true),
  offlineReady = ref(false),
  menu = ref(false),
  expanded = ref(true),
  toolsExpanded = ref(false),
  update = ref<ServiceWorker | null>(null)
const checkId = ref('NE-P01'),
  forensic = ref<'yes' | 'no' | 'unknown'>('unknown'),
  checks = reactive({}),
  checklist = reactive({}),
  stage = ref('pre'),
  requestGroup = ref('patient_transport')
const checkItems = computed(() =>
  stage.value === 'pre'
    ? [
        ...catalog.checklistTemplates.predepartureShared,
        ...(requestGroup.value === 'patient_transport'
          ? catalog.checklistTemplates.patientExtra
          : catalog.checklistTemplates.funeralExtra),
      ]
    : stage.value === 'handover'
      ? catalog.checklistTemplates.handover
      : catalog.checklistTemplates.decontamination,
)
function refresh() {
  online.value = navigator.onLine
}
function before(e: BeforeUnloadEvent) {
  if (
    store.records.some(
      (a) =>
        !a.demo || Object.keys(a.forms).some((k) => !a.completed.includes(k)),
    )
  ) {
    e.preventDefault()
    e.returnValue = ''
  }
}
onMounted(async () => {
  refresh()
  window.addEventListener('online', refresh)
  window.addEventListener('offline', refresh)
  window.addEventListener('beforeunload', before)
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    try {
      const r = await navigator.serviceWorker.register('/sw.js')
      update.value = r.waiting
      r.addEventListener('updatefound', () => {
        const w = r.installing
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller)
            update.value = w
        })
      })
      await navigator.serviceWorker.ready
      offlineReady.value = true
    } catch {
      offlineReady.value = false
    }
  }
})
onUnmounted(() => {
  window.removeEventListener('online', refresh)
  window.removeEventListener('offline', refresh)
  window.removeEventListener('beforeunload', before)
})
function applyUpdate() {
  if (confirm('Muat ulang aplikasi? Isian sesi akan hilang.')) {
    update.value?.postMessage('ACTIVATE')
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => location.reload(),
      { once: true },
    )
  }
}
watch(path, () => {
  menu.value = false
  if (support.some((s) => s.url === path.value)) toolsExpanded.value = true
})
const subtitle = computed(() =>
  path.value === '/'
    ? 'Kelola permohonan, kesiapan armada, penugasan dan dokumen dalam satu sistem.'
    : path.value === base + '/assignments'
      ? 'Pantau seluruh penugasan non-emergency dan status penyelesaian formulir.'
      : 'Toolkit operasional non-emergency · SPO dan formulir draft.',
)
</script>
<template>
  <div class="shell">
    <aside :class="['sidebar', { 'mobile-open': menu }]">
      <NuxtLink to="/" class="brand"
        ><div class="brand-org">Palang<br />Merah<br />Indonesia</div>
        <div class="brand-divider"></div>
        <div>
          <strong>SIPMI</strong><small>KABUPATEN SLEMAN</small>
        </div></NuxtLink
      >
      <div class="nav-scroll">
        <small class="nav-caption">RINGKASAN</small>
        <nav>
          <NuxtLink to="/" :class="{ selected: path === '/' }"
            ><LayoutDashboard :size="20" /> Dashboard</NuxtLink
          >
        </nav>
        <small class="nav-caption">MODUL OPERASIONAL</small>
        <nav>
          <button
            :class="['nav-button', { selected: path.startsWith(base) }]"
            :aria-expanded="expanded"
            @click="expanded = !expanded"
          >
            <Ambulance :size="20" /> <span>Non-Emergency</span
            ><i class="status-dot"></i
            ><ChevronDown v-if="expanded" :size="16" /><ChevronRight
              v-else
              :size="16"
            />
          </button>
          <div v-if="expanded" class="subnav">
            <NuxtLink
              v-for="n in links"
              :key="n.url"
              :to="n.url"
              :class="{
                selected:
                  path === n.url ||
                  (n.url.endsWith('/assignments') &&
                    (path.includes('/assignments/') || path.endsWith('/new'))),
              }"
              >{{ n.title }}</NuxtLink
            >
          </div>
          <div
            v-for="m in locked"
            :key="m.title"
            class="locked-nav"
            aria-disabled="true"
            title="Modul belum diaktifkan"
          >
            <component :is="m.icon" :size="20" /><span>{{ m.title }}</span
            ><LockKeyhole :size="15" />
          </div>
        </nav>
        <small class="nav-caption">PERANGKAT PENDUKUNG</small
        ><button
          class="nav-button"
          :aria-expanded="toolsExpanded"
          @click="toolsExpanded = !toolsExpanded"
        >
          <Settings :size="18" /><span>Perangkat kerja</span
          ><ChevronDown :size="16" />
        </button>
        <nav v-if="toolsExpanded" class="subnav">
          <NuxtLink
            v-for="n in support"
            :key="n.url"
            :to="n.url"
            :class="{ selected: path === n.url }"
            ><component :is="n.icon" :size="16" />{{ n.title }}</NuxtLink
          >
        </nav>
      </div>
      <div class="side-footer">
        <b><i class="status-dot"></i> PROTOTYPE v0.2</b>
        <p>PMI Kabupaten Sleman<br />Data simulasi, bukan produksi.</p>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <button
          class="mobile-menu secondary"
          aria-label="Buka menu"
          @click="menu = !menu"
        >
          <Menu /></button
        ><span class="crumb"
          >SIPMI Sleman <ChevronRight :size="16" /> <b>{{ title }}</b></span
        >
        <div class="header-right">
          <div class="status">
            <component :is="online ? Wifi : WifiOff" :size="18" /><span
              >Data sesi {{ online ? 'lokal' : 'offline'
              }}{{ offlineReady ? ' · Cache siap' : '' }}</span
            >
          </div>
          <div class="profile">
            <div class="avatar"><UserCircle :size="26" /></div>
            <div><b>Petugas Posko</b><small>Role simulasi</small></div>
          </div>
        </div>
      </header>
      <main class="operations-main">
        <div v-if="path !== base + '/assignments/detail'" class="heading">
          <div>
            <small class="eyebrow">SIPMI · BIDANG YANSOS KESMAS</small>
            <h1>{{ path === '/' ? 'Dashboard Operasional' : title }}</h1>
            <p class="muted">{{ subtitle }}</p>
          </div>
          <NuxtLink
            v-if="path === '/' || path === base"
            class="primary-link"
            :to="base + '/new'"
            ><Plus :size="20" /> Penugasan baru</NuxtLink
          >
        </div>
        <div v-if="path === '/' || path === base" class="demo-notice no-print">
          <div class="tile-icon red"><ShieldCheck :size="22" /></div>
          <div>
            <b>Lingkungan demonstrasi</b>
            <p>
              Seluruh data fiktif dan hanya di memori sesi. Hanya Non-Emergency
              yang aktif.
            </p>
          </div>
          <span class="notice-version">PROTOTYPE v0.2</span>
        </div>
        <div v-if="update" class="notice no-print">
          Versi baru tersedia.
          <button class="secondary" @click="applyUpdate">Muat ulang</button>
        </div>
        <OperationalOverview v-if="path === '/' || path === base" />
        <ServiceCategory
          v-else-if="path === base + '/patient' || path === base + '/funeral'"
          :key="path"
          :group="path.endsWith('patient') ? 'patient' : 'funeral'"
        />
        <AssignmentList v-else-if="path === base + '/assignments'" />
        <AssignmentCreate v-else-if="path === base + '/new'" />
        <AssignmentDetail v-else-if="path === base + '/assignments/detail'" />
        <OperationsReport v-else-if="path === base + '/reports'" />
        <PriceCalculator v-else-if="path === base + '/calculator'" />
        <section v-else-if="path === base + '/requirements'" class="panel">
          <h2>Pemeriksaan persyaratan</h2>
          <label
            >Rute<select v-model="checkId">
              <option
                v-for="s in catalog.serviceCatalog.types"
                :key="s.id"
                :value="s.id"
              >
                {{ s.id }} · {{ serviceLabel(s) }}
              </option>
            </select></label
          ><label v-if="!isPatient(checkId)"
            >Legal / forensik<select v-model="forensic">
              <option value="unknown">Belum diketahui</option>
              <option value="yes">Ya</option>
              <option value="no">Tidak</option>
            </select></label
          ><VerificationList
            :key="checkId + forensic"
            :ids="requirements(checkId, forensic)"
            :model-value="checks"
            :critical="requirements(checkId, forensic)"
          />
          <p class="notice">
            Daftar draft; kelengkapan bukan otorisasi atau keputusan klinis.
          </p>
        </section>
        <section v-else-if="path === base + '/checklists'" class="panel">
          <div class="fields">
            <label
              >Jenis<select v-model="requestGroup">
                <option value="patient_transport">Pasien</option>
                <option value="funeral_transport">Jenazah</option>
              </select></label
            ><label
              >Tahap<select v-model="stage">
                <option value="pre">Pra-keberangkatan</option>
                <option value="handover">Serah terima</option>
                <option value="post">Pascapelayanan</option>
              </select></label
            >
          </div>
          <VerificationList
            :ids="checkItems"
            :model-value="checklist"
            :critical="checkItems"
          />
          <p class="notice">
            Checklist draft belum tervalidasi; kesiapan harus dikonfirmasi
            petugas.
          </p>
        </section>
        <FormsWorkspace v-else-if="path === base + '/documents'" />
        <section v-else-if="path === base + '/sop'" class="panel">
          <h2>Referensi dokumen</h2>
          <p class="notice">
            SPO belum disahkan. Naskah lengkap internal tidak disertakan dalam
            repository public.
          </p>
          <div
            v-for="g in catalog.serviceCatalog.groups"
            :key="g.id"
            class="service-row"
          >
            <div>
              <h3>{{ g.label }}</h3>
              <p>
                Rujukan:
                {{
                  g.id === 'patient_transport'
                    ? 'SPO NON EMER TRANSPORT'
                    : 'SPO NON EMER JENAZAH'
                }}
                · draft
              </p>
              <ul>
                <li
                  v-for="s in catalog.serviceCatalog.types.filter(
                    (s) => s.group === g.id,
                  )"
                  :key="s.id"
                >
                  {{ s.id }} — {{ serviceLabel(s) }}
                </li>
              </ul>
            </div>
          </div>
          <NuxtLink class="text-link" :to="base + '/documents'"
            >Buka formulir turunan <ChevronRight :size="16"
          /></NuxtLink>
        </section>
        <ToolsWorkspace
          v-else-if="path === '/tools/unit-cost' || path === '/tools/fuel'"
          :fuel="path === '/tools/fuel'"
        />
        <section v-else-if="path === '/settings/configuration'" class="panel">
          <h2>Konfigurasi baca saja</h2>
          <p>Tarif {{ catalog.pricing.version }} · belum disahkan</p>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Paket</th>
                  <th>Dasar</th>
                  <th>Jarak termasuk</th>
                  <th>Tambahan/km</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in catalog.pricing.plans" :key="p.id">
                  <td>{{ p.id }}</td>
                  <td>{{ money(p.basePrice) }}</td>
                  <td>{{ p.includedKm }} km</td>
                  <td>{{ money(p.distanceRate) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="notice">Harga simulasi, bukan SK tarif.</p>
        </section>
        <section v-else class="panel">
          <p>Halaman tidak tersedia atau modul belum aktif.</p>
          <NuxtLink to="/">Kembali</NuxtLink>
        </section>
      </main>
      <footer>
        PMI Kabupaten Sleman · SIPMI · Prototype internal, data sintetis saja.
      </footer>
    </div>
  </div>
</template>
