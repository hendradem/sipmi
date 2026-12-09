<script setup lang="ts">
import { Ambulance, Truck, ArrowRight } from 'lucide-vue-next'
import { catalog, serviceLabel } from '../../shared/domain/operations'
import { categories } from '../../shared/domain/workflow'
import type { Category } from '../../shared/domain/workflow'
import { useAssignments } from '../stores/assignments'
const store = useAssignments(),
  route = useRoute()
const group = ref(route.query.group === 'funeral' ? 'funeral' : 'patient')
const category = ref<Category>(
  group.value === 'patient' ? 'reguler' : 'terencana',
)
const serviceId = ref(group.value === 'patient' ? 'NE-P01' : 'NE-J01')
const subject = ref(''),
  origin = ref(''),
  destination = ref(''),
  vehicle = ref('')
const error = ref('')
const services = computed(() =>
  catalog.serviceCatalog.types.filter(
    (s) =>
      s.group ===
      (group.value === 'patient' ? 'patient_transport' : 'funeral_transport'),
  ),
)
const options = computed<Category[]>(() =>
  group.value === 'patient'
    ? ['reguler', 'kritikal']
    : ['terencana', 'kemanusiaan', 'bantuan-sosial'],
)
watch(group, () => {
  category.value = options.value[0]!
  serviceId.value = services.value[0]!.id
})
function create() {
  if (
    !subject.value.trim() ||
    !origin.value.trim() ||
    !destination.value.trim()
  ) {
    error.value = 'Lengkapi kode subjek fiktif, lokasi jemput, dan tujuan.'
    return
  }
  try {
    store.add({
      category: category.value,
      serviceId: serviceId.value,
      subject: subject.value,
      origin: origin.value,
      destination: destination.value,
      vehicle: vehicle.value,
    })
    navigateTo('/services/non-emergency/assignments/detail')
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>
<template>
  <section class="panel create-panel">
    <h2>Registrasi penugasan simulasi</h2>
    <p class="muted">
      Pilih kelompok dan kategori untuk menentukan rangkaian formulir yang
      sesuai. Hanya gunakan data fiktif.
    </p>
    <form @submit.prevent="create">
      <div class="choice-grid">
        <label :class="['choice-card', { chosen: group === 'patient' }]"
          ><input v-model="group" type="radio" value="patient" /><Ambulance
            :size="26"
          /><b>Transportasi Pasien</b
          ><small>Reguler atau kritikal</small></label
        ><label :class="['choice-card', { chosen: group === 'funeral' }]"
          ><input v-model="group" type="radio" value="funeral" /><Truck
            :size="26"
          /><b>Transportasi Jenazah</b
          ><small>Terencana, kemanusiaan, bantuan sosial</small></label
        >
      </div>
      <div class="fields">
        <label
          >Kategori layanan<select v-model="category">
            <option v-for="c in options" :key="c" :value="c">
              {{ categories[c] }}
            </option>
          </select></label
        ><label
          >Rute layanan<select v-model="serviceId">
            <option v-for="s in services" :key="s.id" :value="s.id">
              {{ serviceLabel(s) }}
            </option>
          </select></label
        ><label
          >Kode subjek (fiktif)<input
            required
            v-model="subject"
            placeholder="Contoh: DEMO-03" /></label
        ><label
          >Armada (opsional)<input
            v-model="vehicle"
            placeholder="Contoh: JNZ-01" /></label
        ><label
          >Lokasi jemput<input
            required
            v-model="origin"
            placeholder="Lokasi demo" /></label
        ><label
          >Tujuan<input
            required
            v-model="destination"
            placeholder="Tujuan demo"
        /></label>
      </div>
      <p v-if="error" role="alert" class="error">{{ error }}</p>
      <div class="actions">
        <button type="submit">Buat penugasan <ArrowRight :size="17" /></button
        ><NuxtLink
          class="secondary-link"
          to="/services/non-emergency/assignments"
          >Batal</NuxtLink
        >
      </div>
    </form>
  </section>
</template>
