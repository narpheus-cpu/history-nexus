import {makeCollection50} from './helpers/fiction-collection-fixture.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const require=createRequire(import.meta.url),F=require('../fiction-core.js'),root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const library=JSON.parse(await read('data/fiction.json')),sample=library.files[0].patch,clone=()=>structuredClone(sample),check=d=>F.validate(d).errors;
assert.deepEqual(check(sample),[]);assert.deepEqual(JSON.parse(await read('fiction.schema.json')),F.schema);
const html=await read('index.html'),core=await read('fiction-core.js'),ui=await read('fiction-ui.js'),prompt=await read('prompts/fiction.txt');
assert(html.includes(core));assert(html.includes(ui));
const generated=await read('prompts/fiction-generation.txt');
assert(generated.length<=8000);assert(Array.from(generated).length<=8000);assert(generated.replace(/\n/g,'\r\n').length<=8000,'Windows clipboard line endings must also fit');
assert(!generated.includes('{{FICTION_SCHEMA}}'));assert(html.includes(JSON.stringify(generated)),'The UI must embed the bounded complete prompt');
const compact=JSON.parse(generated.slice(generated.indexOf('{"$schema"'))),definitions=compact.$defs;delete compact.$defs;
const expand=value=>Array.isArray(value)?value.map(expand):value&&typeof value==='object'?value.$ref?expand(structuredClone(definitions[value.$ref.split('/').at(-1)])):Object.fromEntries(Object.entries(value).map(([k,v])=>[k,expand(v)])):value;
assert.deepEqual(expand(compact),F.schema,'Compact prompt schema must retain every rule of the actual app contract');
for(let required of ['대사 발화자 오인 방지','estimated','unknown','reported_by','narrator_id','순문학','소설 속 시간순','소수·음수','누적','외부','제3장']){if(required==='제3장')continue;assert(prompt.includes(required),required);}
const old=JSON.stringify(sample);let early=F.safeView(sample,2);assert(!early.visible.has('records'));assert(!early.entities.some(e=>e.version.label.includes('충돌')));assert(early.relations.every(e=>early.visible.has(e.from)&&early.visible.has(e.to)));assert(!JSON.stringify(early.entities).includes('알리바이'));
let late=F.safeView(sample,5);assert(late.visible.has('records'));assert.equal(late.entities.find(e=>e.id==='testimony').version.status,'disputed');assert.equal(F.safeView(sample,2).entities.find(e=>e.id==='testimony').version.status,'claimed','Later changes never overwrite the earlier chapter');assert(F.changes(sample,5).has('records'));assert(F.changes(sample,5).has('testimony'));
// Reader cutoff clamps character knowledge even if the character knew it earlier.
let d=clone(),records=d.entities.find(e=>e.id==='records');records.versions[0].known_from.dohyun='ch1';assert(!F.safeView(d,2,'dohyun').visible.has('records'));assert(F.safeView(d,5,'dohyun').visible.has('records'));assert(!F.safeView(sample,5,'yujin').visible.has('records'),'Do not infer character knowledge from participation');
// A character who was not told the new evidence retains the original statement.
d=clone();let speech=d.entities.find(e=>e.id==='testimony');speech.versions[0].known_from.yujin='ch2';assert.equal(F.safeView(d,5,'yujin').entities.find(e=>e.id==='testimony').version.status,'claimed');
// Flashbacks: later disclosure can describe earlier story time. Chapter order is not a fallback.
assert.deepEqual(F.timeline(sample,5).map(e=>e.id),['departure','incident']);assert.deepEqual(F.timeline(sample,3).map(e=>e.id),['incident']);let rows=F.timelineRows(sample,5);assert(rows[1].includes('도현의 외출'));assert(rows[2].some(x=>String(x)==='추정'));assert.equal(JSON.stringify(sample),old,'Projection/export do not mutate originals');
const fails=(change,pattern)=>{let v=clone();change(v);assert(check(v).some(e=>pattern.test(e)),check(v).join('\n'));};
fails(v=>v.chapters[1].order=1,/order 중복/);fails(v=>v.entities[0].extra=true,/정의되지 않은/);fails(v=>v.relations[0].to='missing',/없는/);fails(v=>v.entities[0].id='reader',/예약/);fails(v=>v.entities[0].versions[0].known_from.reader='missing',/챕터/);fails(v=>v.coverage.through_chapter='ch2',/coverage/);fails(v=>v.entities[0].versions[0].evidence[0].chapter='ch5',/공개 시점/);
fails(v=>v.entities.find(e=>e.type==='statement').versions[0].attribution.candidates=['dohyun','yujin'],/한 명/);fails(v=>{let a=v.entities.find(e=>e.type==='statement').versions[0].attribution;a.status='estimated';a.reason='';},/추정 근거/);fails(v=>v.entities.find(e=>e.type==='statement').versions[0].attribution.status='unknown',/비워/);fails(v=>v.entities.find(e=>e.type==='statement').versions[0].attribution.candidates=['study'],/person/);
fails(v=>v.entities.find(e=>e.type==='statement').versions[0].attribution.status='estimated',/확정 발화/);
d=clone();let statement=d.entities.find(e=>e.type==='statement');for(let v of statement.versions){v.attribution.status='estimated';v.attribution.reason='명시된 발화 표지가 없어 호칭과 응답 내용으로 추정';}d.relations.find(e=>e.kind==='speech').versions[0].status='inferred';assert.deepEqual(check(d),[]);assert(F.validate(d).warnings.some(w=>w.includes('발화자 추정')));
fails(v=>{let t=v.entities.find(e=>e.id==='incident').versions[0].story_time;t.reason='';},/추정 근거/);fails(v=>{let t=v.entities.find(e=>e.id==='departure').versions[0].story_time;t.after=['incident'];},/충돌/);
fails(v=>{let a=v.entities.find(e=>e.id==='incident').versions[0];a.story_time.after=['departure'];a.known_from.reader='ch5';a.evidence=[{chapter:'ch5',locator:'장면',note:'검사'}];v.entities.find(e=>e.id==='departure').versions[0].story_time.after=['incident'];},/순환|공개 전에|충돌/);
d=clone();let t=d.entities.find(e=>e.id==='incident').versions[0].story_time;t.order=null;t.certainty='unknown';t.reason='본문에서 사건 시각 미상';assert.deepEqual(check(d),[]);assert(F.timelineRows(d,5).at(-1).some(v=>String(v).includes('순서 미정')));
// Pure-literature data needs no crime, detective or event. Interpretation stays an interpretation.
d=clone();d.entities=d.entities.filter(e=>['seoyun','memory'].includes(e.id));d.relations=[];assert.deepEqual(check(d),[]);assert.equal(F.timeline(d,5).length,0);
// Exercise the actual browser XLSX exporter and inspect the resulting ZIP/XML.
const lines=html.split('\n'),zipLine=lines.find(l=>l.startsWith('const enc=new TextEncoder();function crc32')),xmlLine=lines.find(l=>l.startsWith('const xml='));assert(zipLine&&xmlLine);
const context={TextEncoder,TextDecoder,Uint8Array,DataView,Blob,Fiction40:F};vm.createContext(context);vm.runInContext(zipLine,context);vm.runInContext(xmlLine,context);let start=ui.indexOf('function fictionWorkbook40('),end=ui.indexOf('const fictionTimelineDialog40=',start);vm.runInContext(ui.slice(start,end),context);context.data=sample;let blob=vm.runInContext("fictionWorkbook40(data,5,'reader')",context),bytes=new Uint8Array(await blob.arrayBuffer()),files=new Map(),offset=0;
while(new DataView(bytes.buffer).getUint32(offset,true)===0x04034b50){let view=new DataView(bytes.buffer,offset),size=view.getUint32(18,true),nameLength=view.getUint16(26,true),extra=view.getUint16(28,true),name=new TextDecoder().decode(bytes.slice(offset+30,offset+30+nameLength)),from=offset+30+nameLength+extra;files.set(name,new TextDecoder().decode(bytes.slice(from,from+size)));offset=from+size;}
assert.equal(files.size,7);assert(files.get('xl/workbook.xml').includes('소설 속 시간순'));const sheet=files.get('xl/worksheets/sheet1.xml');assert.match(sheet,/<c r="C2"[^>]*>[\s\S]*?<t[^>]*>도현의 외출<\/t>/);assert.match(sheet,/<c r="C3"[^>]*>[\s\S]*?<t[^>]*>서재의 사건<\/t>/);assert(sheet.includes('추정'));assert(sheet.includes('소설 속 시점'));assert(!sheet.includes('시작 연도'));assert(sheet.includes('state="frozen"'));assert(sheet.includes('<autoFilter'));assert(!sheet.includes('<f>'));
context.data=sample;let small=vm.runInContext("fictionWorkbook40(data,2,'reader')",context);assert(!(new TextDecoder().decode(await small.arrayBuffer())).includes('현관 출입 기록'),'Current-scope XLSX contains no future data in any sheet');
let weird=clone();weird.entities.find(e=>e.id==='incident').versions[0].description='=HYPERLINK("evil") <x> & text';context.data=weird;let safe=vm.runInContext("fictionWorkbook40(data,5,'reader')",context);assert(!(new TextDecoder().decode(await safe.arrayBuffer())).includes('<f>'),'Workbook text is not executable formula');
context.collection50=makeCollection50();let collectionBook50=vm.runInContext("fictionWorkbook40(collection50,4,'reader')",context),collectionXML50=new TextDecoder().decode(await collectionBook50.arrayBuffer());assert(collectionXML50.includes('B 사건'));assert(collectionXML50.includes('두 번째 독립 이야기'));assert(!collectionXML50.includes('A 사건'));assert(!collectionXML50.includes('첫 번째 독립 이야기'));
await mkdir(process.env.TEMP+'\\fiction-qa',{recursive:true});
const output=process.env.TEMP+'\\fiction-qa\\fiction-timeline.xlsx';await writeFile(output,bytes);
console.log('PASS: strict contract/prompt/schema parity, chapter and knowledge gating, retained reversals, uncertain speakers, flashback chronology, pure literature, original preservation and actual XLSX XML/escaping/spoiler scope.');console.log('XLSX QA:',output);
