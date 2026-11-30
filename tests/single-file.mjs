import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8'),html=await read('index.html'),source=await read('files.js'),copy=v=>JSON.parse(JSON.stringify(v));
function node(tag='div',text=''){return {tagName:tag,textContent:text,value:'',children:[],disabled:false,classList:{toggle(){},remove(){}},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},get options(){return this.children.flatMap(row=>row.tagName==='optgroup'?row.children:[row]);}};}
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,node());return elements.get(id);};
const ctx=vm.createContext({structuredClone,$,Option:function(text,value){return {...node('option',text),value};},html:node,console});const run=code=>vm.runInContext(code,ctx);
run(html.split(/\r?\n/).filter(line=>/^function (stable|keepVariant|assertSafeData08|mergeMind|merge|parts)\(/.test(line)||/^const norm=/.test(line)).join('\n'));
run((await read('mind-layout.js')).split('// UI integration.')[0]);run(source.split('// UI integration.')[0]);
const empty={schema_version:1,sources:[],events:[],relations:[]},emptyM={schema_version:1,kind:'mindmap',concepts:[],relations:[]};
Object.assign(ctx,{EMPTY_H:empty,EMPTY_M:emptyM,types:{direct:'',indirect:'',background:''},regionNames:{global:'세계'},mode:'history',publishedH:empty,publishedM:emptyM,localH:empty,localM:emptyM});
const h=(id,title=id)=>({id,title,start_year:100,region:'global',importance:3,description:title}),m=(id,title=id)=>({id,title,description:title});
const A={...copy(empty),events:[h('shared','A 해석'),h('only-a')]},B={...copy(empty),events:[h('shared','B 해석'),h('only-b')]};
const MA={...copy(emptyM),concepts:[m('shared','A 개념'),m('only-a')]},MB={...copy(emptyM),concepts:[m('shared','B 개념'),m('only-b')]};
const historyEntries=[{key:'online:A',location:'online',name:'A',patch:A},{key:'local:B',location:'local',name:'B',patch:B}],mindEntries=[{key:'online:MA',location:'online',name:'MA',patch:MA},{key:'local:MB',location:'local',name:'MB',patch:MB}];
let writes=[];Object.assign(ctx,{historyEntries,mindEntries,entries:historyEntries,entry:historyEntries[1],context:()=>{throw Error('Complete selected files must not inspect or merge other files');},fileEntries09:kind=>kind==='mind'?mindEntries:historyEntries,fileView09:{history:'local:B',mind:'local:MB'},selectedEntry09:kind=>(kind==='mind'?mindEntries:historyEntries).find(e=>e.key===ctx.fileView09[kind]),fileContext09:()=>{throw Error('Unexpected complete-file dependency');},writeStore:(key,value)=>writes.push({key,value:copy(value)}),scopeElement09:kind=>$(kind==='mind'?'mindScope':'dataScope')});
let before=copy({historyEntries,mindEntries});
assert.deepEqual(copy(run("singleRegisteredData23(entry,context,'history')")),B);
run(source.split(/\r?\n/).find(line=>line.startsWith('dataFor=function(')));
for(const scope of ['file','all','online','local','invalid-old-scope']){ctx.scope=scope;assert.deepEqual(copy(run("dataFor(scope,'history')")),B,'Legacy aggregate scope must never display a collection');assert.deepEqual(copy(run("dataFor(scope,'mind')")),MB);}
assert.deepEqual(copy(run("dataFor('online:A','history')")),A,'Timeline chooses exactly one named file');
ctx.fileView09.history='deleted';assert.deepEqual(copy(run("dataFor('all','history')")),A,'Missing selection must fall back to one file');
ctx.fileView09.history='local:B';
run(source.slice(source.indexOf('function syncFileUI09('),source.indexOf('function refreshFileView09(')));
run('syncFileUI09(true)');let options=$('jsonViewSelect').options;assert.equal(options.length,2);assert(options.every(row=>/^(online|local):/.test(row.value)));assert.equal($('jsonViewSelect').value,'local:B');assert.deepEqual($('dataScope').options.map(x=>x.value),['file']);assert.deepEqual($('timelineScope').options.map(x=>x.value),['current','online:A','local:B']);
historyEntries[1].name='B renamed';run('syncFileUI09()');assert.equal($('jsonViewSelect').options.find(row=>row.value==='local:B').textContent,'B renamed');assert.equal($('jsonViewSelect').value,'local:B');historyEntries[1].name='B';
run(source.slice(source.indexOf('function applyScope10('),source.indexOf('function managedEntry10(')));
for(const aggregate of ['all','online','local']){ctx.aggregate=aggregate;assert.throws(()=>run('applyScope10(aggregate)'),/파일 하나/);}
// Legacy partial records still resolve only the necessary nodes and keep original bytes intact.
ctx.partial={key:'local:old',patch:{...copy(empty),events:[{id:'shared',evidence_records:[{text:'기존 보강 근거'}]}],relations:[]}};ctx.legacyContext=A;let old=copy(ctx.partial);let legacy=run("singleRegisteredData23(partial,legacyContext,'history')");assert.equal(legacy.events.length,1);assert.equal(legacy.events[0].title,'A 해석');assert(legacy.events[0].evidence_records.some(x=>x.text==='기존 보강 근거'));assert.deepEqual(copy(ctx.partial),old);
assert.deepEqual(copy(run("singleRegisteredData23(undefined,null,'history')")),empty);
ctx.sourceOnly={patch:{...copy(A),events:[{...h('shared'),sources:['old-source']}]}};ctx.sourceContext={...copy(A),sources:[{id:'old-source',title:'기존 출처'}]};let sourceView=run("singleRegisteredData23(sourceOnly,sourceContext,'history')");assert.equal(sourceView.events.length,1);assert.equal(sourceView.sources[0].id,'old-source','Legacy source references still resolve without pulling unrelated events');
// Both modes share exactly one selected ruler JSON; active flags and storage records are untouched.
const rulers=[{key:'online:R1',name:'R1',patch:{schema_version:1,kind:'rulers',rulers:[{id:'r1',name:'첫째',group:'검사',dynasty:'검사',start:10,end:20}]}},{key:'local:R2',name:'R2',patch:{schema_version:1,kind:'rulers',rulers:[{id:'r2',name:'둘째',group:'검사',dynasty:'검사',start:21,end:30}]}}];
const notice=node();$('rulerDialog').querySelector=()=>notice;$('rulerDialog').open=false;Object.assign(ctx,{rulerEntries10:()=>rulers,publishedRulers10:rulers[0].patch,shelfReady08:true,RULERS:[],rulerSelected:null,shelf:{version:1,history:[],mind:[],rulers:[{id:'R2',name:'R2',active:true,patch:rulers[1].patch}]}});elements.set('rulerFileSelect23',node('select'));
run(source.slice(source.indexOf('function refreshRulers10('),source.indexOf('function renderRulerManagement10(')));
let originalShelf=copy(ctx.shelf);ctx.fileView09.rulers='local:R2';run('refreshRulers10()');assert.deepEqual(copy(ctx.RULERS),rulers[1].patch.rulers);assert.equal($('rulerFileSelect23').options.length,2);ctx.fileView09.rulers='online:R1';run('refreshRulers10()');assert.deepEqual(copy(ctx.RULERS),rulers[0].patch.rulers);rulers.shift();run('refreshRulers10()');assert.deepEqual(copy(ctx.RULERS),rulers[0].patch.rulers);assert.deepEqual(copy(ctx.shelf),originalShelf);
assert.deepEqual(copy({historyEntries,mindEntries}),before);
// Source prompts are the exact downloadable and embedded instructions, without cross-file ID reuse.
run(html.slice(html.indexOf('function extractionGuide('),html.indexOf("$('promptJsonBtn').onclick=")));
for(const mode of ['history','mind']){ctx.kind=mode;const prompt=await read('prompts/'+mode+'.txt');assert.equal(run('extractionGuide(kind,false)'),prompt);assert(prompt.includes('독립형 파일'));assert(!/기존 ID|ID를 재사용|기존 색인에 존재|새 JSON 또는 기존|통합은 네트워크/.test(prompt));}
assert(!source.includes("new Option('전체 함께 보기'"));assert(!source.includes("new Option('온라인 전체'"));assert(!source.includes("new Option('로컬 전체'"));
console.log('PASS: single file scopes, old-scope migration, missing/deleted selection, immediate rename, no cross-file content leakage, legacy partial preservation, one shared ruler file and independent prompt parity.');
