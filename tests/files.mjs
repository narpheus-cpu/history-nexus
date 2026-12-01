import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const fileSource = await readFile(new URL('../files.js', import.meta.url), 'utf8');
const embedded = html.match(/<script id="fileControls09">\n([\s\S]*?)\ninit07\(\)\.then/);
assert(embedded && embedded[1] === fileSource, 'Run node scripts/build-files.mjs after modifying files.js');
new vm.Script(fileSource);
const lines = html.split(/\r?\n/);
const baseFunctions = lines.filter(line => /^function (stable|keepVariant|assertSafeData08|mergeMind|merge|parts|validatedRemote)\(/.test(line) || /^const norm=/.test(line));
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, { value: '', textContent: '', disabled: false, files: [] });
  return elements.get(id);
};
const sandbox = { structuredClone, $: element };
vm.createContext(sandbox);
const run = expression => vm.runInContext(expression, sandbox);
run(baseFunctions.join('\n'));
run((await readFile(new URL('../mind-layout.js', import.meta.url), 'utf8')).split('// UI integration.')[0]);
const history = JSON.parse(await readFile(new URL('../data/database.json', import.meta.url), 'utf8'));
const mind = JSON.parse(await readFile(new URL('../data/mindmap.json', import.meta.url), 'utf8'));
Object.assign(sandbox, {
  EMPTY_M: { schema_version: 1, kind: 'mindmap', concepts: [], relations: [] },
  EMPTY_H: { schema_version: 1, sources: [], events: [], relations: [] },
  types: { direct: '', indirect: '', background: '' },
  regionNames: Object.fromEntries(vm.runInNewContext(`(${html.match(/const fullRegionOrder=(\[[^;]+\]);/)[1]})`).map(id => [id, id]))
});
run(fileSource.split('// UI integration.')[0]);
const copy = value => JSON.parse(JSON.stringify(value));
const node = (id, title, description = title) => ({ id, title, description });
const patchA = { schema_version: 1, kind: 'mindmap', concepts: [node('online_a', 'A 개념')], relations: [] };
const patchB = { schema_version: 1, kind: 'mindmap', concepts: [node('private_b', '비공개 B 개념')], relations: [] };
Object.assign(sandbox, { remote: copy(mind), patchA, patchB });
let published = run("publishFile09(remote,patchA,'A.JSON','mind','file-a')");
assert.equal(published.out.file_catalog.files.length, 2);
assert.equal(published.out.file_catalog.files[0].id, 'legacy');
assert.equal(published.out.file_catalog.files[1].name, 'A.JSON');
assert.deepEqual(copy(sandbox.remote), mind, 'Publishing must not mutate the previous public data');
assert(!JSON.stringify(published).includes('private_b'), 'Local B must never enter online A');
sandbox.published = copy(published.out);
sandbox.view = run("materializeFile09(published, published.file_catalog.files[1].patch, 'mind')");
assert.deepEqual(copy(sandbox.view.concepts), patchA.concepts);
assert.equal(sandbox.view.relations.length, 0);
assert(!sandbox.view.file_catalog, 'Selected export must not include the other file catalog');
let renamed = run("renamePublicFile09(published,'file-a','A 이름 변경','mind')");
assert.equal(renamed.file_catalog.files[1].name, 'A 이름 변경');
assert.deepEqual(copy(renamed.concepts), copy(published.out.concepts));
assert.deepEqual(copy(renamed.file_catalog.files[1].patch), patchA);
assert.equal(sandbox.published.file_catalog.files[1].name, 'A.JSON');
const snapshot = { version: 1, history: [], mind: [{ id: 'file-b', name: 'B.JSON', active: false, patch: patchB }] };
sandbox.snapshot = copy(snapshot);
let local = run("renameLocalFile09(snapshot,'mind','file-b','B 새 이름')");
assert.equal(local.mind[0].name, 'B 새 이름');
assert.equal(local.mind[0].active, false);
assert.deepEqual(copy(local.mind[0].patch), patchB);
assert.deepEqual(copy(sandbox.snapshot), snapshot);
for (const name of ['', '   ', 'x'.repeat(161), 'bad\nname']) { sandbox.badName = name; assert.throws(() => run('fileName09(badName)')); }
assert.throws(() => run("renamePublicFile09(published,'missing','name','mind')"), /변경/);
assert.throws(() => run("renameLocalFile09(snapshot,'mind','missing','name')"), /찾을 수/);
assert.equal(run("publicFiles09({...published,file_catalog:{version:1,files:[]}},'mind').length"), 0, 'The last public file can be deleted');
let same = run("publishFile09(published,patchA,'A.JSON','mind','ignored-id')");
assert.equal(same.id, 'file-a');
assert.equal(same.out.file_catalog.files.length, 2, 'Identical file/name re-upload is a no-op');
let next = run("publishFile09(published,patchA,'A 복사본.JSON','mind','file-copy')");
assert.equal(next.out.file_catalog.files.length, 3, 'Different file labels are retained even when item IDs overlap');
sandbox.crossPatch = { schema_version: 1, kind: 'mindmap', concepts: [node('b', '로컬 개념')], relations: [{ id: 'ab', from: 'online_a', to: 'b', type: '관련', description: '참조' }] };
let view = run("materializeFile09(published,crossPatch,'mind')");
assert.deepEqual(new Set(view.concepts.map(c => c.id)), new Set(['online_a', 'b']));
assert.equal(view.concepts.length, 2, 'Only required endpoint dependencies should be added');
sandbox.brokenPatch = { schema_version: 1, kind: 'mindmap', concepts: [], relations: [{ id: 'missing', from: 'online_a', to: 'absent', type: '관련', description: '참조' }] };
assert.throws(() => run("materializeFile09(published,brokenPatch,'mind')"), /필요한 항목/);
sandbox.history = history;
let historyFile = run("publishFile09(history,{schema_version:1,sources:[],events:[],relations:[]},'역사 파일.JSON','history','history-file')");
assert.equal(historyFile.out.file_catalog.files.length, 2);
assert.deepEqual(copy(historyFile.out.events), history.events);
sandbox.historyPatch = { schema_version: 1, sources: [], events: [], relations: [history.relations[0]] };
view = run("materializeFile09(history,historyPatch,'history')");
assert.equal(view.events.length, 2);
assert.equal(view.relations.length, 1);
assert(view.sources.length > 0, 'Source dependencies must remain available');
const requests = [];
Object.assign(sandbox, {
  mode: 'mind', busy: false, staged: copy(patchA), publishedM: copy(mind), localM: copy(patchB),
  crypto: { randomUUID: () => 'online-upload-id' }, confirm: () => true,
  cfg: () => ({ repo: 'example/test', branch: 'main', token: 'test-memory-only' }),
  encode: value => Buffer.from(value).toString('base64'), decode: value => Buffer.from(value, 'base64').toString(),
  remote06: async (config, mode, method, body) => { requests.push({ mode, method, body }); return method === 'GET' ? { encoding: 'base64', sha: 'expected-remote-sha', content: Buffer.from(JSON.stringify(mind)).toString('base64') } : { commit: { sha: 'test-commit' } }; },
  selectFile09: (key, mode) => { sandbox.chosen = { key, mode }; }
});
element('uploadTarget').value = 'online';
element('jsonFile').files = [{ name: 'A.JSON' }];
run(fileSource.split(/\r?\n/).find(line => line.startsWith("$('githubApply').onclick=")));
await element('githubApply').onclick();
assert.equal(requests.length, 2);
assert.equal(requests[1].body.sha, 'expected-remote-sha', 'Remote writes must retain the SHA concurrency guard');
const body = JSON.parse(Buffer.from(requests[1].body.content, 'base64').toString());
assert.equal(body.file_catalog.files.at(-1).name, 'A.JSON');
assert(!JSON.stringify(body).includes('private_b'), 'Online handler must not send local data');
assert.equal(sandbox.chosen.key, 'online:online-upload-id');
assert.equal(sandbox.busy, false);
assert.deepEqual(copy(sandbox.localM), patchB);
console.log('PASS: standalone build parity, online/local file identity, isolated views and dependencies, safe rename, catalog preservation, duplicate uploads, public payload isolation and SHA guard.');

