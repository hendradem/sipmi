import { defineStore } from 'pinia'
import {
  createAssignment,
  currentStage,
  initialValues,
  getField,
  validateStage,
  workflow,
} from '../../shared/domain/workflow'
import type { Assignment, FormValues } from '../../shared/domain/workflow'

const demo = () => {
  const seed = [
    createAssignment(
      'TR-DEMO-001',
      {
        category: 'reguler',
        serviceId: 'NE-P01',
        subject: 'Pasien DEMO-01',
        origin: 'Rumah Demo',
        destination: 'RS Demo',
        vehicle: 'TR-01',
      },
      true,
    ),
    createAssignment(
      'TR-DEMO-002',
      {
        category: 'kritikal',
        serviceId: 'NE-P03',
        subject: 'Pasien DEMO-02',
        origin: 'RS A Demo',
        destination: 'RS B Demo',
        vehicle: 'TR-02',
      },
      true,
    ),
    createAssignment(
      'JNZ-DEMO-001',
      {
        category: 'kemanusiaan',
        serviceId: 'NE-J03',
        subject: 'Kode Jenazah DEMO-01',
        origin: 'Lokasi temuan simulasi',
        destination: 'RS Demo',
        vehicle: 'JNZ-01',
      },
      true,
    ),
    createAssignment(
      'JNZ-DEMO-002',
      {
        category: 'terencana',
        serviceId: 'NE-J04',
        subject: 'Kode Jenazah DEMO-02',
        origin: 'Rumah Demo',
        destination: 'Makam Demo',
        vehicle: 'JNZ-02',
      },
      true,
    ),
  ]
  // Explicitly illustrative records, not verified operations.
  for (const [i, n] of [
    [0, 0],
    [1, 2],
    [2, 1],
    [3, 7],
  ] as const) {
    const a = seed[i]!
    a.completed = workflow(a.category)
      .slice(0, n)
      .map((s) => s.code)
    for (const code of a.completed) a.forms[code] = initialValues(a, code)
    if (n)
      a.activity.push({
        label: 'Contoh progres simulasi dimuat',
        at: a.createdAt,
        role: 'Data demo',
      })
  }
  return seed
}
export const useAssignments = defineStore('assignments', () => {
  const records = ref<Assignment[]>(demo())
  const selectedId = ref('')
  const selected = computed(() =>
    records.value.find((a) => a.id === selectedId.value),
  )
  function add(
    input: Pick<
      Assignment,
      | 'category'
      | 'serviceId'
      | 'subject'
      | 'origin'
      | 'destination'
      | 'vehicle'
    >,
  ) {
    const prefix = input.serviceId.startsWith('NE-P') ? 'TR' : 'JNZ'
    const a = createAssignment(
      prefix +
        '-' +
        new Date().getFullYear() +
        '-' +
        crypto.randomUUID().slice(0, 8).toUpperCase(),
      input,
    )
    records.value.unshift(a)
    selectedId.value = a.id
    return a
  }
  function openForm(a: Assignment, code: string): FormValues {
    return (a.forms[code] ??= initialValues(a, code))
  }
  function complete(
    a: Assignment,
    code: string,
    confirmed: boolean,
    safe: boolean,
  ) {
    const error = validateStage(a, code, openForm(a, code), confirmed, safe)
    if (error) return error
    const stage = currentStage(a)!
    if (['FR-TR-04', 'FR-JNZ-05'].includes(code))
      a.vehicle =
        getField(code, a.forms[code]!, 'Nomor armada / nomor polisi') ||
        a.vehicle
    a.completed.push(code)
    a.activity.push({
      label: stage.label + ' dicatat (simulasi)',
      at: new Date().toISOString(),
      role: stage.role,
    })
    return null
  }
  function hold(a: Assignment, reason: string) {
    a.held = true
    a.holdReason = reason
    a.activity.push({
      label: 'Penugasan ditahan: ' + reason,
      at: new Date().toISOString(),
      role: 'Petugas simulasi',
    })
  }
  function resume(a: Assignment, reason: string) {
    a.held = false
    a.holdReason = ''
    a.activity.push({
      label: 'Tindak lanjut manual: ' + reason,
      at: new Date().toISOString(),
      role: 'Petugas simulasi',
    })
  }
  function incident(a: Assignment) {
    a.activity.push({
      label: 'Laporan insiden disimpan (simulasi)',
      at: new Date().toISOString(),
      role: 'Petugas simulasi',
    })
  }
  return {
    records,
    selectedId,
    selected,
    add,
    openForm,
    complete,
    hold,
    resume,
    incident,
  }
})
