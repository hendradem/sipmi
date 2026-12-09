<script setup lang="ts">
import { Plus, Search, ChevronRight, ClipboardList } from 'lucide-vue-next'
import { useAssignments } from '../stores/assignments'
import {
  assignmentStatus,
  categories,
  currentStage,
  workflow,
} from '../../shared/domain/workflow'
import {
  isPatient,
  serviceOf,
  serviceLabel,
} from '../../shared/domain/operations'
const props = defineProps<{
  group?: 'patient' | 'funeral'
  compact?: boolean
}>()
const store = useAssignments()
const search = ref(''),
  status = ref('all')
const base = '/services/non-emergency'
const records = computed(() =>
  store.records
    .filter((a) => {
      if (props.group && isPatient(a.serviceId) !== (props.group === 'patient'))
        return false
      if (status.value === 'active' && (!currentStage(a) || a.held))
        return false
      if (status.value === 'completed' && currentStage(a)) return false
      if (status.value === 'held' && !a.held) return false
      return [a.id, a.subject, a.origin, a.destination, categories[a.category]]
        .join(' ')
        .toLowerCase()
        .includes(search.value.toLowerCase())
    })
    .slice(0, props.compact ? 5 : Infinity),
)
function open(id: string) {
  store.selectedId = id
  return navigateTo(base + '/assignments/detail')
}
function routeName(id: string) {
  const s = serviceOf(id)
  return s ? serviceLabel(s) : '—'
}
</script>
<template>
  <section class="panel assignment-list">
    <div class="panel-heading">
      <div>
        <h2>{{ compact ? 'Penugasan terkini' : 'Daftar penugasan' }}</h2>
        <p class="muted">Data demonstrasi dalam sesi ini.</p>
      </div>
      <NuxtLink
        v-if="!compact"
        :to="base + '/new' + (group ? '?group=' + group : '')"
        class="primary-link"
        ><Plus :size="18" /> Penugasan baru</NuxtLink
      ><NuxtLink v-else :to="base + '/assignments'" class="text-link"
        >Lihat semua <ChevronRight :size="16"
      /></NuxtLink>
    </div>
    <div v-if="!compact" class="filter-bar">
      <label class="search-field"
        ><Search :size="17" /><input
          v-model="search"
          aria-label="Cari penugasan"
          placeholder="Cari ID, subjek atau lokasi…" /></label
      ><label class="sr-only" for="assignment-status">Status</label
      ><select id="assignment-status" v-model="status">
        <option value="all">Semua status</option>
        <option value="active">Aktif</option>
        <option value="completed">Selesai</option>
        <option value="held">Ditahan</option>
      </select>
    </div>
    <div v-if="!records.length" class="empty-state">
      <ClipboardList :size="28" />
      <h3>Tidak ada penugasan</h3>
      <p>Coba ubah filter atau buat penugasan baru.</p>
    </div>
    <div v-else class="table-wrap">
      <table class="operations-table">
        <thead>
          <tr>
            <th>Nomor & subjek</th>
            <th>Jenis layanan</th>
            <th>Rute</th>
            <th>Progres</th>
            <th>Status</th>
            <th><span class="sr-only">Aksi</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in records" :key="a.id">
            <td>
              <b>{{ a.id }}</b
              ><small>{{ a.subject }} <span v-if="a.demo">· Demo</span></small>
            </td>
            <td>{{ categories[a.category] }}</td>
            <td>{{ routeName(a.serviceId) }}</td>
            <td>
              <span class="progress-mini"
                ><span
                  :style="{
                    width:
                      (a.completed.length / workflow(a.category).length) * 100 +
                      '%',
                  }"
                ></span></span
              ><small
                >{{ a.completed.length }} /
                {{ workflow(a.category).length }}</small
              >
            </td>
            <td>
              <span
                :class="[
                  'status-badge',
                  a.held
                    ? 'warning'
                    : !currentStage(a)
                      ? 'success'
                      : a.completed.length
                        ? 'active'
                        : 'neutral',
                ]"
                >{{ assignmentStatus(a) }}</span
              >
            </td>
            <td>
              <button class="secondary small-button" @click="open(a.id)">
                Detail <ChevronRight :size="15" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