// Removing a registration must rebuild from the remaining originals, never subtract shared IDs blindly.
sandbox.published = copy(published.out);
let deleted = run("deletePublicFile10(published,'file-a','mind')");
assert.deepEqual(copy(deleted.concepts), mind.concepts);
assert.deepEqual(copy(deleted.relations), mind.relations);
let empty = run("deletePublicFile10(remote,'legacy','mind')");
assert.equal(empty.concepts.length, 0);
assert.equal(empty.relations.length, 0);
assert.equal(empty.file_catalog.files.length, 0);
sandbox.empty = copy(empty);
assert.equal(run("publishFile09(empty,patchA,'new.json','mind','new-file').out.file_catalog.files.length"), 1);
assert.throws(() => run("deletePublicFile10(published,'missing','mind')"), /변경/);
sandbox.untracked = copy(published.out);
sandbox.untracked.concepts.push(node('not_in_catalog', '목록 밖 원본'));
assert.throws(() => run("deletePublicFile10(untracked,'file-a','mind')"), /통합 데이터와 파일 원본 목록/);
let dependent = run("publishFile09(published,crossPatch,'dependent.json','mind','dependent-file')");
sandbox.dependent = copy(dependent.out);
assert.throws(() => run("deletePublicFile10(dependent,'file-a','mind')"), /다른 JSON의 연결/);
assert.equal(run("deletePublicFile10(dependent,'dependent-file','mind').concepts.length"), published.out.concepts.length);
sandbox.shared = copy(next.out);
assert(run("deletePublicFile10(shared,'file-a','mind').concepts.some(row=>row.id==='online_a')"));
assert.deepEqual(copy(sandbox.published), copy(published.out), 'Deletion preview must not mutate the previous public data');
let localDelete = run("deleteLocalFile10(snapshot,'mind','file-b')");
assert.equal(localDelete.mind.length, 0);
assert.deepEqual(copy(sandbox.snapshot), snapshot);
assert.throws(() => run("validateLocalAgainst10(empty,{mind:[{name:'dependent',active:false,patch:crossPatch}]},'mind')"), /로컬 파일에 필요한/);

