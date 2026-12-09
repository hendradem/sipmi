import {describe,it,expect} from 'vitest'
import {catalog,defaults,price,requirements,verified,unitCost,snapshot} from '../shared/domain/operations'
import forms from '../shared/config/forms.json'
describe('SIPMI domain',()=>{
 it('nine service routes, 20 draft forms',()=>{expect(catalog.serviceCatalog.types).toHaveLength(9);expect(forms).toHaveLength(20);expect(new Set(forms.map(f=>f.code)).size).toBe(20)})
 it.each([['NE-P01',40,290000],['NE-J01',10,150000],['NE-J05',50,435000]] as const)('price %s %s km', (id,km,total)=>{let p=defaults(id);p.legs[1]!.km=km;expect(price(p).total).toBe(total)})
 it('wait, nurse and subsidy',()=>{let p=defaults();p.legs[1]!.km=40;p.waiting=90;p.nurse=1;p.subsidy=50;expect(price(p).total).toBe(195000)})
 it('excludes nonbillable leg',()=>{let p=defaults();p.legs[0]!.km=100;p.legs[0]!.billable=false;expect(price(p).total).toBe(200000)})
 it('rejects invalid input',()=>{let p=defaults();p.legs[0]!.km=-1;expect(()=>price(p)).toThrow();p.legs[0]!.km=Infinity;expect(()=>price(p)).toThrow();p.legs[0]!.km=0;p.extras.push({label:'Tol',amount:1000,reason:''});expect(()=>price(p)).toThrow()})
 it('full subsidy and humanitarian',()=>{let p=defaults();p.subsidy=100;expect(price(p).total).toBe(0);let j=defaults('NE-J01');j.humanitarian=true;expect(price(j).total).toBe(0)})
 it('authorization and critical failures block',()=>{let ids=requirements('NE-J05','yes');expect(ids).toContain('exhumation_authorization');expect(ids).toContain('competent_authority_instruction');expect(verified(ids,{})).toBe(false);expect(verified(['critical'],{critical:{status:'not_applicable',reason:'not present'}})).toBe(false);expect(verified(['critical'],{critical:{status:'failed',reason:'failed'}})).toBe(false)})
 it('unit cost',()=>{expect(unitCost({fuelPrice:13000,efficiency:8,annualKm:30000,maintenance:21000000,tires:9000000,replacement:450000000,residual:0,life:10,fixed:11250000}).total).toBe(4500)})
 it('snapshot independent of later inputs',()=>{const i=defaults();const s=snapshot(i);i.legs[1]!.km=40;expect(s.total).toBe(200000);expect(s.input.legs[1]!.km).toBe(0)})
})
