<script setup lang="ts">
import { forms } from '../../shared/domain/workflow'
import type { FormValues } from '../../shared/domain/workflow'
const group = ref('all'),
  selected = ref('FR-TR-01')
const values = useState<Record<string, FormValues>>(
  'blank-templates',
  () => ({}),
)
const visible = computed(() =>
  forms.filter((f) => group.value === 'all' || f.code.startsWith(group.value)),
)
const activeValues = computed(() => (values.value[selected.value] ??= {}))
watch(group, () => {
  selected.value = visible.value[0]!.code
})
</script>
<template>
  <div class="forms-layout">
    <aside class="panel form-nav no-print">
      <h2>Daftar induk</h2>
      <label
        >Jenis formulir<select v-model="group">
          <option value="all">Semua formulir</option>
          <option value="FR-TR">Transportasi pasien</option>
          <option value="FR-JNZ">Transportasi jenazah</option>
        </select></label
      >
      <button
        v-for="f in visible"
        :key="f.code"
        :class="['form-link', { active: selected === f.code }]"
        @click="selected = f.code"
      >
        <b>{{ f.code }}</b
        ><span>{{ f.title }}</span>
      </button>
    </aside>
    <FormEditor :key="selected" :code="selected" :model-value="activeValues" />
  </div>
</template>
