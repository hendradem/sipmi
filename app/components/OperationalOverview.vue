<script setup lang="ts">
import {
  Activity,
  Ambulance,
  Truck,
  ClipboardList,
  CircleCheck,
  ChevronRight,
  FileText,
  Calculator,
  Wrench,
} from 'lucide-vue-next'
import { useAssignments } from '../stores/assignments'
import { currentStage } from '../../shared/domain/workflow'
import { isPatient } from '../../shared/domain/operations'
const store = useAssignments()
const base = '/services/non-emergency'
const metrics = computed(() => [
  {
    label: 'Penugasan aktif',
    value: store.records.filter((a) => currentStage(a) && !a.held).length,
    caption: 'Dalam alur operasional',
    icon: Activity,
    color: 'red',
  },
  {
    label: 'Permohonan baru',
    value: store.records.filter((a) => !a.completed.length && !a.held).length,
    caption: 'Menunggu skrining',
    icon: ClipboardList,
    color: 'amber',
  },
  {
    label: 'Armada siap (demo)',
    value: 4,
    caption: 'Dari 5 unit simulasi',
    icon: Ambulance,
    color: 'blue',
  },
  {
    label: 'Selesai',
    value: store.records.filter((a) => !currentStage(a)).length,
    caption: 'Penugasan tercatat',
    icon: CircleCheck,
    color: 'green',
  },
])
const modules = computed(() => [
  {
    title: 'Transportasi Pasien',
    text: 'Transport Reguler dan Kritikal, dari skrining hingga rekonsiliasi biaya.',
    icon: Ambulance,
    color: 'red',
    url: base + '/patient',
    count: store.records.filter((a) => isPatient(a.serviceId)).length,
  },
  {
    title: 'Transportasi Jenazah',
    text: 'Pelayanan terencana, kemanusiaan Rp0, dan bantuan sosial.',
    icon: Truck,
    color: 'slate',
    url: base + '/funeral',
    count: store.records.filter((a) => !isPatient(a.serviceId)).length,
  },
])
</script>
<template>
  <div class="metrics operational-metrics">
    <div v-for="m in metrics" :key="m.label" class="panel metric-card">
      <div class="panel-heading">
        <span>{{ m.label }}</span>
        <div :class="['tile-icon', m.color]">
          <component :is="m.icon" :size="22" />
        </div>
      </div>
      <strong>{{ m.value }}</strong>
      <p>{{ m.caption }}</p>
    </div>
  </div>
  <div class="section-intro">
    <h2>Pelayanan aktif</h2>
    <p class="muted">Modul pilot project ambulans non-emergency.</p>
  </div>
  <div class="service-groups">
    <section v-for="m in modules" :key="m.title" class="panel module-card">
      <div class="panel-heading">
        <div :class="['tile-icon large', m.color]">
          <component :is="m.icon" :size="29" />
        </div>
        <span class="status-badge success">● Aktif</span>
      </div>
      <h2>{{ m.title }}</h2>
      <p class="muted">{{ m.text }}</p>
      <div class="module-bottom">
        <span
          ><strong>{{ m.count }}</strong> penugasan</span
        ><NuxtLink class="secondary-link" :to="m.url"
          >Buka modul <ChevronRight :size="17"
        /></NuxtLink>
      </div>
    </section>
  </div>
  <AssignmentList compact />
  <div class="section-intro">
    <h2>Perangkat pendukung</h2>
    <p class="muted">Dokumen, perhitungan biaya dan referensi operasional.</p>
  </div>
  <div class="tool-grid">
    <NuxtLink class="panel tool-card" :to="base + '/documents'"
      ><FileText :size="22" /> <b>Pusat Dokumen</b
      ><ChevronRight :size="16" /></NuxtLink
    ><NuxtLink class="panel tool-card" :to="base + '/calculator'"
      ><Calculator :size="22" /> <b>Kalkulator tarif</b
      ><ChevronRight :size="16" /></NuxtLink
    ><NuxtLink class="panel tool-card" to="/tools/unit-cost"
      ><Wrench :size="22" /> <b>Biaya satuan armada</b><ChevronRight :size="16"
    /></NuxtLink>
  </div>
</template>
