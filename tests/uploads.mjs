import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),html=await read('index.html'),source=await read('files.js'),semantic=await read('mind-layout.js');
const copy=x=>JSON.parse(JSON.stringify(x)),elements=new Map(),element=id=>{if(!elements.has(id))elements.set(id,{value:'',files:[],disabled:false,textContent:'',classList:{toggle(){} }});return elements.get(id);};
const ctx=vm.createContext({structuredClone,URL,console,$:element});
const run=code=>vm.runInContext(code,ctx);
const lines=html.split(/\r?\n/);
run(lines.filter(l=>/^function (stable|keepVariant|assertSafeData08|mergeMind|merge|parts|validatedRemote|validate|diffData|collect07|checkShelf07)\(/.test(l)||/^const norm=/.test(l)).join('\n'));
run(semantic.split('// UI integration.')[0]);run(source.split('// UI integration.')[0]);
const samples={history:JSON.parse(await read('data/database.json')),mind:JSON.parse(await read('data/mindmap.json')),rulers:{schema_version:1,kind:'rulers',rulers:JSON.parse(JSON.stringify(vm.runInNewContext('('+html.match(/let RULERS=([\s\S]*?);/)[1]+')')))}};
const emptyH={schema_version:1,sources:[],events:[],relations:[]},emptyM={schema_version:1,kind:'mindmap',concepts:[],relations:[]};
Object.assign(ctx,{EMPTY_H:emptyH,EMPTY_M:emptyM,types:{direct:'',indirect:'',background:''},regionNames:Object.fromEntries(vm.runInNewContext(`(${html.match(/const fullRegionOrder=(\[[^;]+\]);/)[1]})`).map(id=>[id,id]))});
const patches={history:{...emptyH,events:[{id:'selected_h',title:'선택한 역사',description:'설명',start_year:1600,region:'britain',importance:3}]},mind:{...emptyM,concepts:[{id:'selected_m',title:'선택 개념',description:'설명'}]},rulers:{schema_version:1,kind:'rulers',rulers:[{id:'selected_r',name:'선택 지도자',group:'테스트 국가',dynasty:'테스트 왕조',start:100,end:110}]}};
let writes=[],requests=[],server,failLocal=false,failGet=false,uncertainPut=false,accepted=true,uid=0,preferences=new Map(),conflicts=0,version=0,onConflict=null;
const actualCheck=run('checkShelf07');
function reset(){
  server=copy(samples);writes=[];requests=[];failLocal=false;failGet=false;uncertainPut=false;accepted=true;uid=0;preferences=new Map();conflicts=0;version=0;onConflict=null;
  const privateH=copy(patches.history);privateH.events[0].id='private_h';privateH.events[0].title='비공개 역사';
  const privateM=copy(patches.mind);privateM.concepts[0].id='private_m';privateM.concepts[0].title='비공개 개념';
  const privateR=copy(patches.rulers);privateR.rulers[0].id='private_r';privateR.rulers[0].name='비공개 지도자';
  Object.assign(ctx,{publishedH:copy(samples.history),publishedM:copy(samples.mind),publishedRulers10:copy(samples.rulers),localH:privateH,localM:privateM,shelf:{version:1,history:[{id:'h',name:'private-h',active:true,patch:privateH}],mind:[{id:'m',name:'private-m',active:true,patch:privateM}],rulers:[{id:'r',name:'private-r',active:true,patch:privateR}]},shelfReady08:true,busy:false,config:{repo:'old/repo',branch:'old',token:'synthetic-old'},crypto:{randomUUID:()=> 'upload-'+(++uid)},confirm:()=>accepted,localStorage:{setItem:(key,value)=>preferences.set(key,value)},encode:value=>Buffer.from(value).toString('base64'),decode:value=>Buffer.from(value,'base64').toString(),checkShelf07:value=>{actualCheck(value);run('checkRulerShelf10(checkSnapshot,publishedRulers10)',{ });},refreshActive(){},renderRulerManagement10(){},selectFile09:(key,mode)=>{ctx.chosen={key,mode};}});
  ctx.checkShelf07=value=>{actualCheck(value);ctx.checkSnapshot=value;run('checkRulerShelf10(checkSnapshot,publishedRulers10)');};
  ctx.applyShelf07=async next=>{if(failLocal)throw Error('저장 공간 부족');ctx.checkShelf07(next);writes.push(copy(next));ctx.shelf=copy(next);ctx.localH=run("collect07(shelf,'history')");ctx.localM=run("collect07(shelf,'mind')");};
  ctx.cfg=()=>run('currentGitConfig16(true)');
  const remote=async(c,m,method,body)=>{requests.push({m,method,body,repo:c.repo,branch:c.branch,token:c.token});if(method==='GET'){if(failGet)throw Error('GitHub 401: Bad credentials');return {sha:'expected-sha-'+version,encoding:'base64',content:Buffer.from(JSON.stringify(server[m])).toString('base64')};}assert.equal(body.sha,'expected-sha-'+version);if(conflicts){conflicts--;version++;onConflict?.(m);let error=Error('GitHub 파일 변경 충돌');error.status=409;throw error;}server[m]=JSON.parse(Buffer.from(body.content,'base64').toString());if(uncertainPut){uncertainPut=false;throw Error('네트워크 응답 끊김');}return {commit:{sha:'test'}};};
  ctx.remote06=remote;ctx.remoteRulers10=(c,method,body)=>remote(c,'rulers',method,body);
  for(let [id,value] of Object.entries({repo:'https://github.com/example/project.git/',branch:'main',token:'synthetic-current-input',uploadTarget:'local',rulerUploadTarget10:'local'}))element(id).value=value;
  ctx.chosen=null;element('rulerUseOnImport10').checked=true;
}
run(source.split(/\r?\n/).find(l=>l.startsWith('function rulerRemoteData10(')));
reset();
assert.equal(run('currentGitConfig16(true)').token,'synthetic-current-input','Use typed PAT without pressing Settings Apply');
assert.equal(ctx.config.repo,'example/project');assert.equal(ctx.config.branch,'main');assert(![...preferences.values()].join('').includes('synthetic-'),'Persist repository/branch, never PAT');
element('token').value='';assert.throws(()=>run('currentGitConfig16(true)'),/PAT.*다시 입력/);
assert.throws(()=>run("normalizeGitConfig16({repo:'https://user:secret@github.com/a/b',token:'x'})"),/주소/);
assert.throws(()=>run("normalizeGitConfig16({repo:'https://other.example/a/b',token:'x'})"),/주소/);
assert.throws(()=>run("normalizeGitConfig16({repo:'a/b',branch:'../bad',token:'x'})"),/브랜치/);
for(let m of ['history','mind','rulers'])for(let target of ['local','online','both']){
  reset();ctx.patch=copy(patches[m]);ctx.kind=m;ctx.target=target;const before=copy(ctx.shelf),res=await run("saveUpload16(kind,patch,'selected.json',target,true)");
  assert.equal(res.error,null,m+' '+target+': '+res.error);assert.equal(res.localSaved,target!=='online');assert.equal(res.remoteSaved,target!=='local');assert.equal(ctx.busy,false);
  for(let other of ['history','mind','rulers'].filter(k=>k!==m))assert.deepEqual(copy(ctx.shelf[other]),before[other]);
  if(target==='online')assert.deepEqual(copy(ctx.shelf),before);
  if(target!=='local'){assert.equal(requests[0].repo,'example/project');assert.equal(requests[0].token,'synthetic-current-input');assert(!JSON.stringify(server[m]).includes('private_'),'Never send unrelated local records');}
  else assert.equal(requests.length,0);
}
reset();ctx.kind='mind';ctx.patch=copy(patches.mind);element('token').value='';let res=await run("saveUpload16(kind,patch,'new.json','local')");assert(res.localSaved);assert.equal(requests.length,0);
reset();ctx.patch=copy(patches.mind);failGet=true;res=await run("saveUpload16('mind',patch,'new.json','both')");assert(res.localSaved&&!res.remoteSaved);assert(res.error.includes('401'));assert.equal(ctx.shelf.mind.length,2);assert.equal(requests.length,1);ctx.result=res;assert(run("uploadMessage16(result,'both')").includes('로컬 저장 완료'));
failGet=false;res=await run("saveUpload16('mind',patch,'new.json','both')");assert(res.localSaved&&res.remoteSaved);assert.equal(ctx.shelf.mind.length,2,'Partial retry must not duplicate local registration');assert.equal(writes.length,1);
reset();ctx.patch=copy(patches.rulers);element('token').value='';res=await run("saveUpload16('rulers',patch,'new.json','both')");assert(res.localSaved&&!res.remoteSaved&&res.error.includes('PAT'));assert.equal(requests.length,0);
reset();ctx.patch=copy(patches.rulers);const original=copy(ctx.shelf);failLocal=true;res=await run("saveUpload16('rulers',patch,'new.json','both')");assert(!res.localSaved&&!res.remoteSaved);assert.deepEqual(copy(ctx.shelf),original);assert.equal(requests.length,0,'A failed local backup must prevent publishing in Both mode');
reset();ctx.patch=copy(patches.history);uncertainPut=true;res=await run("saveUpload16('history',patch,'new.json','both')");assert(res.localSaved&&!res.remoteSaved&&res.putAttempted);ctx.result=res;assert(run("uploadMessage16(result,'both')").includes('완료 여부 확인 필요'));
res=await run("saveUpload16('history',patch,'new.json','both')");assert(res.remoteSaved);assert.equal(requests.filter(r=>r.method==='PUT').length,1,'Commit-with-lost-response retry must recognize the already published file');assert.equal(ctx.shelf.history.length,2);
reset();ctx.patch=copy(patches.mind);accepted=false;res=await run("saveUpload16('mind',patch,'new.json','both')");assert(res.cancelled);assert.equal(writes.length+requests.length,0);
reset();ctx.patch=copy(patches.mind);ctx.busy=true;res=await run("saveUpload16('mind',patch,'new.json','both')");assert(res.error.includes('처리 중'));assert.equal(writes.length+requests.length,0);
// A rejected SHA is re-read and merged, never force-overwritten or treated as unknown completion.
for(let m of ['history','mind','rulers'])for(let target of ['online','both']){
  reset();conflicts=1;ctx.kind=m;ctx.patch=copy(patches[m]);let node=m==='history'?'events':m==='mind'?'concepts':'rulers',other=copy(patches[m][node][0]);other.id='concurrent_'+m;if(m==='rulers')other.name='다른 작업의 지도자';else other.title='다른 작업의 항목';onConflict=()=>server[m][node].push(other);
  res=await run("saveUpload16(kind,patch,'retry.json',"+JSON.stringify(target)+")");assert(res.remoteSaved,res.error);assert.equal(requests.filter(r=>r.method==='GET').length,2);assert.equal(requests.filter(r=>r.method==='PUT').length,2);assert(server[m][node].some(r=>r.id===other.id));assert(server[m][node].some(r=>r.id===patches[m][node][0].id));assert(!JSON.stringify(server[m]).includes('private_'));
}
reset();conflicts=3;ctx.patch=copy(patches.rulers);res=await run("saveUpload16('rulers',patch,'retry.json','both')");assert(res.localSaved&&!res.remoteSaved&&!res.putAttempted);assert.equal(requests.filter(r=>r.method==='PUT').length,3);assert.equal(ctx.shelf.rulers.length,2);
reset();conflicts=1;ctx.patch=copy(patches.rulers);onConflict=()=>server.rulers.rulers.push({...copy(patches.rulers.rulers[0]),start:101});res=await run("saveUpload16('rulers',patch,'conflict.json','both')");assert(res.localSaved&&!res.remoteSaved);assert(res.error.includes('충돌'));assert.equal(requests.filter(r=>r.method==='PUT').length,1,'Re-merge must block core factual conflicts');
for(let m of ['history','mind','rulers']){
  reset();ctx.kind=m;ctx.entry=run("publicFiles09("+(m==='rulers'?'publishedRulers10':m==='mind'?'publishedM':'publishedH')+",kind)[0]");conflicts=1;onConflict=()=>{ctx.remote17=server[m];ctx.extra17=copy(patches[m]);server[m]=copy(run("publishFile09(remote17,extra17,'other.json',kind,'other-file').out"));};
  let deleted=await run('deleteRemoteFile17(cfg(),kind,entry)');assert.equal(deleted.file_catalog.files.length,1);assert.equal(deleted.file_catalog.files[0].id,'other-file');assert.equal(requests.filter(r=>r.method==='GET').length,2);assert.equal(requests.filter(r=>r.method==='PUT').length,2);
}
reset();ctx.entry=run("publicFiles09(publishedRulers10,'rulers')[0]");conflicts=1;onConflict=()=>server.rulers.rulers[0].name='다른 작업에서 수정됨';await assert.rejects(run("deleteRemoteFile17(cfg(),'rulers',entry)"),/원본.*변경/);assert.equal(requests.filter(r=>r.method==='PUT').length,1,'Deletion must not remove a registration changed after confirmation');
// Latest real online catalog: removing the 20-row sample must preserve the uploaded full timeline.
ctx.current=JSON.parse(await read('data/rulers.json'));if(ctx.current.file_catalog){let before=copy(ctx.current);let legacy=ctx.current.file_catalog.files.find(f=>f.id==='legacy');if(legacy){let kept=run("deletePublicFile10(current,'legacy','rulers')");assert.deepEqual(copy(ctx.current),before);assert.equal(kept.file_catalog.files.length,before.file_catalog.files.length-1);for(let f of kept.file_catalog.files)for(let row of f.patch.rulers)assert(kept.rulers.some(r=>r.id===row.id));}}
// Transport uses fresh metadata, then the immutable blob for Contents API files over 1 MB.
reset();let http=[];const blobSha='a'.repeat(40),largeText=JSON.stringify({schema_version:1,kind:'rulers',rulers:[],notes:'가'.repeat(400000)});ctx.fetch=async(url,options)=>{http.push({url,options});return url.includes('/git/blobs/')?{ok:true,text:async()=>largeText}:{ok:true,json:async()=>({sha:blobSha,size:1200000,encoding:'none',content:''})};};ctx.httpConfig={repo:'example/project',branch:'branch/name',token:'synthetic'};
for(let m of ['history','mind','rulers','rulers']){ctx.kind=m;let response=await run("githubRequest17(httpConfig,kind,'GET')");assert.equal(response.sha,blobSha);assert.equal(Buffer.from(response.content,'base64').toString(),largeText);}
assert.equal(new Set(http.filter(r=>r.url.includes('/contents/')).map(r=>r.url)).size,4);for(let request of http){assert.equal(request.options.cache,'no-store');assert(request.url.startsWith('https://api.github.com/repos/example/project/'));}assert(http.filter(r=>r.url.includes('/git/blobs/')).every(r=>r.url.endsWith(blobSha)));
ctx.fetch=async()=>({ok:false,status:409,json:async()=>({message:'SHA does not match'})});await assert.rejects(run("githubRequest17(httpConfig,'rulers','PUT',{})"),e=>e.status===409);
// Final UI handlers execute the same pipeline, with mode and selected payload captured before awaits.
run(source.slice(source.indexOf('async function applyJsonUpload16(){'),source.indexOf('function setupUploadControls16(){')));
for(let m of ['history','mind']){reset();Object.assign(ctx,{mode:m,staged:copy(patches[m])});element('jsonFile').files=[{name:'ui.json'}];element('uploadTarget').value='both';await run('applyJsonUpload16()');assert(element('importSummary').textContent.includes('로컬 저장 완료'));assert(element('importSummary').textContent.includes('GitHub 저장 완료'));assert(ctx.chosen.key.startsWith('online:'));}
reset();Object.assign(ctx,{rulerStage10:copy(patches.rulers),rulerStageName10:'rulers-ui.json',selectRulerFile23:key=>{ctx.selectedRulerKey23=key;}});element('rulerUploadTarget10').value='both';await run('applyRulerUpload16()');assert(element('rulerUploadStatus10').textContent.includes('로컬 저장 완료'));assert(element('rulerUploadStatus10').textContent.includes('GitHub 저장 완료'));assert(ctx.selectedRulerKey23.startsWith('online:'));
console.log('PASS: current settings and PAT secrecy; three-kind local/online/both; bounded 409 re-read/re-merge and safe deletion; large immutable blob reads; selected payload/SHA isolation; partial/uncertain/retry safety; actual final upload handlers.');