// Ruler timelines support separate reign IDs, restoration periods, overlapping reigns and empty publications.
const rulerSample = {schema_version:1,kind:'rulers',rulers:JSON.parse(JSON.stringify(vm.runInNewContext('('+html.match(/let RULERS=([\s\S]*?);/)[1]+')')))};
sandbox.rulerSample = rulerSample;
sandbox.rulerPatch = {schema_version:1,kind:'rulers',rulers:[{id:'test_reign',person_id:'test_person',name:'테스트 지도자',group:'테스트 지역',dynasty:'테스트 계열',start:1,end:3,aliases:['시험 별칭'],evidence:'테스트 근거'}]};
assert.equal(run('mergeRulers10(EMPTY_R10,rulerSample).errors.length'), 0);
assert.equal(run('mergeRulers10(EMPTY_R10,rulerPatch).errors.length'), 0);
for (const year of [0, NaN, Infinity, 1e12]) { sandbox.badYear = year; assert(run("mergeRulers10(EMPTY_R10,{...rulerPatch,rulers:[{...rulerPatch.rulers[0],start:badYear}]}).errors.length") > 0); }
assert(run("mergeRulers10(EMPTY_R10,{...rulerPatch,rulers:[{...rulerPatch.rulers[0],start:4,end:2}]}).errors.length") > 0);
assert(run("mergeRulers10(rulerPatch,{...rulerPatch,rulers:[{...rulerPatch.rulers[0],end:4}]}).errors.length") > 0);
assert.equal(run("mergeRulers10(rulerPatch,{...rulerPatch,rulers:[{...rulerPatch.rulers[0],id:'test_restoration',start:2,end:6}]}).errors.length"), 0);
let rulerPublication = run("publishFile09(rulerSample,rulerPatch,'지도자.json','rulers','ruler-file')");
sandbox.rulerPublication = copy(rulerPublication.out);
assert.equal(run("deletePublicFile10(rulerPublication,'ruler-file','rulers').rulers.length"), rulerSample.rulers.length);
let noRulers = run("deletePublicFile10(rulerSample,'legacy','rulers')");
assert.equal(noRulers.rulers.length, 0);
assert.equal(noRulers.file_catalog.files.length, 0);
sandbox.rulerShelf = {...copy(snapshot), rulers:[{id:'local-rulers',name:'로컬 연표',active:true,patch:copy(sandbox.rulerPatch)}]};
run('checkRulerShelf10(rulerShelf,rulerSample)');
assert.equal(run("deleteLocalFile10(rulerShelf,'rulers','local-rulers').rulers.length"), 0);
assert.throws(() => run("checkRulerShelf10({...rulerShelf,rulers:[{...rulerShelf.rulers[0],patch:{kind:'rulers',schema_version:1,rulers:[{}]}}]},rulerSample)"));
run('checkRulerShelf10(snapshot,rulerSample)'); // Older backups without ruler collections remain compatible.

