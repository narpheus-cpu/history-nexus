import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8'),html=await read('index.html'),source=await read('files.js'),copy=x=>JSON.parse(JSON.stringify(x));
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{value:'local',textContent:'',disabled:true,classList:{toggle(){}}});return elements.get(id);};
const ctx=vm.createContext({structuredClone,$}),run=s=>vm.runInContext(s,ctx);
run(html.split(/\r?\n/).filter(l=>/^function (stable|keepVariant|assertSafeData08|merge|mergeMind|parts|preview06|diffData|collect07|checkShelf07|validatedRemote)\(/.test(l)||/^const norm=/.test(l)).join('\n'));
run((await read('mind-layout.js')).split('// UI integration.')[0]);run(source.split('// UI integration.')[0]);
const empty={schema_version:1,sources:[],events:[],relations:[]},emptyM={schema_version:1,kind:'mindmap',concepts:[],relations:[]};
Object.assign(ctx,{EMPTY_H:empty,EMPTY_M:emptyM,types:{direct:'',indirect:'',background:''},regionNames:{global:'세계'},mode:'history',shelfReady08:true,busy:false,publishedM:emptyM,localM:emptyM});
// Reproduce each of the 19 reported field collisions without private historical data.
const fields={mino:['notes'],myc:['notes'],dark:['notes'],polis:['title'],colon:['notes'],homer:['title','date'],mess_conq:['korean_context'],hesiod:['korean_context'],lyric:['korean_context','notes'],tyrants:['notes'],natural:['notes'],sculpt:['korean_context','notes'],sophist:['korean_context','notes']};
const old={...copy(empty),sources:[{id:'src',title:'검사용 출처'}],events:Object.keys(fields).map((name,i)=>({id:'wh2022_'+name,title:'검사용 '+name,start_year:100+i,region:'global',importance:3,description:'검사용 설명',date:(100+i)+'년',notes:'이전 주석',korean_context:'이전 문맥',sources:['src']})),relations:[{id:'wh2022_r005',from:'wh2022_mino',to:'wh2022_myc',type:'direct',description:'검사용 관계',sources:['src']},{id:'wh2022_r034',from:'wh2022_dark',to:'wh2022_polis',type:'direct',description:'검사용 관계',sources:['src']}]};
const revised=copy(old);for(let row of revised.events)for(let key of fields[row.id.slice(7)])row[key]='검수본 '+key+' '+row.id;for(let row of revised.relations)row.type='indirect';
Object.assign(ctx,{old:copy(old),revised:copy(revised),publishedH:copy(old),localH:copy(empty)});
const before=run('merge(old,revised)');assert.equal(before.errors.length,19);assert(before.errors.every(e=>e.includes('충돌')));
for(let target of ['local','online','both']){ctx.target=target;let report=run("inspectImport22('history',old,EMPTY_H,revised,target)");assert(report.canApply);assert(report.isolated);assert.equal(report.errors.length,0);assert.equal(report.warnings.length,19);$('uploadTarget').value=target;ctx.staged=copy(revised);run('preview06()');assert(!$('localApply').disabled);assert($('importSummary').textContent.includes('별도 등록'));}
assert.equal(run('merge(old,revised)').errors.length,19,'Strict same-record additive merging remains protected');
ctx.publication=run("publishFile09(old,revised,'검수본.json','history','review-file').out");
assert(ctx.publication.file_catalog.files[1].isolated);assert.deepEqual(copy(ctx.publication.file_catalog.files[0].patch),old);assert.deepEqual(copy(ctx.publication.file_catalog.files[1].patch),revised);
assert.deepEqual(copy(run("rebuildPublicFiles10(publicFiles09(publication,'history'),'history')").events),copy(ctx.publication.events));
for(let i=0;i<2;i++){ctx.entry=ctx.publication.file_catalog.files[i];assert.deepEqual(copy(run("singleRegisteredData23(entry,publication,'history')")),i?revised:old);}
assert.deepEqual(copy(run("renamePublicFile09(publication,'review-file','수정 이름','history')").file_catalog.files[1].patch),revised);
assert(run("renamePublicFile09(publication,'review-file','수정 이름','history')").file_catalog.files[1].isolated);
assert.deepEqual(copy(run("publishFile09(publication,revised,'검수본.json','history','unused').out")),copy(ctx.publication),'Retry must not add a registration or rewrite scoped IDs');
ctx.onlyNew=run("deletePublicFile10(publication,'legacy','history')");assert.deepEqual(copy(run("singleRegisteredData23(publicFiles09(onlyNew,'history')[0],onlyNew,'history')")),revised);
assert.deepEqual(copy(run("deletePublicFile10(publication,'review-file','history')").events),old.events);
assert.deepEqual(copy(run("deletePublicFile10(onlyNew,'review-file','history')").events),[]);
// An all-files sample must not export internal scoped IDs or silently discard a revision.
ctx.snapshot={history:[]};assert.throws(()=>run("allRegisteredData21(publication,snapshot,'history')"),/원본별/);
assert.deepEqual(copy(run("allRegisteredData21(onlyNew,snapshot,'history')").events),revised.events);
// An invalid standalone file must never be rescued by an unrelated stored version.
for(let makeBad of [x=>x.events.push(copy(x.events[0])),x=>x.relations[0].to='missing',x=>x.relations[0].to=x.relations[0].from,x=>x.events[0].importance=6,x=>x.events[0].date_precision='made-up',x=>x.events[0].start_year=999,x=>x.relations.push({...copy(x.relations[0]),id:'duplicate-edge'})]){
  ctx.bad=copy(revised);makeBad(ctx.bad);assert(!run("inspectImport22('history',old,EMPTY_H,bad,'online')").canApply);assert.throws(()=>run("publishFile09(old,bad,'invalid.json','history','invalid')"));
}
ctx.partial={...copy(empty),events:[{id:'wh2022_mino',notes:'충돌하는 부분 보강'}]};assert(!run("inspectImport22('history',old,EMPTY_H,partial,'online')").canApply);
// Execute actual local, online and both pipelines against isolated storage and a SHA-protected server.
let uid=0,server,requests,writes,conflicts=0,failLocal=false,failRemote=false;
function reset(){server=copy(old);requests=[];writes=[];uid=0;conflicts=0;failLocal=false;failRemote=false;Object.assign(ctx,{publishedH:copy(old),localH:copy(empty),shelf:{version:1,history:[],mind:[],rulers:[]},busy:false,crypto:{randomUUID:()=> 'file-'+(++uid)},confirm:()=>true,cfg:()=>({repo:'test/repo',branch:'main',token:'synthetic-only'}),encode:x=>Buffer.from(x).toString('base64'),decode:x=>Buffer.from(x,'base64').toString()});ctx.applyShelf07=async next=>{ctx.checkShelf07(next);if(failLocal)throw Error('저장 실패');writes.push(copy(next));ctx.shelf=copy(next);ctx.localH=run("collect07(shelf,'history')");};ctx.remote06=async(c,m,method,body)=>{requests.push({method,body});if(failRemote)throw Error('GitHub 전송 실패');if(method==='GET')return {sha:'sha-'+conflicts,encoding:'base64',content:Buffer.from(JSON.stringify(server)).toString('base64')};assert.equal(body.sha,'sha-'+conflicts);if(conflicts){conflicts=0;server.revision='다른 작업';let e=Error('SHA 충돌');e.status=409;throw e;}server=JSON.parse(Buffer.from(body.content,'base64').toString());return {};};}
for(let target of ['local','online','both']){reset();ctx.target=target;let res=await run("saveUpload16('history',revised,'검수본.json',target)");assert.equal(res.localSaved,target!=='online',res.error);assert.equal(res.remoteSaved,target!=='local',res.error);assert.deepEqual(copy(ctx.publishedH.file_catalog?.files[1]?.patch||ctx.publishedH),target==='local'?old:revised);if(target!=='online'){assert(ctx.shelf.history[0].isolated);assert.deepEqual(copy(ctx.shelf.history[0].patch),revised);run('checkShelf07(shelf)');assert.deepEqual(copy(run("singleRegisteredData23(shelf.history[0],publishedH,'history')")),revised);}
  res=await run("saveUpload16('history',revised,'검수본.json',target)");assert(!res.error,res.error);assert.equal(writes.length,target==='online'?0:1);assert.equal(requests.filter(x=>x.method==='PUT').length,target==='local'?0:1);
}
reset();conflicts=1;let res=await run("saveUpload16('history',revised,'검수본.json','both')");assert(res.localSaved&&res.remoteSaved,res.error);assert.equal(requests.filter(x=>x.method==='PUT').length,2);assert.equal(server.file_catalog.files.length,2);assert.deepEqual(server.file_catalog.files[0].patch.events,old.events);assert.deepEqual(server.file_catalog.files[1].patch,revised);
reset();failLocal=true;res=await run("saveUpload16('history',revised,'검수본.json','both')");assert(!res.localSaved&&!res.remoteSaved);assert.equal(requests.length,0);
reset();failRemote=true;res=await run("saveUpload16('history',revised,'검수본.json','both')");assert(res.localSaved&&!res.remoteSaved);assert.deepEqual(copy(ctx.shelf.history[0].patch),revised);
// Local restore/inactive validation and deletion retain each original without changing existing IDs.
ctx.shelf.history[0].active=false;run('checkShelf07(shelf)');assert.deepEqual(copy(run("collect07(shelf,'history')").events),[]);assert(run("collect07(shelf,'history',true)").events.length);ctx.deleted=run("deleteLocalFile10(shelf,'history',shelf.history[0].id)");run('checkShelf07(deleted)');assert.equal(ctx.deleted.history.length,0);
// Mind Map uses the same boundary and preserves hierarchy inside its original file.
ctx.mindOld={...copy(emptyM),concepts:[{id:'root',title:'이전 이름',description:'설명'},{id:'child',title:'하위 개념',description:'설명',parent_ids:['root']}],relations:[{id:'r',from:'root',to:'child',type:'포함',description:'검사 연결'}]};ctx.mindNew=copy(ctx.mindOld);ctx.mindNew.concepts[0].title='검수 이름';ctx.mindNew.relations[0].type='구성';
ctx.mindPublication=run("publishFile09(mindOld,mindNew,'개념 검수본.json','mind','mind-review').out");assert(ctx.mindPublication.file_catalog.files[1].isolated);assert.deepEqual(copy(run("singleRegisteredData23(publicFiles09(mindPublication,'mind')[1],mindPublication,'mind')")),copy(ctx.mindNew));assert.deepEqual(copy(run("rebuildPublicFiles10(publicFiles09(mindPublication,'mind'),'mind')").concepts),copy(ctx.mindPublication.concepts));
assert.deepEqual(copy(ctx.old),old);assert.deepEqual(copy(ctx.revised),revised);
// The final UI handler selects the new original, including when the filename is unchanged.
run(source.slice(source.indexOf('async function applyJsonUpload16(){'),source.indexOf('function setupUploadControls16(){')));
reset();ctx.staged=copy(revised);ctx.selectFile09=(key,m)=>{ctx.chosen={key,m};};ctx.refreshActive=()=>{};$('jsonFile').files=[{name:'검수본.json'}];$('uploadTarget').value='both';await run('applyJsonUpload16()');assert($('importSummary').textContent.includes('로컬 저장 완료'));assert($('importSummary').textContent.includes('GitHub 저장 완료'));assert(ctx.chosen.key.startsWith('online:'));assert.equal(ctx.chosen.m,'history');assert.deepEqual(server.file_catalog.files.find(e=>'online:'+e.id===ctx.chosen.key).patch,revised);
console.log('PASS: all 19 reported conflict types become independent-file warnings; raw IDs/content, selection, backups, exports, rename/delete/reload, SHA retry and local/online/both preservation; real intra-file errors and legacy patch conflicts remain blocked.');
