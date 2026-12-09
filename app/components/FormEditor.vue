<script setup lang="ts">
import {
  formByCode,
  financialSummary,
  requiredFields,
} from '../../shared/domain/workflow'
import type { FormValues } from '../../shared/domain/workflow'
import { money } from '../../shared/domain/operations'
const props = defineProps<{
  code: string
  modelValue: FormValues
  readOnly?: boolean
  forceHumanitarian?: boolean
  workflow?: boolean
}>()
const form = computed(() => formByCode(props.code)!)
const values = computed(() => props.modelValue)
const fieldValue = (id: string) => String(values.value[id] ?? '')
function set(id: string, value: string) {
  if (!props.readOnly) values.value[id] = value
}
const mandatory = (id: string) =>
  props.workflow && (requiredFields[props.code] ?? []).includes(id)
const locked = (label?: string) =>
  props.workflow &&
  (label?.startsWith('Nomor registrasi penugasan') ||
    label?.startsWith('Penugasan kemanusiaan Rp0?') ||
    (props.forceHumanitarian && label?.startsWith('Jumlah diterima')))
function val(id: string) {
  const n = Number(values.value[id] ?? 0)
  return Number.isFinite(n) && n >= 0 ? n : 0
}
function totals(label: string) {
  const summary = financialSummary(
    props.code,
    values.value,
    props.forceHumanitarian,
  )
  const fields = form.value.groups.flatMap((g) => g.fields)
  const find = (start: string) => fields.find((f) => f.label?.startsWith(start))
  if (label.includes('TARIF KEPADA')) return 0
  if (label === 'SELISIH PENERIMAAN')
    return val(find('Penerimaan terverifikasi')?.id ?? '') - summary.due
  if (label.includes('SELISIH'))
    return summary.due - val(find('Estimasi sebelumnya')?.id ?? '')
  if (label.includes('KEWAJIBAN')) return summary.due
  return summary.subtotal
}
function print() {
  document.body.classList.add('print-form')
  window.print()
  document.body.classList.remove('print-form')
}
</script>
<template>
  <section class="panel form-sheet">
    <div class="row">
      <div>
        <span class="tag">{{ form.code }} · REV. 00</span>
        <h2>{{ form.title }}</h2>
        <p class="muted">{{ form.description }}</p>
      </div>
      <button class="secondary no-print" @click="print">Cetak A4</button>
    </div>
    <p class="notice">
      DRAFT / SIMULASI — BUKAN DOKUMEN RESMI. Data uji saja; tidak ada tanda
      tangan atau persetujuan otomatis.
    </p>
    <fieldset :disabled="readOnly">
      <div v-for="g in form.groups" :key="g.title">
        <h3 class="section-title">{{ g.title }}</h3>
        <template v-for="raw in g.fields" :key="raw.id"
          ><template v-if="raw.kind === 'input'"
            ><label
              >{{ raw.label }}
              <span v-if="mandatory(raw.id)" class="required-mark">*</span
              ><input
                :readonly="locked(raw.label)"
                :aria-required="mandatory(raw.id) ? true : undefined"
                :value="fieldValue(raw.id)"
                @input="set(raw.id, ($event.target as HTMLInputElement).value)"
                :placeholder="
                  raw.label?.includes('paraf') ? 'Nama petugas (simulasi)' : ''
                " /></label
          ></template>
          <p v-else-if="raw.kind === 'note'" class="notice">{{ raw.label }}</p>
          <div v-else-if="raw.kind === 'total'" class="bill-row">
            <b>{{ raw.label }}</b
            ><b>{{ money(totals(raw.label ?? '')) }}</b>
          </div>
          <div v-else class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th v-for="c in raw.columns" :key="c">{{ c }}</th>
                </tr>
              </thead>
              <tbody>
                <template v-if="raw.kind === 'repeat'"
                  ><tr v-for="r in Math.max(1, raw.rows ?? 1)" :key="r">
                    <td v-for="(c, j) in raw.columns" :key="j">
                      <input
                        :aria-label="c + ' baris ' + r"
                        :value="fieldValue(raw.id + '-' + r + '-' + j)"
                        @input="
                          set(
                            raw.id + '-' + r + '-' + j,
                            ($event.target as HTMLInputElement).value,
                          )
                        "
                      />
                    </td></tr
                ></template>
                <tr v-else v-for="(item, i) in raw.items" :key="item.id">
                  <template v-if="raw.kind === 'check'"
                    ><td>{{ i + 1 }}</td>
                    <td>{{ item.label }}</td>
                    <td>
                      <select
                        :aria-label="item.label"
                        :value="fieldValue(item.id + '-status')"
                        @change="
                          set(
                            item.id + '-status',
                            ($event.target as HTMLSelectElement).value,
                          )
                        "
                      >
                        <option value="">Belum diperiksa</option>
                        <option>Memenuhi</option>
                        <option>Tidak memenuhi</option>
                        <option>Tidak berlaku</option>
                      </select>
                    </td>
                    <td>
                      <input
                        :aria-label="'Catatan ' + item.label"
                        :value="fieldValue(item.id + '-note')"
                        @input="
                          set(
                            item.id + '-note',
                            ($event.target as HTMLInputElement).value,
                          )
                        "
                      /></td></template
                  ><template v-else
                    ><td>{{ item.label }}</td>
                    <td v-for="(c, j) in (raw.columns ?? []).slice(1)" :key="j">
                      <span v-if="raw.kind === 'cost' && j === 2">{{
                        money(
                          Math.round(val(item.id + '-1') * val(item.id + '-2')),
                        )
                      }}</span
                      ><input
                        v-else
                        :aria-label="item.label + ' ' + c"
                        :type="raw.kind === 'cost' ? 'number' : 'text'"
                        min="0"
                        :value="fieldValue(item.id + '-' + (j + 1))"
                        @input="
                          set(
                            item.id + '-' + (j + 1),
                            ($event.target as HTMLInputElement).value,
                          )
                        "
                      /></td
                  ></template>
                </tr>
              </tbody>
            </table></div
        ></template>
      </div>
    </fieldset>
    <p class="muted">
      Formulir turunan draft SPO — data disimpan hanya dalam memori sesi.
      Periksa semua hasil sebelum mencetak.
    </p>
  </section>
</template>
