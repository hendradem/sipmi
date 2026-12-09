import {z} from 'zod'
import catalog from '../config/catalog.json' with { type: 'json' }
export { catalog }
export const money = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n)
export const routeLabels: Record<string,string> = {home:'Rumah',hospital:'Rumah sakit',cemetery:'Makam'}
export const serviceLabel = (s: typeof catalog.serviceCatalog.types[number]) => routeLabels[s.origin]+' → '+routeLabels[s.destination]
export const serviceOf = (id:string) => catalog.serviceCatalog.types.find(s=>s.id===id)
export const isPatient = (id:string) => serviceOf(id)?.group==='patient_transport'
export type Decision = 'unverified'|'verified'|'failed'|'not_applicable'
export type Check = {status:Decision;reason:string}
export const requirementLabels:Record<string,string> = {
 requester_identity:'Identitas pemohon',patient_identity:'Identitas pasien',deceased_identity:'Identitas jenazah',clinical_assessment_by_authorized_person:'Asesmen oleh tenaga berwenang',non_emergency_eligibility_confirmed:'Kelayakan non-emergency terkonfirmasi',transport_consent:'Persetujuan transportasi',lawful_death_documentation:'Dokumen kematian diverifikasi',transport_risk_assessment:'Asesmen risiko transportasi',receiving_party_confirmation:'Konfirmasi pihak penerima',purpose_of_visit:'Tujuan kunjungan',discharge_confirmation:'Konfirmasi kepulangan',home_receiver_confirmation:'Konfirmasi penerima di rumah',transfer_document:'Dokumen transfer',receiving_hospital_confirmation:'Konfirmasi RS penerima',clinical_transport_plan:'Rencana transport klinis',hospital_release:'Izin keluar rumah sakit',transfer_purpose:'Tujuan transfer',cemetery_confirmation:'Konfirmasi makam',exhumation_authorization:'Izin pembongkaran makam',authorized_preparation:'Persiapan oleh pihak berwenang',handover_document:'Dokumen serah terima',destination_cemetery_confirmation:'Konfirmasi makam tujuan',competent_authority_instruction:'Instruksi otoritas berwenang'
}
export function requirements(id:string, forensic:'yes'|'no'|'unknown') {
 const s=serviceOf(id); if(!s) return []
 const p=catalog.serviceCatalog.requirementPolicy
 return [...new Set([...(isPatient(id)?p.patientCommon:p.funeralCommon),...s.extraRequirements,...(!isPatient(id)&&forensic==='yes'?['competent_authority_instruction']:[])])]
}
export const verified=(ids:string[],checks:Record<string,Check>,critical:string[]=ids)=>ids.length>0&&ids.every(k=>checks[k]?.status==='verified'||(!critical.includes(k)&&checks[k]?.status==='not_applicable'&&Boolean(checks[k]?.reason.trim())))
export type Leg={type:string;km:number;billable:boolean}
export type Extra={label:string;amount:number;reason:string}
export type PriceInput={serviceId:string;legs:Leg[];waiting:number;nurse:number;handler:number;extras:Extra[];subsidy:number;humanitarian:boolean}
export const defaults=(id='NE-P01'):PriceInput=>({serviceId:id,legs:[{type:'Mobilisasi',km:0,billable:true},{type:'Perjalanan layanan',km:0,billable:true},{type:'Kembali',km:0,billable:true}],waiting:0,nurse:0,handler:0,extras:[],subsidy:0,humanitarian:false})
export function finite(n:number,name:string,max=1e12) {if(!z.number().finite().min(0).max(max).safeParse(n).success)throw Error(name+' harus angka non-negatif yang valid.');return n}
export function price(i:PriceInput){
 const s=serviceOf(i.serviceId);const p=catalog.pricing.plans.find(p=>p.id===s?.tariffPlanId);if(!s||!p)throw Error('Pilih jenis layanan.')
 const km=i.legs.reduce((sum,l)=>sum+(l.billable?finite(l.km,'Jarak',100000):0),0)
 i.legs.forEach(l=>{finite(l.km,'Jarak',100000);if(Math.abs(l.km*100-Math.round(l.km*100))>0.000001)throw Error('Jarak maksimal dua desimal.')});finite(i.waiting,'Menunggu',100000);finite(i.nurse,'Jumlah perawat',100);finite(i.handler,'Jumlah petugas',100);finite(i.subsidy,'Subsidi',100)
 if(![i.waiting,i.nurse,i.handler].every(Number.isInteger))throw Error('Durasi menit dan jumlah personel harus bilangan bulat.')
 const line=(label:string,quantity:number,rate:number)=>({label,quantity,rate,amount:Math.round(quantity*rate)})
 const lines=[line('Tarif dasar',1,p.basePrice),line('Km tambahan',Math.max(0,km-p.includedKm),p.distanceRate),line('Menunggu (menit)',Math.max(0,i.waiting-p.freeWaitingMinutes),p.waitingRateHourly/60)]
 if(isPatient(i.serviceId)&&i.nurse)lines.push(line('Perawat tambahan',i.nurse,75000))
 if(!isPatient(i.serviceId)&&i.handler)lines.push(line('Petugas tambahan',i.handler,50000))
 const used=new Set<string>();for(const e of i.extras){if(!e.label.trim()||!e.reason.trim())throw Error('Komponen manual memerlukan nama dan alasan.');if(used.has(e.label.trim().toLowerCase()))throw Error('Komponen biaya ganda.');used.add(e.label.trim().toLowerCase());lines.push(line(e.label,1,finite(e.amount,'Biaya manual')))}
 const subtotal=lines.reduce((s,l)=>s+l.amount,0);const subsidy=i.humanitarian&&!isPatient(i.serviceId)?subtotal:Math.round(subtotal*i.subsidy/100)
 return {version:catalog.pricing.version,km,lines,subtotal,subsidy,total:subtotal-subsidy}
}
export type UnitInput={fuelPrice:number;efficiency:number;annualKm:number;maintenance:number;tires:number;replacement:number;residual:number;life:number;fixed:number}
export function unitCost(i:UnitInput){Object.entries(i).forEach(([k,v])=>finite(v,k));if(i.efficiency<=0||i.annualKm<=0||i.life<=0||i.residual>i.replacement)throw Error('Efisiensi, jarak dan usia harus positif; nilai residu tidak boleh melebihi nilai kendaraan.');let lines=[i.fuelPrice/i.efficiency,i.maintenance/i.annualKm,i.tires/i.annualKm,(i.replacement-i.residual)/i.life/i.annualKm,i.fixed/i.annualKm];return {lines,total:lines.reduce((a,b)=>a+b,0)}}
export const stages=['Draft','Skrining','Verifikasi','Estimasi','Persetujuan','Penugasan','Kesiapan','Perjalanan','Serah terima','Rekonsiliasi','Ditutup']
export function snapshot(i:PriceInput){return {id:crypto.randomUUID(),createdAt:new Date().toISOString(),input:JSON.parse(JSON.stringify(i)) as PriceInput,...price(i)}}