// The real loader must accept a deliberately emptied rulers.json after the final registration is deleted.
const init06Source = lines.find(line => line.startsWith('async function init06(){'));
assert(init06Source);
Object.assign(sandbox, {
  location:{protocol:'https:'}, navigator:{}, selected:null,
  loadPublished:async()=>copy(history), readStore:(key,fallback)=>copy(fallback), writeStore:()=>true,
  installHistory:()=>{}, focus:()=>{}, RULERS:copy(rulerSample.rulers), publishedRulers10:null,
  loadedFile35:()=>{},setLoading35:()=>{},paintLoading35:async()=>{},
  fetch:async url=>({ok:true,json:async()=>url.includes('rulers.json')?copy(noRulers):copy(mind)})
});
element('rulerGroup').replaceChildren=()=>{};
run(init06Source);
await run('init06()');
assert.equal(sandbox.RULERS.length, 0, 'Do not resurrect embedded samples after a valid empty publication');
assert.equal(sandbox.publishedRulers10.rulers.length, 0);

// The prominent backup action retains all three local collections and still blocks uninitialized snapshots.
const backups = [];
Object.assign(sandbox,{shelf:copy(sandbox.rulerShelf),shelfReady08:false,download:(name,data)=>backups.push({name,data:copy(data)})});
run(fileSource.split(/\r?\n/).find(line=>line.startsWith('function backupLocal10(){')));
run('backupLocal10()');assert.equal(backups.length,0);
sandbox.shelfReady08=true;run('backupLocal10()');
assert.equal(backups.length,1);
assert.deepEqual(backups[0].data,copy(sandbox.rulerShelf));
assert(backups[0].data.rulers.length===1 && backups[0].data.mind.length===1);
console.log('PASS: safe local/public deletion, dependency and untracked-data guards, ruler validation/catalog/empty reload, old backup compatibility and complete three-collection backup.');

