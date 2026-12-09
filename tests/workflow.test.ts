import { describe, it, expect } from 'vitest'
import {
  workflow,
  createAssignment,
  currentStage,
  initialValues,
  validateStage,
  formFields,
  requiredFields,
  assignmentDue,
  financialSummary,
  incidentCode,
} from '../shared/domain/workflow'
import type { Category } from '../shared/domain/workflow'
const patient = () =>
  createAssignment('TR-TEST', {
    category: 'reguler',
    serviceId: 'NE-P01',
    subject: 'DEMO',
    origin: 'A',
    destination: 'B',
    vehicle: '',
  })
describe('category-specific workflows', () => {
  it.each([
    ['reguler', 9],
    ['kritikal', 9],
    ['terencana', 7],
    ['kemanusiaan', 7],
    ['bantuan-sosial', 8],
  ] as const)('%s has %s stages', (category, count) => {
    const stages = workflow(category)
    expect(stages).toHaveLength(count)
    expect(
      stages.every(
        (s) => formFields(s.code).length > 0 && !s.code.endsWith('-09'),
      ),
    ).toBe(true)
  })
  it('humanitarian excludes tariff and subsidy forms', () => {
    const a = createAssignment('JNZ-TEST', {
      category: 'kemanusiaan',
      serviceId: 'NE-J03',
      subject: 'DEMO',
      origin: 'A',
      destination: 'B',
      vehicle: '',
    })
    expect(workflow(a.category).map((s) => s.code)).toEqual([
      'FR-JNZ-01',
      'FR-JNZ-02',
      'FR-JNZ-05',
      'FR-JNZ-06',
      'FR-JNZ-07',
      'FR-JNZ-08',
      'FR-JNZ-10',
    ])
    expect(assignmentDue(a)).toBe(0)
    expect(incidentCode(a)).toBe('FR-JNZ-09')
    expect(
      financialSummary('FR-JNZ-10', initialValues(a, 'FR-JNZ-10'), true).due,
    ).toBe(0)
  })
  it('cannot skip steps, advance without authorization or empty required fields', () => {
    const a = patient(),
      code = currentStage(a)!.code,
      values = initialValues(a, code)
    expect(validateStage(a, 'FR-TR-02', {}, true, true)).toContain(
      'tahap aktif',
    )
    expect(validateStage(a, code, values, true, false)).toContain(
      'belum dikonfirmasi',
    )
    expect(validateStage(a, code, values, true, true)).toContain('Lengkapi')
    for (const id of requiredFields[code]!) values[id] = 'Simulasi'
    expect(validateStage(a, code, values, true, true)).toBeNull()
    a.held = true
    expect(validateStage(a, code, values, true, true)).toContain('ditahan')
  })
  it('each mandatory field corresponds to an actual input', () => {
    for (const [code, ids] of Object.entries(requiredFields))
      for (const id of ids)
        expect(
          formFields(code).some((f) => f.id === id && f.kind === 'input'),
        ).toBe(true)
  })
})
