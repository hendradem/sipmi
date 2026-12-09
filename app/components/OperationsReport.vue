<script setup lang="ts">
import { useAssignments } from '../stores/assignments'
import { currentStage, categories } from '../../shared/domain/workflow'
import type { Category } from '../../shared/domain/workflow'
const store = useAssignments()
const rows = computed(() =>
  Object.entries(categories).map(([category, label]) => {
    const records = store.records.filter((a) => a.category === category)
    return {
      label,
      total: records.length,
      new: records.filter((a) => !a.completed.length && !a.held).length,
      active: records.filter(
        (a) => currentStage(a) && a.completed.length && !a.held,
      ).length,
      held: records.filter((a) => a.held).length,
      done: records.filter((a) => !currentStage(a) && !a.held).length,
    }
  }),
)
function print() {
  window.print()
}
</script>
<template>
  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>Rekapitulasi Non-Emergency</h2>
        <p class="muted">Agregat sesi demonstrasi, bukan laporan resmi.</p>
      </div>
      <button @click="print" class="secondary no-print">Cetak rekap</button>
    </div>
    <div class="table-wrap">
      <table class="operations-table">
        <thead>
          <tr>
            <th>Kategori</th>
            <th>Total</th>
            <th>Baru</th>
            <th>Aktif</th>
            <th>Ditahan</th>
            <th>Selesai</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.label">
            <td>
              <b>{{ r.label }}</b>
            </td>
            <td>{{ r.total }}</td>
            <td>{{ r.new }}</td>
            <td>{{ r.active }}</td>
            <td>{{ r.held }}</td>
            <td>{{ r.done }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
  <AssignmentList compact />
</template>