// Exercise the actual ruler apply handler without writing the user's browser or public repository.
const rulerApplySource = fileSource.slice(fileSource.indexOf('async function applyRulerStage10(){'), fileSource.indexOf('async function deleteRulerFile10(){')).trim();
assert(rulerApplySource);
const savedRulerSnapshots = [], rulerRequests = [];
Object.assign(sandbox, {
  rulerStage10:copy(sandbox.rulerPatch), rulerStageName10:'선택 연표.json', shelf:copy(snapshot), shelfReady08:true,
  busy:false, publishedRulers10:copy(rulerSample),
  applyShelf07:async value=>{run('checkRulerShelf10(incomingRulerSnapshot,rulerSample)');savedRulerSnapshots.push(copy(value));sandbox.shelf=copy(value);},
  refreshActive:()=>{}, renderRulerManagement10:()=>{},
  remoteRulers10:async (config,method,body)=>{rulerRequests.push({method,body});return method==='GET'?{encoding:'base64',content:Buffer.from(JSON.stringify(rulerSample)).toString('base64'),sha:'ruler-sha'}:{commit:{sha:'ruler-commit'}};}
});
const saveBase=sandbox.applyShelf07;
sandbox.applyShelf07=async value=>{sandbox.incomingRulerSnapshot=value;await saveBase(value);};
element('rulerUploadTarget10').value='local';element('rulerUseOnImport10').checked=true;
run(fileSource.split(/\r?\n/).find(line=>line.startsWith('function rulerRemoteData10(')));
run(rulerApplySource);await run('applyRulerStage10()');
assert.equal(savedRulerSnapshots.length,1);
assert.equal(savedRulerSnapshots[0].rulers[0].name,'선택 연표.json');
assert.deepEqual(savedRulerSnapshots[0].mind,snapshot.mind);
assert.equal(rulerRequests.length,0,'Local ruler saves must not contact GitHub');
element('rulerUploadTarget10').value='online';await run('applyRulerStage10()');
assert.equal(rulerRequests.length,2);
assert.equal(rulerRequests[1].body.sha,'ruler-sha');
assert(!Buffer.from(rulerRequests[1].body.content,'base64').toString().includes('private_b'));
assert.equal(sandbox.busy,false);
console.log('PASS: actual ruler local/online apply handlers preserve local collections, isolate public payloads and retain SHA protection.');

