import { catalog, isPatient, serviceLabel, serviceOf } from './operations'
import rawForms from '../config/forms.json'

export type Category =
  'reguler' | 'kritikal' | 'terencana' | 'kemanusiaan' | 'bantuan-sosial'
export type FormValues = Record<string, unknown>
export type WorkflowStage = { code: string; label: string; role: string }
export type Assignment = {
  id: string
  category: Category
  serviceId: string
  subject: string
  origin: string
  destination: string
  vehicle: string
  createdAt: string
  completed: string[]
  forms: Record<string, FormValues>
  held: boolean
  holdReason: string
  demo: boolean
  activity: { label: string; at: string; role: string }[]
}
export type FormField = {
  kind: string
  id: string
  label?: string
  columns?: string[]
  items?: { id: string; label: string }[]
  rows?: number
}
export type FormTemplate = {
  code: string
  title: string
  description: string
  groups: { title: string; fields: FormField[] }[]
}
export const forms: FormTemplate[] = rawForms
export const categories: Record<Category, string> = {
  reguler: 'Reguler',
  kritikal: 'Kritikal',
  terencana: 'Terencana',
  kemanusiaan: 'Kemanusiaan (Rp0)',
  'bantuan-sosial': 'Bantuan sosial',
}
const tr = (n: number, label: string, role: string): WorkflowStage => ({
  code: 'FR-TR-' + String(n).padStart(2, '0'),
  label,
  role,
})
const jnz = (n: number, label: string, role: string): WorkflowStage => ({
  code: 'FR-JNZ-' + String(n).padStart(2, '0'),
  label,
  role,
})

export function workflow(category: Category): WorkflowStage[] {
  if (category === 'reguler' || category === 'kritikal')
    return [
      tr(1, 'Permohonan & skrining', 'Petugas Posko'),
      tr(2, 'Asesmen kelayakan transfer', 'Tenaga berwenang'),
      tr(3, 'Estimasi & persetujuan biaya', 'Posko / Keuangan'),
      tr(4, 'Penugasan & kesiapan armada', 'Koordinator Ambulans'),
      tr(5, 'Pemantauan transportasi', 'Kru Ambulans'),
      tr(6, 'Serah terima pasien', 'Kru Ambulans'),
      tr(7, 'Realisasi operasi & biaya', 'Kru / Keuangan'),
      tr(8, 'Dekontaminasi & kesiapan', 'Kru / PPI'),
      tr(10, 'Bukti bayar & rekonsiliasi', 'Keuangan'),
    ]
  return [
    jnz(1, 'Permohonan & skrining', 'Petugas Posko'),
    jnz(2, 'Asesmen risiko & koordinasi', 'Koordinator Ambulans'),
    ...(category === 'kemanusiaan'
      ? []
      : [jnz(3, 'Estimasi & persetujuan biaya', 'Posko / Keuangan')]),
    ...(category === 'bantuan-sosial'
      ? [jnz(4, 'Asesmen & persetujuan bantuan sosial', 'Pengurus / Keuangan')]
      : []),
    jnz(5, 'Checklist armada & kru', 'Koordinator Ambulans'),
    jnz(6, 'Identifikasi & serah terima', 'Kru Ambulans'),
    ...(category === 'kemanusiaan'
      ? [jnz(7, 'Laporan penugasan kemanusiaan', 'Koordinator / Keuangan')]
      : []),
    jnz(8, 'Disinfeksi & pemulihan kesiapan', 'Kru / PPI'),
    jnz(10, 'Realisasi perjalanan & biaya', 'Keuangan'),
  ]
}
export const incidentCode = (a: Assignment) =>
  isPatient(a.serviceId) ? 'FR-TR-09' : 'FR-JNZ-09'
export const currentStage = (a: Assignment) =>
  workflow(a.category).find((s) => !a.completed.includes(s.code))
export const assignmentStatus = (a: Assignment) =>
  a.held
    ? 'Ditahan / eskalasi'
    : !currentStage(a)
      ? 'Selesai'
      : a.completed.length === 0
        ? 'Permohonan baru'
        : currentStage(a)!.label
