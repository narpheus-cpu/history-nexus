import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const html=await read('index.html'),source=await read('files.js'),lines=html.split(/\r?\n/),copy=v=>JSON.parse(JSON.stringify(v));
const elements=new Map(),element=id=>{if(!elements.has(id))elements.set(id,{value:'',textContent:'',disabled:true,classList:{toggle(){}}});return elements.get(id);};
const ctx=vm.createContext({structuredClone,$:element,console});
const run=code=>vm.runInContext(code,ctx);
run(lines.filter(l=>/^function (stable|keepVariant|assertSafeData08|merge|mergeMind|parts|diffData|collect07|checkShelf07|preview06)\(/.test(l)||/^const norm=/.test(l)||/^const previewBase07=/.test(l)).join('\n'));
run((await read('mind-layout.js')).split('// UI integration.')[0]);run(source.split('// UI integration.')[0]);
run(lines.find(l=>l.startsWith('async function applyShelf07(')));
const baseline=JSON.parse(await read('data/database.json')),mind=JSON.parse(await read('data/mindmap.json'));
const emptyH={schema_version:1,sources:[],events:[],relations:[]},emptyM={schema_version:1,kind:'mindmap',concepts:[],relations:[]};
Object.assign(ctx,{types:{direct:'',indirect:'',background:''},regionNames:Object.fromEntries(vm.runInNewContext('('+html.match(/const fullRegionOrder=(\[[^;]+\]);/)[1]+')').map(id=>[id,id])),EMPTY_H:emptyH,EMPTY_M:emptyM,publishedH:copy(baseline),publishedM:mind,localH:copy(emptyH),localM:copy(emptyM),mode:'history',shelfReady08:true,shelfBusy:false,busy:false,shelf:{version:1,history:[],mind:[{id:'existing',name:'existing.json',active:false,patch:copy(emptyM)}],rulers:[]},crypto:{randomUUID:()=> 'new-history'},refreshActive(){}});
ctx.saveShelf07=async snapshot=>{ctx.shelf=copy(snapshot);};
const event=(id,start,date)=>({id,title:id,start_year:start,end_year:null,date,region:'global',importance:3,description:'근거가 있는 설명',sources:['test-source']});
const patch={schema_version:1,sources:[{id:'test-source',title:'검증용 자료'}],events:[{id:baseline.events[0].id,evidence_records:[{text:'추가 근거',sources:['test-source'],evidence:'확인한 위치'}]},event('long-process',1600,'1600년 이후(근사 배치)'),event('later-contribution',1640,'1640년')],relations:[{id:'contribution',from:'later-contribution',to:'long-process',type:'indirect',description:'시작 이후 과정에 기여',sources:['test-source']}]};
ctx.patch=copy(patch);ctx.base=copy(baseline);let result=run('merge(base,patch)');assert.deepEqual(copy(ctx.base),baseline);assert.deepEqual(copy(ctx.patch),patch);assert.equal(result.errors.length,0,result.errors.join('\n'));assert(result.warnings[0].includes('근사 연대'));assert.equal(result.out.events.find(e=>e.id==='long-process').start_year,1600);assert.equal(result.out.events.find(e=>e.id==='long-process').end_year,null);assert(result.out.events[0].evidence_records.some(r=>r.text==='추가 근거'));
assert(!result.warnings.some(w=>w.includes('출처 미등록')),'An evidence-only update must inherit the existing registered sources');
for(let type of ['indirect','background']){ctx.patch=copy(patch);ctx.patch.relations[0].type=type;assert.equal(run('merge(base,patch)').errors.length,0);}
for(let change of ['direct-exact','closed-period','unspecified-date']){
  ctx.patch=copy(patch);if(change==='direct-exact'){ctx.patch.relations[0].type='direct';ctx.patch.events[1].date='1600년';}if(change==='closed-period'){ctx.patch.events[1].end_year=1620;ctx.patch.events[1].date_precision='exact';}if(change==='unspecified-date')ctx.patch.events[1].date='1600년';if(change==='non-numeric-date')ctx.patch.events[1].date='연도 미상 이후';
  assert(run('merge(base,patch)').errors.some(e=>e.includes('시간 역행')),change+' must stay blocked');
}
ctx.patch=copy(patch);ctx.patch.events[2].start_year=1580;ctx.patch.relations[0].type='direct';assert.equal(run('merge(base,patch)').errors.length,0,'A cause before the target must remain valid');
ctx.patch=copy(patch);ctx.patch.events[0].start_year=999;assert(run('merge(base,patch)').errors.some(e=>e.includes('충돌')),'Core facts stay protected');
ctx.patch=copy(patch);ctx.patch.relations[0].to='missing';assert(run('merge(base,patch)').errors.some(e=>e.includes('관계 오류')),'Missing endpoint stays blocked');
ctx.staged=copy(patch);
for(let target of ['local','online','both']){element('uploadTarget').value=target;run('preview06()');assert.equal(element('localApply').disabled,false);assert.equal(element('githubApply').disabled,false);assert(element('importSummary').textContent.includes('근사 연대'));}
ctx.staged=copy(patch);ctx.staged.relations[0].type='direct';ctx.staged.events[1].date='1600년';run('preview06()');assert.equal(element('localApply').disabled,true);
ctx.patch=copy(patch);const oldMind=copy(ctx.shelf.mind);result=await run("saveUpload16('history',patch,'history.json','local')");assert(result.localSaved,result.error);assert.deepEqual(copy(ctx.shelf.mind),oldMind);assert.deepEqual(copy(ctx.shelf.history[0].patch),patch);assert.equal(ctx.localH.events.filter(e=>e.id==='long-process').length,1);result=await run("saveUpload16('history',patch,'history.json','local')");assert(result.localSaved);assert.equal(ctx.shelf.history.length,1,'Reimport must not duplicate the registration');
assert(html.includes('검사를 통과시키기 위해 연도나 관계 유형을 임의로 바꾸지 마.'),'Generation guide must explain the bounded exception');
console.log('PASS: open-process contribution warnings and actual preview/local-save path; point/closed/direct reverse-time guards; unchanged dates, evidence, original patches and other collections.');