// Exact concept names/aliases must share the active ruler set without conflating namesakes or reigns.
const conceptRulers=[
  {id:'king-a1',name:'같은 왕',aliases:['King A'],group:'국가 A',dynasty:'왕조 A',start:10,end:20},
  {id:'king-a2',name:'같은 왕',person_id:'king-a',group:'국가 A',dynasty:'왕조 A',start:25,end:30},
  {id:'king-b',name:'같은 왕',group:'국가 B',dynasty:'왕조 B',start:50,end:60},
  {id:'prefix',name:'같은 왕자',group:'국가 A',dynasty:'왕조 A',start:31,end:40}
];
sandbox.conceptRulers=conceptRulers;
assert.deepEqual(copy(run("conceptRulers15({title:'같은 왕'},conceptRulers).map(r=>r.id)")),['king-a1','king-a2','king-b']);
assert.deepEqual(copy(run("conceptRulers15({title:'ＫＩＮＧ　Ａ'},conceptRulers).map(r=>r.id)")),['king-a1']);
assert.deepEqual(copy(run("conceptRulers15({title:'다른 이름',aliases:['King A']},conceptRulers).map(r=>r.id)")),['king-a1']);
assert.equal(run("conceptRulers15({title:'왕',description:'King A'},conceptRulers).length"),0,'No description or substring guessing');
assert.equal(run("conceptRulers15({title:'',aliases:['']},conceptRulers).length"),0);
assert.deepEqual(copy(run("conceptRulers15({title:'같은 왕',ruler_ids:['king-b']},conceptRulers).map(r=>r.id)")),['king-b']);
assert.equal(run("conceptRulers15({title:'같은 왕',ruler_ids:['missing']},conceptRulers).length"),0,'Unknown explicit identity must not silently fall back to a namesake');
const publicRulers=conceptRulers.slice(0,1),privateRuler={...conceptRulers[2],id:'private-ruler',name:'비공개 지도자'};
Object.assign(sandbox,{RULERS:[...publicRulers,privateRuler],rulerPublished10:()=>({rulers:publicRulers})});
assert(!JSON.stringify(run('rulerGuideIndex15(true)')).includes('private-ruler'));
assert(JSON.stringify(run('rulerGuideIndex15(false)')).includes('private-ruler'));
const newMind={schema_version:1,kind:'mindmap',concepts:[{id:'person',title:'인물',description:'인물',ruler_ids:['king-a1']}],relations:[]};sandbox.newMind=newMind;
assert.equal(run('mergeMind(EMPTY_M,newMind)').errors.length,0);
for(let ids of ['king-a1',['king-a1','king-a1'],['bad id']]){sandbox.invalidRulerIds=ids;assert(run('mergeMind(EMPTY_M,{...newMind,concepts:[{...newMind.concepts[0],ruler_ids:invalidRulerIds}]} )').errors.some(e=>e.includes('ruler_ids')));}
// Execute the real detail renderer and button handlers without mutating browser data.
const detailRoot={children:[],querySelector(){return this.children.find(n=>n.className==='concept-rulers15')||null;},querySelectorAll(){return [];},append(...items){this.children.push(...items);}};
const fakeNode=(tag,text,className)=>({tag,textContent:text||'',className,dataset:{},children:[],append(...items){this.children.push(...items);},remove(){detailBody15.children=detailBody15.children.filter(n=>n!==this);}});
let openedRuler=null;Object.assign(sandbox,{html:fakeNode,openRuler:row=>{openedRuler=row;},RULERS:conceptRulers});Object.assign(element('mindBody'),detailRoot);const detailBody15=element('mindBody');detailBody15.querySelector=()=>detailBody15.children.find(n=>n.className==='concept-rulers15')||null;detailBody15.append=(...items)=>detailBody15.children.push(...items);
run(fileSource.slice(fileSource.indexOf('function renderConceptRulers15('),fileSource.indexOf('const showMindWithoutRulers15=')));
run("renderConceptRulers15({title:'같은 왕'})");let section=detailBody15.children[0],links=section.children.filter(n=>n.tag==='button');assert.equal(links.length,3);assert(links[2].textContent.includes('국가 B'));assert(links[0].textContent.includes('10–20'));links[2].onclick();assert.equal(openedRuler.id,'king-b');
run("renderConceptRulers15({title:'같은 왕'})");assert.equal(detailBody15.children.length,1,'Repeated rendering must not duplicate ruler sections');
detailBody15.children=[];run("renderConceptRulers15({title:'같은 왕',ruler_ids:['missing']})");assert(detailBody15.children[0].children.some(n=>n.textContent.includes('공통 연표에 없어')));
let refreshes=0,renderedGroups=[],modal=element('rulerDialog'),rulerScroll15={scrollTop:999};modal.open=false;modal.showModal=()=>{modal.open=true;};modal.querySelector=()=>rulerScroll15;Object.assign(sandbox,{refreshRulers10:()=>refreshes++,renderRulers:group=>renderedGroups.push(group)});element('rulerGroup').value='국가 A';
run(fileSource.split(/\r?\n/).find(line=>line.startsWith('function openRulerTimeline15(')));for(let m of ['history','mind']){sandbox.mode=m;modal.open=false;run('openRulerTimeline15()');assert(modal.open);}
assert.deepEqual(renderedGroups,['국가 A','국가 A']);assert.equal(refreshes,2);
assert.equal(rulerScroll15.scrollTop,0,'General timeline opens at country selector instead of a stale deep reign scroll');
const guideContext=vm.createContext({JSON,parts:m=>({pub:m==='mind'?mind:history}),dataFor:(_,m)=>m==='mind'?mind:history,publishedH:history,publishedM:mind,regionNames:{},template:history,RULERS:[...publicRulers,privateRuler],rulerPublished10:()=>({rulers:publicRulers})});
vm.runInContext(fileSource.split('// UI integration.')[0],guideContext);
vm.runInContext(html.slice(html.indexOf('function extractionGuide('),html.indexOf("$('promptJsonBtn').onclick=")),guideContext);
for(let m of ['history','mind'])for(let online of [true,false]){guideContext.guideMode=m;guideContext.guideOnline=online;let text=vm.runInContext('extractionGuide(guideMode,guideOnline)',guideContext);assert(!text.includes('[예제 JSON]'));assert(!text.includes('[기존 데이터 색인 — 동일 ID 재사용]'));assert(!text.includes('private-ruler'));assert(!text.includes('king-a1'));assert(text.includes('독립형 파일'));assert(!text.includes('기존 ID'));assert(!text.includes('또는 기존'));if(m==='mind')assert(text.includes('ruler_ids'));}
console.log('PASS: shared timeline in both modes, exact concept/alias matching, namesakes/restorations, explicit IDs, real detail links and instruction-only prompts without embedded data.');
