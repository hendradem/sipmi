<script setup lang="ts">
import { catalog, defaults, price, money, serviceLabel, isPatient, snapshot } from '../../shared/domain/operations'
import type { PriceInput } from '../../shared/domain/operations'
const props=defineProps<{serviceId?:string;initial?:PriceInput; action?:string}>()
const emit=defineEmits<{save:[value:ReturnType<typeof snapshot>]}>()
const form=reactive<PriceInput>(props.initial?JSON.parse(JSON.stringify(props.initial)):defaults(props.serviceId))
const result=computed(()=>{try{return {value:price(form),error:''}}catch(e){return {value:null,error:(e as Error).message}}})
const s=computed(()=>catalog.serviceCatalog.types.find(s=>s.id===form.serviceId))
const plan=computed(()=>catalog.pricing.plans.find(p=>p.id===s.value?.tariffPlanId))
const copied=ref('')
async function copy(){if(!result.value.value)return;try{await navigator.clipboard.writeText('SIPMI — SIMULASI\n'+s.value?.id+' · '+result.value.value.version+'\n'+result.value.value.lines.map(l=>l.label+': '+money(l.amount)).join('\n')+'\nTotal: '+money(result.value.value.total));copied.value='Estimasi disalin tanpa identitas.'}catch{copied.value='Tidak dapat menyalin; gunakan cetak.'}}
function save(){if(result.value.value)emit('save',snapshot(JSON.parse(JSON.stringify(form))))}
</script>
<template>
<div class="calculator">
<section class="panel">
<h2>Parameter perjalanan</h2><p class="muted">Tarif simulasi versi {{catalog.pricing.version}}. Belum disahkan.</p>
<label>Jenis layanan<select v-model="form.serviceId" :disabled="!!serviceId"><option v-for="s in catalog.serviceCatalog.types" :key="s.id" :value="s.id">{{s.id}} · {{serviceLabel(s)}}</option></select></label>
<div v-if="plan" class="notice">Dasar {{money(plan.basePrice)}} / {{plan.includedKm}} km · tambahan {{money(plan.distanceRate)}}/km. Menunggu gratis {{plan.freeWaitingMinutes}} menit.</div>
<div class="leg" v-for="(leg,i) in form.legs" :key="i"><label>{{leg.type}} (km)<input type="number" min="0" step=".01" v-model.number="leg.km"></label><label class="inline"><input type="checkbox" v-model="leg.billable"> Dibebankan</label></div>
<div class="fields"><label>Menunggu (menit)<input type="number" min="0" v-model.number="form.waiting"></label><label v-if="isPatient(form.serviceId)">Perawat tambahan<input type="number" min="0" v-model.number="form.nurse"></label><label v-else>Petugas tambahan<input type="number" min="0" v-model.number="form.handler"></label><label>Subsidi (%)<input type="number" min="0" max="100" v-model.number="form.subsidy"></label></div>
<label v-if="!isPatient(form.serviceId)" class="inline"><input v-model="form.humanitarian" type="checkbox"> Penugasan kemanusiaan Rp0 (simulasi)</label>
<h3>Komponen tambahan manual</h3><p class="muted">Isi hanya biaya yang belum termasuk; catat alasan. Kebijakan personel/oksigen perlu validasi.</p>
<div v-for="(e,i) in form.extras" :key="i" class="fields"><label>Komponen<input v-model="e.label"></label><label>Biaya (Rp)<input type="number" min="0" v-model.number="e.amount"></label><label>Alasan<input v-model="e.reason"></label><button class="secondary" @click="form.extras.splice(i,1)">Hapus</button></div>
<button class="secondary" @click="form.extras.push({label:'',amount:0,reason:''})">+ Komponen</button>
</section>
<section class="panel result"><span class="tag">SIMULASI</span><h2>Rincian estimasi</h2><p v-if="result.error" role="alert" class="error">{{result.error}}</p><template v-if="result.value"><p class="muted">Jarak dibebankan: {{result.value.km}} km</p><div class="bill-row" v-for="l in result.value.lines" :key="l.label"><span>{{l.label}}</span><b>{{money(l.amount)}}</b></div><div class="bill-row"><span>Subtotal</span><b>{{money(result.value.subtotal)}}</b></div><div class="bill-row"><span>Subsidi</span><b>−{{money(result.value.subsidy)}}</b></div><div class="total"><small>Total kewajiban simulasi</small><strong>{{money(result.value.total)}}</strong></div><div class="actions no-print"><button v-if="action" @click="save">{{action}}</button><button class="secondary" @click="copy">Salin</button><button class="secondary" @click="windowPrint">Cetak</button></div><p aria-live="polite">{{copied}}</p></template><p class="muted">Bukan tarif resmi, kuitansi, atau persetujuan layanan.</p></section>
</div>
</template>
<script lang="ts">
const windowPrint=()=>window.print()
</script>
