<script setup lang="ts">
import { catalog, serviceLabel } from '../../shared/domain/operations'
import { Ambulance, Truck, ChevronRight } from 'lucide-vue-next'
const props = defineProps<{ group: 'patient' | 'funeral' }>()
const list = computed(() =>
  catalog.serviceCatalog.types.filter(
    (s) =>
      s.group ===
      (props.group === 'patient' ? 'patient_transport' : 'funeral_transport'),
  ),
)
</script>
<template>
  <div class="section-intro">
    <h2>Jenis layanan</h2>
    <p class="muted">
      Pilih rute saat registrasi. Kategori menentukan formulir serta tahapan
      yang relevan.
    </p>
  </div>
  <div class="route-grid">
    <section v-for="s in list" :key="s.id" class="panel route-card">
      <component :is="group === 'patient' ? Ambulance : Truck" :size="23" />
      <div>
        <small>{{ s.id }}</small
        ><b>{{ serviceLabel(s) }}</b>
      </div>
    </section>
  </div>
  <AssignmentList :group="group" />
</template>
