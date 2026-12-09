<script setup lang="ts">
import {
  Ambulance,
  Truck,
  ClipboardList,
  CircleCheck,
  Circle,
  LockKeyhole,
  ChevronRight,
  TriangleAlert,
  Clock3,
  ArrowLeft,
  BookOpen,
} from 'lucide-vue-next'
import { useAssignments } from '../stores/assignments'
import {
  assignmentDue,
  assignmentStatus,
  categories,
  currentStage,
  formByCode,
  incidentCode,
  workflow,
  requiredFields,
} from '../../shared/domain/workflow'
import { isPatient, money } from '../../shared/domain/operations'
const store = useAssignments(),
  a = computed(() => store.selected)
const stages = computed(() => (a.value ? workflow(a.value.category) : []))
const active = computed(() => (a.value ? currentStage(a.value) : undefined))
const selectedCode = ref(''),
  message = ref(''),
  confirmed = ref(false),
  safe = ref(false)
const viewing = computed(() =>
  a.value && selectedCode.value
    ? store.openForm(a.value, selectedCode.value)
    : undefined,
)
const incident = computed(
  () => a.value && selectedCode.value === incidentCode(a.value),
)
const readOnlyStage = computed(
  () => !!a.value?.completed.includes(selectedCode.value),
)
const safetyStage = computed(() =>
  ['FR-TR-01', 'FR-TR-02', 'FR-JNZ-01', 'FR-JNZ-02'].includes(
    selectedCode.value,
  ),
)
function open(code: string) {
  if (!a.value) return
  store.openForm(a.value, code)
  selectedCode.value = code
  confirmed.value = false
  safe.value = false
  message.value = ''
  nextTick(() =>
    document
      .getElementById('stage-editor')
      ?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
  )
}
function complete() {
  if (!a.value) return
  if (incident.value) {
    if (!confirmed.value) {
      message.value = 'Konfirmasi pencatatan laporan terlebih dahulu.'
      return
    }
    if (
      (requiredFields[selectedCode.value] ?? []).some(
        (id) => !String(viewing.value?.[id] ?? '').trim(),
      )
    ) {
      message.value = 'Lengkapi isian wajib laporan insiden.'
      return
    }
    store.incident(a.value)
    selectedCode.value = ''
    return
  }
  const error = store.complete(
    a.value,
    selectedCode.value,
    confirmed.value,
    safe.value,
  )
  if (error) {
    message.value = error
    return
  }
  selectedCode.value = ''
  message.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function hold() {
  if (!a.value) return
  const reason = prompt(
    a.value.held
      ? 'Catat keputusan petugas berwenang untuk melanjutkan simulasi.'
      : 'Catat alasan penghentian atau eskalasi.',
  )
  if (!reason?.trim()) return
  if (a.value.held) store.resume(a.value, reason)
  else store.hold(a.value, reason)
}
function format(at: string) {
  return new Date(at).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
</script>
<template>
  <div v-if="!a" class="panel empty-state">
    <ClipboardList :size="30" />
    <h2>Pilih penugasan</h2>
    <p>Detail hanya tersedia untuk penugasan dalam sesi ini.</p>
    <NuxtLink class="primary-link" to="/services/non-emergency/assignments"
      >Buka daftar penugasan</NuxtLink
    >
  </div>
  <div v-else class="detail-layout">
    <div class="detail-heading">
      <NuxtLink class="text-link" to="/services/non-emergency/assignments"
        ><ArrowLeft :size="16" /> Semua penugasan</NuxtLink
      >
      <h1>{{ a.id }}</h1>
      <p class="muted">
        {{ a.subject }} · {{ categories[a.category] }}
        <span v-if="a.demo">· Data demo</span>
      </p>
    </div>
    <section class="panel progress-panel">
      <div class="panel-heading">
        <div class="status-title">
          <div class="tile-icon red">
            <component
              :is="isPatient(a.serviceId) ? Ambulance : Truck"
              :size="25"
            />
          </div>
          <div>
            <p class="muted">Status pelayanan</p>
            <h2>{{ assignmentStatus(a) }}</h2>
          </div>
        </div>
        <span class="status-badge active">{{ categories[a.category] }}</span>
      </div>
      <div class="summary-grid">
        <div>
          <small>Lokasi jemput</small><b>{{ a.origin }}</b>
        </div>
        <div>
          <small>Tujuan</small><b>{{ a.destination }}</b>
        </div>
        <div>
          <small>Armada</small><b>{{ a.vehicle || 'Belum ditetapkan' }}</b>
        </div>
        <div>
          <small>Kewajiban pengguna (draft)</small
          ><b>{{
            assignmentDue(a) === null
              ? 'Belum dihitung'
              : money(assignmentDue(a)!)
          }}</b>
        </div>
      </div>
      <div class="panel-heading">
        <h3>Progres penugasan</h3>
        <span class="muted"
          >{{ a.completed.length }} dari {{ stages.length }} tahap</span
        >
      </div>
      <div
        class="progress-track"
        role="progressbar"
        :aria-valuenow="a.completed.length"
        :aria-valuemax="stages.length"
        :aria-valuemin="0"
        aria-label="Progres penugasan"
      >
        <span
          :style="{ width: (a.completed.length / stages.length) * 100 + '%' }"
        ></span>
      </div>
      <div v-if="a.held" class="notice">
        {{ a.holdReason }}. Jangan lanjutkan sebelum keputusan petugas berwenang
        dicatat.
      </div>
      <div class="panel-actions">
        <button v-if="active" class="secondary" @click="hold">
          {{ a.held ? 'Catat tindak lanjut' : 'Tahan / eskalasi' }}</button
        ><button v-if="active && !a.held" @click="open(active.code)">
          <ClipboardList :size="19" /> Lanjutkan: {{ active.label }}</button
        ><span v-if="!active" class="status-badge success"
          >Seluruh tahap tercatat (simulasi)</span
        >
      </div>
    </section>
    <div class="detail-columns">
      <section class="panel flow-panel">
        <div class="panel-heading flow-heading">
          <div>
            <h2>Alur penugasan</h2>
            <p class="muted">
              Form yang relevan otomatis mengikuti kategori penugasan.
            </p>
          </div>
        </div>
        <button
          v-for="s in stages"
          :key="s.code"
          :class="[
            'flow-row',
            {
              'flow-active': s.code === active?.code,
              'flow-complete': a.completed.includes(s.code),
            },
          ]"
          :disabled="
            !a.completed.includes(s.code) && (s.code !== active?.code || a.held)
          "
          @click="open(s.code)"
        >
          <component
            :is="
              a.completed.includes(s.code)
                ? CircleCheck
                : s.code === active?.code
                  ? Circle
                  : LockKeyhole
            "
            :size="23"
          /><span class="flow-label"
            ><b>{{ s.label }}</b
            ><small>{{ s.code }} · {{ s.role }}</small></span
          ><span
            :class="[
              'status-badge',
              a.completed.includes(s.code)
                ? 'success'
                : s.code === active?.code
                  ? 'active'
                  : 'neutral',
            ]"
            >{{
              a.completed.includes(s.code)
                ? 'Selesai'
                : s.code === active?.code
                  ? 'Aktif'
                  : 'Menunggu'
            }}</span
          ><ChevronRight :size="17" />
        </button>
      </section>
      <div class="detail-aside">
        <section class="panel">
          <h2>Dokumen tambahan</h2>
          <p class="muted">Dapat dicatat sewaktu diperlukan.</p>
          <button class="incident-button" @click="open(incidentCode(a))">
            <TriangleAlert :size="24" /><span
              ><b>Laporan insiden</b><small>{{ incidentCode(a) }}</small></span
            ><ChevronRight :size="18" />
          </button>
          <p class="muted">
            Insiden tidak mengubah alur klinis secara otomatis. Catat tindak
            lanjut sesuai SPO.
          </p>
          <NuxtLink class="text-link" to="/services/non-emergency/sop"
            ><BookOpen :size="16" /> Referensi SPO</NuxtLink
          >
        </section>
        <section class="panel activity-panel">
          <h2>Riwayat aktivitas</h2>
          <p class="muted">Log lokal untuk demonstrasi.</p>
          <div
            v-for="log in [...a.activity].reverse()"
            :key="log.at + log.label"
            class="activity-row"
          >
            <Clock3 :size="19" />
            <div>
              <b>{{ log.label }}</b
              ><small>{{ log.role }} · {{ format(log.at) }}</small>
            </div>
          </div>
        </section>
      </div>
    </div>
    <div
      v-if="selectedCode && viewing && formByCode(selectedCode)"
      id="stage-editor"
    >
      <div class="panel-heading">
        <div>
          <h2>
            {{ readOnlyStage ? 'Dokumen tercatat' : 'Isi formulir tahap' }}
          </h2>
          <p class="muted">{{ selectedCode }} · {{ a.id }}</p>
        </div>
        <button class="secondary" @click="selectedCode = ''">Tutup</button>
      </div>
      <FormEditor
        :key="selectedCode"
        :code="selectedCode"
        :model-value="viewing"
        :read-only="readOnlyStage"
        :force-humanitarian="a.category === 'kemanusiaan'"
        workflow
      />
      <section v-if="!readOnlyStage" class="panel form-confirm no-print">
        <h3>Verifikasi manual</h3>
        <label v-if="safetyStage" class="inline"
          ><input type="checkbox" v-model="safe" /> Petugas berwenang telah
          meninjau skrining/asesmen dan mengonfirmasi boleh lanjut sesuai SPO;
          bila gawat atau ragu, tahan dan eskalasi.</label
        ><label class="inline"
          ><input type="checkbox" v-model="confirmed" /> Formulir telah
          diperiksa dan keputusan/pencatatan manual simulasi lengkap.</label
        >
        <p v-if="message" class="error" role="alert">{{ message }}</p>
        <button @click="complete">
          {{
            incident ? 'Simpan laporan insiden' : 'Selesaikan tahap simulasi'
          }}
        </button>
      </section>
    </div>
  </div>
</template>
