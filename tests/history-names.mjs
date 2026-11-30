import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8'),html=await read('index.html'),source=await read('files.js'),copy=x=>JSON.parse(JSON.stringify(x));
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{value:'local',textContent:'',disabled:true,classList:{toggle(){}}});return elements.get(id);};
const ctx=vm.createContext({structuredClone,$}),run=code=>vm.runInContext(code,ctx);
run(html.split(/\r?\n/).filter(line=>/^function (stable|keepVariant|assertSafeData08|merge|mergeMind|parts|preview06|diffData|collect07|checkShelf07)\(/.test(line)||/^const norm=/.test(line)).join('\n'));
run((await read('mind-layout.js')).split('// UI integration.')[0]);run(source.split('// UI integration.')[0]);
const empty={schema_version:1,sources:[],events:[],relations:[]},emptyM={schema_version:1,kind:'mindmap',concepts:[],relations:[]};
Object.assign(ctx,{EMPTY_H:empty,EMPTY_M:emptyM,mode:'history',types:{direct:'',indirect:'',background:''},regionNames:{global:'세계'},shelfReady08:true,busy:false,publishedM:emptyM,localM:emptyM});
const event=(id,title,year,aliases=[])=>({id,title,start_year:year,region:'global',importance:3,description:'검사용 설명 '+id,aliases,sources:['source'],evidence:'실제 입력으로 가정한 검사용 위치'});
const base={...copy(empty),sources:[{id:'source',title:'검사용 출처'}],events:[event('old','공통 이름',100)]};
const patch={...copy(empty),sources:[{id:'source',title:'검사용 출처'}],events:[event('new','공통 이름',200),event('next','다음 사건',210),event('first-edition','첫 회차',300,['공통 행사']),event('later-edition','후속 회차',310,['공통 행사'])],relations:[{id:'link',from:'new',to:'next',type:'direct',description:'입력 사건 간의 연결',sources:['source']},{id:'editions',from:'first-edition',to:'later-edition',type:'indirect',description:'다른 회차의 연결',sources:['source']}]};
Object.assign(ctx,{base:copy(base),patch:copy(patch),publishedH:copy(base),localH:copy(empty),staged:copy(patch)});
let result=run('merge(base,patch)');assert.equal(result.errors.length,0,result.errors.join('\n'));assert.equal(result.out.events.length,5);assert.equal(result.out.relations.length,2);assert(result.warnings.some(w=>w.includes('동일 이름·별칭 사건')));assert(!result.warnings.some(w=>w.includes('출처 미등록')));for(let row of patch.events)assert.deepEqual(copy(result.out.events.find(x=>x.id===row.id)),row);assert.deepEqual(copy(ctx.base),base);assert.deepEqual(copy(ctx.patch),patch);
for(let target of ['local','online','both']){$('uploadTarget').value=target;run('preview06()');assert.equal($('localApply').disabled,false);assert.equal($('githubApply').disabled,false);assert($('importSummary').textContent.startsWith('적용 가능 · 오류 0개'));}
// Single-file selection must retain independent interpretations even when names overlap.
ctx.entry={patch};ctx.context=base;let selected=run("singleRegisteredData23(entry,context,'history')");assert.deepEqual(copy(selected.events),patch.events);assert.deepEqual(copy(selected.relations),patch.relations);
// Exact IDs still identify a record. Core collisions must not silently overwrite it.
ctx.conflict={...copy(empty),events:[{id:'old',start_year:999}]};assert(run('merge(base,conflict)').errors.some(e=>e.includes('충돌')));
ctx.bad=copy(patch);ctx.bad.relations[0].to='missing';assert(run('merge(base,bad)').errors.some(e=>e.includes('관계 오류 link')));
ctx.bad=copy(patch);ctx.bad.relations[0].to='new';assert(run('merge(base,bad)').errors.some(e=>e.includes('관계 오류 link')));
ctx.bad=copy(patch);ctx.bad.events.push(copy(patch.events[0]));assert(run('merge(base,bad)').errors.some(e=>e.includes('중복 ID')));
ctx.bad=copy(patch);ctx.bad.relations.push({...copy(patch.relations[0]),id:'duplicate-edge'});assert(run('merge(base,bad)').errors.some(e=>e.includes('동일 연결 후보')));
ctx.bad=copy(patch);ctx.bad.events[1].start_year=150;assert(run('merge(base,bad)').errors.some(e=>e.includes('시간 역행')));
assert.equal(run('merge(merge(base,patch).out,patch)').counts.events,0,'Reimport is idempotent');
// Execute the final shared local-save handler with isolated storage only.
Object.assign(ctx,{shelf:{version:1,history:[],mind:[],rulers:[]},crypto:{randomUUID:()=> 'file-id'},confirm(){throw Error('Local-only save must not ask for remote approval');}});let saved=[];ctx.applyShelf07=async snapshot=>{saved.push(copy(snapshot));ctx.shelf=copy(snapshot);ctx.localH=run("collect07(shelf,'history')");};
let savedResult=await run("saveUpload16('history',patch,'independent-book.json','local')");assert(savedResult.localSaved,savedResult.error);assert.equal(saved.length,1);assert.deepEqual(saved[0].history[0].patch,patch);assert.deepEqual(copy(ctx.publishedH),base);assert.deepEqual(saved[0].mind,[]);assert.deepEqual(saved[0].rulers,[]);assert.equal(saved[0].history[0].patch.relations.length,2);
savedResult=await run("saveUpload16('history',patch,'independent-book.json','local')");assert(savedResult.localSaved);assert.equal(saved.length,1);assert.equal(ctx.shelf.history.length,1);
ctx.invalid=copy(patch);ctx.invalid.relations[0].to='missing';savedResult=await run("saveUpload16('history',invalid,'bad-book.json','local')");assert(!savedResult.localSaved);assert.equal(saved.length,1);
console.log('PASS: history same-title/alias IDs retained, no cascading missing-node/source errors, all-target preview enabled, isolated views and immutable originals; true ID/core/reference/edge/time errors still blocked.');
