import { defineStore } from 'pinia'
import type { Check, snapshot } from '../../shared/domain/operations'
type Snap=ReturnType<typeof snapshot>
export const useSession=defineStore('session',()=>{
 const draft=reactive({id:'',serviceId:'NE-P01',step:0,requester:'',phone:'',subject:'',origin:'',destination:'',schedule:'',urgent:'unknown',forensic:'unknown' as 'yes'|'no'|'unknown',verifier:'',eligible:'unknown',checks:{} as Record<string,Check>,estimate:null as Snap|null,history:[] as Snap[],consent:false,vehicle:'',personnel:'',confirmedBy:'',pre:{} as Record<string,Check>,readyBy:'',handover:{} as Record<string,Check>,receiver:'',handoverTime:'',actual:null as Snap|null,variance:'',post:{} as Record<string,Check>,disposition:'',status:''})
 const formValues=reactive<Record<string,Record<string,unknown>>>({})
 function reset(){Object.assign(draft,{id:crypto.randomUUID(),step:0,requester:'',phone:'',subject:'',origin:'',destination:'',schedule:'',urgent:'unknown',forensic:'unknown',verifier:'',eligible:'unknown',checks:{},estimate:null,history:[],consent:false,vehicle:'',personnel:'',confirmedBy:'',pre:{},readyBy:'',handover:{},receiver:'',handoverTime:'',actual:null,variance:'',post:{},disposition:'',status:''});Object.keys(formValues).forEach(k=>delete formValues[k])}
 function setEstimate(s:Snap){if(draft.estimate)draft.history.push(draft.estimate);draft.estimate=s;draft.consent=false;draft.vehicle='';draft.personnel='';draft.confirmedBy='';draft.pre={};draft.readyBy='';draft.actual=null;draft.step=4}
 return {draft,formValues,reset,setEstimate}
})
