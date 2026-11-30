import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8'),html=await read('index.html'),source=await read('files.js'),copy=x=>JSON.parse(JSON.stringify(x));
const nodes=new Map(),element=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',disabled:false,open:false,classList:{toggle(){}}});return nodes.get(id);};
const ctx=vm.createContext({structuredClone,$:element,console});const run=code=>vm.runInContext(code,ctx);
run(html.split(/\r?\n/).filter(l=>/^function (stable|keepVariant|assertSafeData08|mergeMind|merge|parts|validatedRemote)\(/.test(l)||/^const norm=/.test(l)).join('\n'));
run((await read('mind-layout.js')).split('// UI integration.')[0]);run(source.split('// UI integration.')[0]);
const publicData={history:JSON.parse(await read('data/database.json')),mind:JSON.parse(await read('data/mindmap.json')),rulers:{schema_version:1,kind:'rulers',rulers:JSON.parse(JSON.stringify(vm.runInNewContext('('+html.match(/let RULERS=([\s\S]*?);/)[1]+')')))}};
Object.assign(ctx,{EMPTY_H:{schema_version:1,sources:[],events:[],relations:[]},EMPTY_M:{schema_version:1,kind:'mindmap',concepts:[],relations:[]},types:{direct:'',indirect:'',background:''},regionNames:Object.fromEntries(vm.runInNewContext('('+html.match(/const fullRegionOrder=(\[[^;]+\]);/)[1]+')').map(id=>[id,id]))});
const localData={history:{schema_version:1,sources:[],events:[{id:'local-h',title:'local-h',start_year:1600,region:'global',importance:3,description:'추가 사건'}],relations:[]},mind:{schema_version:1,kind:'mindmap',concepts:[{id:'local-m',title:'local-m',description:'추가 개념'}],relations:[]},rulers:{schema_version:1,kind:'rulers',rulers:[{id:'local-r',name:'local-r',group:'검사 자료',dynasty:'검사 계열',start:100,end:110}]}};
const snapshot={version:1,history:[],mind:[],rulers:[]};
for(let m of ['history','mind','rulers']){
  let node=m==='history'?'events':m==='mind'?'concepts':'rulers',inactive=copy(localData[m]);inactive[node][0].id='inactive-'+m;if(m==='rulers')inactive[node][0].name='inactive';else inactive[node][0].title='inactive';
  // Online/local mirrors, including repeated registrations, must contribute just one set of IDs.
  snapshot[m]=[{id:'mirror',name:'online-mirror',active:true,patch:copy(publicData[m])},{id:'local',name:'local',active:true,patch:copy(localData[m])},{id:'inactive',name:'inactive',active:false,patch:inactive},{id:'same-again',name:'same-again',active:false,patch:copy(localData[m])}];
}
for(let m of ['history','mind','rulers']){
  let node=m==='history'?'events':m==='mind'?'concepts':'rulers',before=copy({pub:publicData[m],snapshot});Object.assign(ctx,{pub:publicData[m],snapshot,kind:m});
  let out=run('allRegisteredData21(pub,snapshot,kind)');assert.equal(out[node].length,publicData[m][node].length+2);assert(out[node].some(row=>row.id==='inactive-'+m));assert.equal(new Set(out[node].map(row=>row.id)).size,out[node].length);assert.equal(out.file_catalog,undefined);assert.deepEqual(copy({pub:publicData[m],snapshot}),before);
  for(let record of publicData[m][node])assert.deepEqual(copy(out[node].find(row=>row.id===record.id)),record,'Export must retain original fields and IDs');
}
// Same IDs may add evidence, but titles alone must never collapse distinct identities.
ctx.pub=copy(publicData.history);ctx.snapshot={history:[{id:'evidence',name:'evidence',active:false,patch:{schema_version:1,sources:[],relations:[],events:[{id:ctx.pub.events[0].id,evidence_records:[{text:'추가 근거'}]}]}}]};let enriched=run("allRegisteredData21(pub,snapshot,'history')");assert(enriched.events[0].evidence_records.some(row=>row.text==='추가 근거'));assert.equal(enriched.events.length,ctx.pub.events.length);
ctx.pub=copy(publicData.rulers);ctx.snapshot={rulers:[{id:'conflict',name:'conflict',active:false,patch:{schema_version:1,kind:'rulers',rulers:[{...copy(publicData.rulers.rulers[0]),start:999}]}}]};assert.throws(()=>run("allRegisteredData21(pub,snapshot,'rulers')"),/전체 데이터 병합 실패/,'Conflicting inactive data must not be silently dropped');
// Real download handlers export full collections regardless of selected file/filter; no credentials needed.
let downloads=[];Object.assign(ctx,{mode:'history',publishedH:publicData.history,publishedM:publicData.mind,publishedRulers10:publicData.rulers,localH:ctx.EMPTY_H,localM:ctx.EMPTY_M,shelf:snapshot,shelfReady08:true,rulerPublished10:()=>publicData.rulers,download:(name,data)=>downloads.push({name,data:copy(data)}),fileView09:{history:'local:local',mind:'online:legacy'},config:{token:'must-never-appear'}});
run(source.slice(source.indexOf('function downloadAllRegistered21('),source.indexOf('function setupManagement21(')));
for(let m of ['history','mind','rulers']){ctx.kind=m;run("downloadAllRegistered21(kind,'status')");assert(!JSON.stringify(downloads.at(-1)).includes('must-never-appear'));let node=m==='history'?'events':m==='mind'?'concepts':'rulers';assert.equal(downloads.at(-1).data[node].length,publicData[m][node].length+2);}
ctx.shelfReady08=false;run("downloadAllRegistered21('history','status')");assert.equal(downloads.length,3);assert(element('status').textContent.includes('다운로드 실패'));
// Prompt output is independent of public/private datasets and contains instructions only.
Object.assign(ctx,{parts(){throw Error('Prompt must not inspect current data');},dataFor(){throw Error('Prompt must not inspect selected data');}});
run(html.slice(html.indexOf('function extractionGuide('),html.indexOf("$('promptJsonBtn').onclick=")));
run(source.slice(source.indexOf('function rulerPrompt10(){'),source.indexOf('function setupRulerUI10(){')));
for(let m of ['history','mind']){ctx.kind=m;let text=run('extractionGuide(kind,false)');assert(text.includes('독립형 파일'));assert(!text.includes('기존 ID'));assert(!text.includes('또는 기존'));assert(!text.includes('[예제 JSON]'));assert(!text.includes('concept_example'));assert(!text.includes('must-never-appear'));}
let rulerText=run('rulerPrompt10()');assert(rulerText.includes('독립형 파일'));assert(!rulerText.includes('기존 ID'));assert(!rulerText.includes('example_reign'));assert(!rulerText.includes('기존 재위 ID 색인:'));
// Execute the shared rename save handler for both local and online ruler entries.
let written=[],remoteRequests=[],remote=copy(publicData.rulers);Object.assign(ctx,{renameBusy09:false,renameTarget09:{m:'rulers',location:'local',id:'local'},busy:false,shelf:copy(snapshot),applyShelf07:async next=>{written.push(copy(next));ctx.shelf=copy(next);},cfg:()=>({repo:'test/repo',branch:'main',token:'synthetic'}),remoteRulers10:async(c,method,body)=>{remoteRequests.push({method,body});return method==='GET'?{sha:'expected-sha',encoding:'base64',content:Buffer.from(JSON.stringify(remote)).toString('base64')}:{commit:{sha:'ok'}};},encode:text=>Buffer.from(text).toString('base64'),decode:text=>Buffer.from(text,'base64').toString(),refreshActive(){},syncFileUI09(){},renderFiles09(){},renderRulerManagement10(){},renderShelf07(){},save:{disabled:false},input:{value:'새 지도자 파일 이름'},message:{textContent:''},renameDialog:{close(){}}});
run(source.split(/\r?\n/).find(line=>line.startsWith('function rulerRemoteData10(')));
run(source.slice(source.indexOf('  save.onclick=async()=>{'),source.indexOf("  for(let m of ['history','mind'])scopeElement09")));
await run('save.onclick()');assert.equal(written[0].rulers.find(row=>row.id==='local').name,'새 지도자 파일 이름');assert.deepEqual(written[0].history,snapshot.history);assert.deepEqual(written[0].rulers.find(row=>row.id==='local').patch,localData.rulers);
ctx.renameTarget09={m:'rulers',location:'online',id:'legacy'};await run('save.onclick()');assert.equal(remoteRequests.length,2);assert.equal(remoteRequests[1].body.sha,'expected-sha');let saved=JSON.parse(Buffer.from(remoteRequests[1].body.content,'base64').toString());assert.equal(saved.file_catalog.files[0].name,'새 지도자 파일 이름');assert.deepEqual(saved.rulers,publicData.rulers.rulers);
assert(html.includes('<title>History Nexus-역사 개념 지도</title>'));assert.equal(JSON.parse(await read('manifest.json')).name,'History Nexus-역사 개념 지도');
console.log('PASS: full online/local exports including inactive files, same-ID mirror deduplication, evidence/ID preservation, conflict/readiness guards, pure prompts and actual ruler rename/download handlers.');