export const formByCode = (code: string) => forms.find((f) => f.code === code)
export const formFields = (code: string) =>
  formByCode(code)?.groups.flatMap((g) => g.fields) ?? []
export function setField(
  code: string,
  values: FormValues,
  label: string,
  value: unknown,
) {
  const field = formFields(code).find(
    (f) => f.kind === 'input' && f.label?.startsWith(label),
  )
  if (field && (values[field.id] === undefined || values[field.id] === ''))
    values[field.id] = value
}
export function getField(code: string, values: FormValues, label: string) {
  const field = formFields(code).find(
    (f) => f.kind === 'input' && f.label?.startsWith(label),
  )
  return field ? String(values[field.id] ?? '') : ''
}
export function financialSummary(
  code: string,
  values: FormValues,
  humanitarian = false,
) {
  const number = (v: unknown) => {
    const n = Number(v ?? 0)
    return Number.isFinite(n) && n >= 0 ? n : 0
  }
  const subtotal = formFields(code)
    .filter((f) => f.kind === 'cost')
    .flatMap((f) => f.items ?? [])
    .reduce(
      (sum, item) =>
        sum +
        Math.round(
          number(values[item.id + '-1']) * number(values[item.id + '-2']),
        ),
      0,
    )
  const entered =
    code === 'FR-TR-10'
      ? number(getField(code, values, 'Tagihan yang disetujui'))
      : code === 'FR-JNZ-04'
        ? number(getField(code, values, 'Tarif yang disetujui'))
        : subtotal
  const subsidy = Math.min(
    entered,
    number(
      getField(
        code,
        values,
        code === 'FR-JNZ-04'
          ? 'Nilai subsidi disetujui'
          : code === 'FR-TR-10'
            ? 'Subsidi yang disetujui'
            : 'Subsidi disetujui',
      ),
    ),
  )
  return {
    subtotal: entered,
    subsidy,
    due:
      humanitarian ||
      code === 'FR-JNZ-07' ||
      (!humanitarian &&
        getField(code, values, 'Penugasan kemanusiaan').toLowerCase() === 'ya')
        ? 0
        : Math.max(0, entered - subsidy),
  }
}
export function assignmentDue(a: Assignment): number | null {
  if (a.category === 'kemanusiaan') return 0
  const code = [
    isPatient(a.serviceId) ? 'FR-TR-07' : 'FR-JNZ-10',
    a.category === 'bantuan-sosial'
      ? 'FR-JNZ-04'
      : isPatient(a.serviceId)
        ? 'FR-TR-03'
        : 'FR-JNZ-03',
  ].find((c) => a.completed.includes(c) && a.forms[c])
  return code ? financialSummary(code, a.forms[code]!).due : null
}
export function initialValues(a: Assignment, code: string): FormValues {
  const v: FormValues = {}
  setField(code, v, 'Nomor registrasi penugasan', a.id)
  const now = new Date(a.createdAt).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
  })
  setField(code, v, 'Tanggal / jam pencatatan', now)
  for (const key of [
    'Nama / identitas pasien',
    'Identitas pasien / RM',
    'Identitas jenazah / kode sementara',
    'Identitas terverifikasi / kode sementara unik',
    'Kode identitas / nomor kejadian',
  ])
    setField(code, v, key, a.subject)
  for (const key of [
    'Lokasi jemput / Fasyankes pengirim',
    'Lokasi jemput dan akses',
    'Pengirim / unit asal',
  ])
    setField(code, v, key, a.origin)
  for (const key of [
    'Tujuan / Fasyankes penerima',
    'Tujuan / penerima',
    'Tujuan / instansi penerima',
    'Penerima / unit tujuan',
  ])
    setField(code, v, key, a.destination)
  for (const key of [
    'Kategori penugasan',
    'Kategori',
    'Kelas layanan',
    'Klasifikasi layanan',
    'Klasifikasi',
  ])
    setField(code, v, key, categories[a.category])
  for (const key of ['Nomor armada / nomor polisi'])
    setField(code, v, key, a.vehicle)
  const service = serviceOf(a.serviceId)
  if (service)
    for (const key of [
      'Jenis rute',
      'Jadwal / rute',
      'Rute',
      'Rute dan zona dasar',
    ])
      setField(code, v, key, serviceLabel(service))
  const estimateCode = isPatient(a.serviceId) ? 'FR-TR-03' : 'FR-JNZ-03'
  const estimate = a.forms[estimateCode]
  const previous =
    estimate && a.completed.includes(estimateCode)
      ? financialSummary(estimateCode, estimate)
      : null
  if (previous) {
    setField(code, v, 'Estimasi sebelumnya (Rp)', previous.due)
    if (code === 'FR-JNZ-04')
      setField(code, v, 'Tarif yang disetujui (Rp)', previous.subtotal)
  }
  if (
    code === 'FR-TR-10' &&
    a.forms['FR-TR-07'] &&
    a.completed.includes('FR-TR-07')
  ) {
    const actual = financialSummary('FR-TR-07', a.forms['FR-TR-07'])
    setField(code, v, 'Tagihan yang disetujui (Rp)', actual.subtotal)
    setField(code, v, 'Subsidi yang disetujui (Rp)', actual.subsidy)
  }
  if (a.category === 'kemanusiaan') {
    setField(code, v, 'Penugasan kemanusiaan Rp0?', 'Ya')
    setField(code, v, 'Estimasi sebelumnya (Rp)', 0)
    setField(code, v, 'Jumlah diterima (Rp)', 0)
  } else {
    setField(code, v, 'Penugasan kemanusiaan Rp0?', 'Tidak')
  }
  return v
}
export const requiredFields: Record<string, string[]> = {
  'FR-TR-09': ['13', '14', '15', '17', '20', '21', '31'],
  'FR-JNZ-09': ['13', '14', '15', '17', '20', '21', '31'],
  'FR-TR-01': [
    '12',
    '13',
    '15',
    '17',
    '18',
    '23',
    '26',
    '32',
    '33',
    '34',
    '37',
  ],
  'FR-TR-02': [
    '12',
    '13',
    '14',
    '15',
    '16',
    '17',
    '30',
    '33',
    '34',
    '35',
    '37',
    '38',
  ],
  'FR-TR-03': ['12', '13', '14', '39', '41', '42', '43'],
  'FR-TR-04': ['12', '15', '38', '40', '41', '42'],
  'FR-TR-05': ['12', '13', '15', '38', '39', '40'],
  'FR-TR-06': ['12', '14', '15', '16', '28', '29', '30', '31'],
  'FR-TR-07': ['12', '14', '15', '45', '46', '47', '48'],
  'FR-TR-08': ['12', '13', '31', '32', '34', '35', '36'],
  'FR-TR-10': ['13', '15', '19', '20', '21', '26', '28', '29'],
  'FR-JNZ-01': [
    '12',
    '13',
    '14',
    '15',
    '20',
    '21',
    '22',
    '23',
    '30',
    '31',
    '33',
    '34',
  ],
  'FR-JNZ-02': ['14', '15', '16', '27', '28', '30', '38', '39', '40', '41'],
  'FR-JNZ-03': ['12', '13', '14', '33', '34', '35'],
  'FR-JNZ-04': [
    '12',
    '15',
    '17',
    '20',
    '22',
    '24',
    '25',
    '26',
    '29',
    '30',
    '31',
  ],
  'FR-JNZ-05': ['12', '14', '15', '40', '42', '43', '44'],
  'FR-JNZ-06': [
    '12',
    '13',
    '15',
    '17',
    '18',
    '32',
    '33',
    '34',
    '35',
    '36',
    '37',
  ],
  'FR-JNZ-07': ['12', '13', '17', '18', '19', '31', '32', '35', '36', '37'],
  'FR-JNZ-08': ['12', '14', '15', '17', '42', '43', '44'],
  'FR-JNZ-10': ['12', '13', '16', '17', '18', '35', '40', '42', '43'],
}
const criticalCheck =
  /rem|roda|ban|lampu|sirene|kelayakan|tandu|pengikat|pengaman|oksigen|personel|kru|apd|alat komunikasi|dokumen|identitas|segel/i
