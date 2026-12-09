<script setup lang="ts">
import forms from '../../shared/config/forms.json'
import {money} from '../../shared/domain/operations'
import {useSession} from '../stores/session'
type Field={kind:string;id:string;label?:string;columns?:string[];items?:{id:string;label:string}[];rows?:number}
const session=useSession(), selected=ref(forms[0]!.code)
const form=computed(()=>forms.find(f=>f.code===selected.value)!)
const values=computed(()=>session.formValues[selected.value]??={})
const fieldValue=(id:string)=>String(values.value[id]??'')
function set(id:string,value:string){values.value[id]=value}
function val(id:string){const n=Number(values.value[id]??0);return Number.isFinite(n)&&n>=0?n:0}
const subtotal=computed(()=>form.value.groups.flatMap(g=>g.fields as Field[]).filter(f=>f.kind==='cost').flatMap(f=>f.items??[]).reduce((sum,r)=>sum+Math.round(val(r.id+'-1')*val(r.id+'-2')),0))
function totals(label:string){const all=form.value.groups.flatMap(g=>g.fields as Field[]);const find=(start:string)=>all.find(f=>f.label?.startsWith(start));const subsidy=val(find('Subsidi disetujui')?.id??'');const humanitarian=fieldValue(find('Penugasan kemanusiaan')?.id??'').toLowerCase()==='ya';const base=form.value.code==='FR-TR-10'?val(find('Tagihan yang disetujui')?.id??''):subtotal.value;const due=humanitarian?0:Math.max(0,base-subsidy);if(label.includes('TARIF KEPADA'))return 0;if(label==='SELISIH PENERIMAAN')return val(find('Penerimaan terverifikasi')?.id??'')-due;if(label.includes('SELISIH'))return due-val(find('Estimasi sebelumnya')?.id??'');if(label.includes('KEWAJIBAN'))return due;return subtotal.value}
function print(){document.body.classList.add('print-form');window.print();document.body.classList.remove('print-form')}
</script>
<template>
<div class="forms-layout">
<aside class="panel form-nav no-print"><h2>Daftar induk</h2><button v-for="f in forms" :key="f.code" :class="['form-link',{active:selected===f.code}]" @click="selected=f.code"><b>{{f.code}}</b><span>{{f.title}}</span></button></aside>
<section class="panel form-sheet"><div class="row"><div><span class="tag">{{form.code}} · REV. 00</span><h2>{{form.title}}</h2><p class="muted">{{form.description}}</p></div><button class="secondary no-print" @click="print">Cetak A4</button></div><p class="notice">DRAFT / SIMULASI — BUKAN DOKUMEN RESMI. Data uji saja; tidak ada tanda tangan atau persetujuan otomatis.</p>
<div v-for="g in form.groups" :key="g.title"><h3 class="section-title">{{g.title}}</h3><template v-for="raw in g.fields" :key="raw.id"><template v-if="raw.kind==='input'"><label>{{raw.label}}<input :value="fieldValue(raw.id)" @input="set(raw.id,($event.target as HTMLInputElement).value)" :placeholder="raw.label?.includes('paraf')?'Nama petugas (simulasi)':''"></label></template><p v-else-if="raw.kind==='note'" class="notice">{{raw.label}}</p><div v-else-if="raw.kind==='total'" class="bill-row"><b>{{raw.label}}</b><b>{{money(totals(raw.label??''))}}</b></div><div v-else class="table-wrap"><table><thead><tr><th v-for="c in raw.columns" :key="c">{{c}}</th></tr></thead><tbody>
<template v-if="raw.kind==='repeat'"><tr v-for="r in Math.max(1,raw.rows??1)" :key="r"><td v-for="(c,j) in raw.columns" :key="j"><input :aria-label="c+' baris '+r" :value="fieldValue(raw.id+'-'+r+'-'+j)" @input="set(raw.id+'-'+r+'-'+j,($event.target as HTMLInputElement).value)"></td></tr></template>
<tr v-else v-for="(item,i) in raw.items" :key="item.id"><template v-if="raw.kind==='check'"><td>{{i+1}}</td><td>{{item.label}}</td><td><select :aria-label="item.label" :value="fieldValue(item.id+'-status')" @change="set(item.id+'-status',($event.target as HTMLSelectElement).value)"><option value="">Belum diperiksa</option><option>Memenuhi</option><option>Tidak memenuhi</option><option>Tidak berlaku</option></select></td><td><input :aria-label="'Catatan '+item.label" :value="fieldValue(item.id+'-note')" @input="set(item.id+'-note',($event.target as HTMLInputElement).value)"></td></template><template v-else><td>{{item.label}}</td><td v-for="(c,j) in (raw.columns??[]).slice(1)" :key="j"><span v-if="raw.kind==='cost'&&j===2">{{money(Math.round(val(item.id+'-1')*val(item.id+'-2')))}}</span><input v-else :aria-label="item.label+' '+c" :type="raw.kind==='cost'?'number':'text'" min="0" :value="fieldValue(item.id+'-'+(j+1))" @input="set(item.id+'-'+(j+1),($event.target as HTMLInputElement).value)"></td></template></tr>
</tbody></table></div></template></div>
<p class="muted">Formulir turunan draft SPO — data sesi tidak disimpan. Periksa semua hasil sebelum mencetak.</p></section>
</div>
</template>
