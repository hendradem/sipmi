<script setup lang="ts">
import {catalog,serviceLabel,isPatient,requirements,verified,stages,money} from '../../shared/domain/operations'
import {useSession} from '../stores/session'
const store=useSession(), d=store.draft
const message=ref('')
const req=computed(()=>requirements(d.serviceId,d.forensic))
const pre=computed(()=>[...catalog.checklistTemplates.predepartureShared,...(isPatient(d.serviceId)?catalog.checklistTemplates.patientExtra:catalog.checklistTemplates.funeralExtra)])
const critical=computed(()=>pre.value.filter(x=>['vehicle_roadworthiness','vehicle_restraints','required_personnel','stretcher_lock','patient_restraint','required_basic_life_support_equipment','oxygen_if_required','clinical_transport_plan','body_transport_restraint','risk_based_ppe','identity_and_release_documents','required_containment'].includes(x)))
const hand=catalog.checklistTemplates.handover,post=catalog.checklistTemplates.decontamination
const safe=computed(()=>d.urgent==='no'&&d.eligible==='yes'&&(isPatient(d.serviceId)||d.forensic!=='unknown')&&!!d.verifier.trim()&&verified(req.value,d.checks))
const next=()=>{message.value='';const guards=[()=>{if(!d.id)d.id=crypto.randomUUID();return !!d.serviceId},()=>d.urgent==='no',()=>safe.value,()=>!!d.estimate,()=>d.consent,()=>!!d.vehicle.trim()&&!!d.personnel.trim()&&!!d.confirmedBy.trim(),()=>safe.value&&verified(pre.value,d.pre,critical.value)&&!!d.readyBy.trim()&&d.consent,()=>true,()=>!!d.receiver.trim()&&!!d.handoverTime&&verified(hand,d.handover),()=>!!d.actual&&(d.actual.total===d.estimate?.total||!!d.variance.trim())&&verified(post,d.post)&&!!d.disposition.trim()]
 if(guards[d.step]?.()){d.step++;return}message.value='Lengkapi seluruh konfirmasi yang diwajibkan. Status belum dapat dilanjutkan.'}