export function validateStage(
  a: Assignment,
  code: string,
  values: FormValues,
  confirmed: boolean,
  safe: boolean,
): string | null {
  if (a.held)
    return 'Penugasan ditahan. Catat tindak lanjut sesuai SPO; jangan melanjutkan sampai petugas berwenang mengonfirmasi.'
  if (currentStage(a)?.code !== code)
    return 'Hanya tahap aktif yang dapat diselesaikan.'
  if (!confirmed)
    return 'Konfirmasi bahwa formulir telah diperiksa dan keputusan manual dicatat.'
  if (
    ['FR-TR-01', 'FR-TR-02', 'FR-JNZ-01', 'FR-JNZ-02'].includes(code) &&
    !safe
  )
    return 'Keputusan petugas berwenang belum dikonfirmasi. Jangan lanjutkan jika ada kondisi gawat, keraguan, atau izin belum lengkap.'
  const fields = formFields(code)
  const missing = (requiredFields[code] ?? []).filter(
    (id) => !String(values[id] ?? '').trim(),
  )
  if (missing.length)
    return (
      'Lengkapi isian wajib: ' +
      missing
        .map((id) => fields.find((f) => f.id === id)?.label ?? id)
        .join('; ') +
      '.'
    )
  for (const table of fields.filter((f) => f.kind === 'cost'))
    for (const item of table.items ?? []) {
      for (const suffix of ['-1', '-2']) {
        const v = values[item.id + suffix]
        if (
          v === undefined ||
          String(v).trim() === '' ||
          !Number.isFinite(Number(v)) ||
          Number(v) < 0
        )
          return 'Lengkapi jumlah dan tarif setiap komponen biaya dengan angka non-negatif (isi 0 bila tidak berlaku).'
      }
    }
  if (
    a.category !== 'kemanusiaan' &&
    getField(code, values, 'Penugasan kemanusiaan').toLowerCase() === 'ya'
  )
    return 'Kategori penugasan bukan kemanusiaan.'
  if (
    a.category === 'kemanusiaan' &&
    code === 'FR-JNZ-10' &&
    Number(getField(code, values, 'Jumlah diterima') || 0) !== 0
  )
    return 'Penugasan kemanusiaan: kewajiban pengguna dan penerimaan layanan harus Rp0.'

  for (const table of fields.filter((f) => f.kind === 'check'))
    for (const item of table.items ?? []) {
      const status = values[item.id + '-status']
      if (
        status !== 'Memenuhi' &&
        !(
          status === 'Tidak berlaku' &&
          !criticalCheck.test(item.label) &&
          String(values[item.id + '-note'] ?? '').trim()
        )
      )
        return 'Daftar tilik belum memenuhi atau belum diperiksa. Catat koreksi dan verifikasi ulang.'
    }
  return null
}
export function createAssignment(
  id: string,
  input: Pick<
    Assignment,
    'category' | 'serviceId' | 'subject' | 'origin' | 'destination' | 'vehicle'
  >,
  demo = false,
): Assignment {
  if (
    !catalog.serviceCatalog.types.some((s) => s.id === input.serviceId) ||
    isPatient(input.serviceId) !==
      ['reguler', 'kritikal'].includes(input.category)
  )
    throw Error('Kategori dan rute layanan tidak sesuai.')
  const createdAt = new Date().toISOString()
  return {
    id,
    ...input,
    createdAt,
    completed: [],
    forms: {},
    held: false,
    holdReason: '',
    demo,
    activity: [
      {
        label: 'Permohonan diregistrasi',
        at: createdAt,
        role: 'Petugas Posko',
      },
    ],
  }
}
