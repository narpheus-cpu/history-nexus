import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../files.js',import.meta.url),'utf8'),ctx=vm.createContext({});vm.runInContext(source.split('// UI integration.')[0],ctx);
const cases=[
 [{start_year:1650,date:'공화정기; 1650년 화면 근사 배치; 화면 근사 배치, 실제 발생 연도 확정 아님',date_precision:'approximate'},'1650년 · 확인 필요'],
 [{start_year:100,date:'100년'},'100년'],
 [{start_year:100,date:'100년 5월 1일',date_precision:'exact'},'100년'],
 [{start_year:100,end_year:120,date:'100~120년',date_precision:'exact',temporal_kind:'period'},'100~120년'],
 [{start_year:-2500,end_year:-1400,date:'근사 기간',date_precision:'approximate'},'기원전 2500~1400년 · 확인 필요'],
 [{start_year:-1,end_year:1,date_precision:'exact',temporal_kind:'period'},'기원전 1년~서기 1년'],
 [{start_year:100,date_precision:'unknown'},'100년 · 확인 필요'],
 [{start_year:100,date:'100년 이후',temporal_kind:'open',date_precision:'exact'},'100년 · 확인 필요'],
 [{start_year:100,end_year:null,temporal_kind:'period',date_precision:'exact'},'100년 · 확인 필요'],
 [{start_year:null,date:'연도 미상'},'연도 확인 필요']
];
for(const [event,expected] of cases){const before=JSON.stringify(event);ctx.event=Object.freeze(event);assert.equal(vm.runInContext('compactEventDate30(event)',ctx),expected);assert.equal(JSON.stringify(event),before);}
console.log('PASS: compact card-only years, exact/range/BCE/cross-era formatting, review markers and unchanged source dates.');