function reset(){if(confirm('Hapus semua isian sesi aktif?')){store.reset();message.value=''}}
function choose(id:string){if(id===d.serviceId)return;if(d.step>0&&!confirm('Ganti jenis layanan dan reset draf?'))return;store.reset();d.serviceId=id}
function refer(){d.status='Dirujuk / perlu tindak lanjut';message.value='Simulasi rujukan tercatat. Hubungi Posko dan ikuti SPO; aplikasi tidak mengirim penugasan.'}
function cancel(){if(d.step<7){const reason=prompt('Alasan pembatalan simulasi');if(reason?.trim()){d.status='Dibatalkan: '+reason;message.value='Draf dibatalkan.'}}}
function print(){window.print()}
</script>
<template>
<section class="panel"><div class="row"><div><span class="tag">DRAF SESI</span><h2>Alur layanan</h2><p class="muted">ID lokal: {{d.id||'Belum dibuat'}} · bukan nomor registrasi resmi</p></div><button class="secondary" @click="reset">Reset draf</button></div>
<div class="stepper"><span v-for="(s,i) in stages" :key="s" :class="{current:d.step===i,done:d.step>i}">{{i+1}}. {{s}}</span></div>
<div class="notice" v-if="d.urgent!=='no'&&d.step>0">Jika ada kondisi gawat atau tidak jelas, hubungi Posko / tenaga berwenang segera. Jangan menunggu estimasi biaya. <button class="secondary" @click="refer">Catat rujukan</button></div>
<p v-if="d.status" class="notice">{{d.status}} — tidak ada dispatch nyata.</p>
<template v-if="!d.status">
<div v-if="d.step===0"><h3>Registrasi permohonan uji</h3><label>Jenis layanan<select :value="d.serviceId" @change="choose(($event.target as HTMLSelectElement).value)"><option v-for="s in catalog.serviceCatalog.types" :key="s.id" :value="s.id">{{s.id}} · {{serviceLabel(s)}}</option></select></label><div class="fields"><label>Nama pemohon (fiktif)<input v-model="d.requester"></label><label>Kontak (fiktif)<input v-model="d.phone"></label><label>Identitas subjek (fiktif)<input v-model="d.subject"></label><label>Jadwal<input type="datetime-local" v-model="d.schedule"></label><label>Lokasi jemput<input v-model="d.origin"></label><label>Tujuan<input v-model="d.destination"></label></div></div>
<div v-if="d.step===1"><h3>Skrining manual</h3><label>Ada kekhawatiran darurat / kondisi tidak jelas?<select v-model="d.urgent"><option value="unknown">Belum diketahui</option><option value="yes">Ya — eskalasi</option><option value="no">Tidak, menurut petugas berwenang</option></select></label><label v-if="!isPatient(d.serviceId)">Kasus legal / forensik?<select v-model="d.forensic"><option value="unknown">Belum diketahui</option><option value="yes">Ya</option><option value="no">Tidak</option></select></label></div>
<div v-if="d.step===2"><h3>Verifikasi dokumen dan keputusan petugas</h3><VerificationList :ids="req" :model-value="d.checks" :critical="req"/><div class="fields"><label>Kelayakan oleh petugas berwenang<select v-model="d.eligible"><option value="unknown">Belum diputuskan</option><option value="yes">Dikonfirmasi</option><option value="no">Tidak memenuhi</option></select></label><label>Nama / kewenangan verifikator (simulasi)<input v-model="d.verifier"></label></div></div>
<div v-if="d.step===3"><PriceCalculator :service-id="d.serviceId" :initial="d.estimate?.input" action="Bekukan estimasi" @save="store.setEstimate"/></div>
<div v-if="d.step===4"><h3>Persetujuan biaya</h3><p>Total estimasi: <b>{{money(d.estimate?.total??0)}}</b> · {{d.estimate?.version}}</p><label class="inline"><input v-model="d.consent" type="checkbox"> Persetujuan simulasi untuk estimasi ini telah dicatat.</label><button class="secondary" @click="d.step=3">Revisi estimasi</button></div>
<div v-if="d.step===5"><div class="fields"><label>Armada (fiktif)<input v-model="d.vehicle"></label><label>Kru / peran (fiktif)<input v-model="d.personnel"></label><label>Konfirmasi oleh<input v-model="d.confirmedBy"></label></div></div>
<div v-if="d.step===6"><VerificationList :ids="pre" :model-value="d.pre" :critical="critical"/><label>Verifikasi kesiapan oleh<input v-model="d.readyBy"></label></div>
<div v-if="d.step===7"><p>Perjalanan simulasi tercatat; lanjutkan hanya setelah serah terima.</p><button class="secondary" @click="refer">Catat eskalasi / insiden</button></div>
<div v-if="d.step===8"><VerificationList :ids="hand" :model-value="d.handover" :critical="hand"/><div class="fields"><label>Penerima (fiktif)<input v-model="d.receiver"></label><label>Waktu serah terima<input type="datetime-local" v-model="d.handoverTime"></label></div></div>
<div v-if="d.step===9"><PriceCalculator :service-id="d.serviceId" :initial="d.actual?.input??d.estimate?.input" action="Simpan realisasi" @save="d.actual=$event"/><p v-if="d.actual">Estimasi {{money(d.estimate?.total??0)}} · Aktual {{money(d.actual.total)}} · Selisih {{money(d.actual.total-(d.estimate?.total??0))}}</p><label>Alasan selisih / bukti simulasi<input v-model="d.variance"></label><h3>Pascapelayanan</h3><VerificationList :ids="post" :model-value="d.post" :critical="post"/><label>Disposisi administratif eksternal (simulasi)<input v-model="d.disposition"></label></div>
<div v-if="d.step===10"><h3>Simulasi selesai</h3><p>Dokumentasi lokal saja; bukan penutupan administratif resmi atau bukti pembayaran.</p><button @click="print">Cetak ringkasan</button></div>
<p v-if="message" role="alert" class="error">{{message}}</p><div class="actions no-print"><button v-if="d.step<10&&d.step!==3" @click="next">{{d.step===6?'Konfirmasi keberangkatan simulasi':'Lanjutkan'}}</button><button v-if="d.step<7" class="secondary" @click="cancel">Batalkan</button></div>
</template>
</section>
</template>
