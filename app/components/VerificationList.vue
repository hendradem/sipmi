<script setup lang="ts">
import { requirementLabels } from '../../shared/domain/operations'
import type { Check } from '../../shared/domain/operations'
const props=defineProps<{ids:string[];modelValue:Record<string,Check>; critical?:string[]}>()
function get(k:string){return props.modelValue[k]??={status:'unverified',reason:''}}
</script>
<template><div class="check-list"><div v-for="id in ids" :key="id" class="check-row"><div><strong>{{requirementLabels[id]||id.replaceAll('_',' ')}}</strong><small v-if="critical?.includes(id)" class="muted">Wajib terverifikasi</small></div><label class="sr-only" :for="'check-'+id">Status {{id}}</label><select :id="'check-'+id" v-model="get(id).status"><option value="unverified">Belum diverifikasi</option><option value="verified">Terverifikasi</option><option value="failed">Tidak memenuhi</option><option v-if="!critical?.includes(id)" value="not_applicable">Tidak berlaku</option></select><input v-model="get(id).reason" :aria-label="'Catatan '+id" placeholder="Catatan / alasan"></div></div></template>
