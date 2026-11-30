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
const samples={history:JSON.parse(await read('data/database.json')),mind:JSON.parse(await read('data/mindmap.json')),rulers:JSON.parse(await read('data/rulers.json'))};
const emptyH={schema_version:1,sources:[],events:[],relations:[]},emptyM={schema_version:1,kind:'mindmap',concepts:[],relations:[]};
Object.assign(ctx,{EMPTY_H:emptyH,EMPTY_M:emptyM,types:{direct:'',indirect:'',background:''},regionNames:Object.fromEntries(vm.runInNewContext(`(${html.match(/const fullRegionOrder=(\[[^;]+\]);/)[1]})`).map(id=>[id,id]))});
const patches={history:{...emptyH,events:[{id:'selected_h',title:'선택한 역사',description:'설명',start_year:1600,region:'britain',importance:3}]},mind:{...emptyM,concepts:[{id:'selected_m',title:'선택 개념',description:'설명'}]},rulers:{schema_version:1,kind:'rulers',rulers:[{id:'selected_r',name:'선택 지도자',group:'테스트 국가',dynasty:'테스트 왕조',start:100,end:110}]}};
let writes=[],requests=[],server,failLocal=false,failGet=false,uncertainPut=false,accepted=true,uid=0,preferences=new Map();
const actualCheck=run('checkShelf07');
function reset(){
  server=copy(samples);writes=[];requests=[];failLocal=false;failGet=false;uncertainPut=false;accepted=true;uid=0;preferences=new Map();
  const privateH=copy(patches.history);privateH.events[0].id='private_h';privateH.events[0].title='비공개 역사';
  const privateM=copy(patches.mind);privateM.concepts[0].id='private_m';privateM.concepts[0].title='비공개 개념';
  const privateR=copy(patches.rulers);privateR.rulers[0].id='private_r';privateR.rulers[0].name='비공개 지도자';
  Object.assign(ctx,{publishedH:copy(samples.history),publishedM:copy(samples.mind),publishedRulers10:copy(samples.rulers),localH:privateH,localM:privateM,shelf:{version:1,history:[{id:'h',name:'private-h',active:true,patch:privateH}],mind:[{id:'m',name:'private-m',active:true,patch:privateM}],rulers:[{id:'r',name:'private-r',active:true,patch:privateR}]},shelfReady08:true,busy:false,config:{repo:'old/repo',branch:'old',token:'synthetic-old'},crypto:{randomUUID:()=> 'upload-'+(++uid)},confirm:()=>accepted,localStorage:{setItem:(key,value)=>preferences.set(key,value)},encode:value=>Buffer.from(value).toString('base64'),decode:value=>Buffer.from(value,'base64').toString(),checkShelf07:value=>{actualCheck(value);run('checkRulerShelf10(checkSnapshot,publishedRulers10)',{ });},refreshActive(){},renderRulerManagement10(){},selectFile09:(key,mode)=>{ctx.chosen={key,mode};}});
  ctx.checkShelf07=value=>{actualCheck(value);ctx.checkSnapshot=value;run('checkRulerShelf10(checkSnapshot,publishedRulers10)');};
  ctx.applyShelf07=async next=>{if(failLocal)throw Error('저장 공간 부족');ctx.checkShelf07(next);writes.push(copy(next));ctx.shelf=copy(next);ctx.localH=run("collect07(shelf,'history')");ctx.localM=run("collect07(shelf,'mind')");};
  ctx.cfg=()=>run('currentGitConfig16(true)');
  const remote=async(c,m,method,body)=>{requests.push({m,method,body,repo:c.repo,branch:c.branch,token:c.token});if(method==='GET'){if(failGet)throw Error('GitHub 401: Bad credentials');return {sha:'expected-sha',encoding:'base64',content:Buffer.from(JSON.stringify(server[m])).toString('base64')};}assert.equal(body.sha,'expected-sha');server[m]=JSON.parse(Buffer.from(body.content,'base64').toString());if(uncertainPut){uncertainPut=false;throw Error('네트워크 응답 끊김');}return {commit:{sha:'test'}};};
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
// Final UI handlers execute the same pipeline, with mode and selected payload captured before awaits.
run(source.slice(source.indexOf('async function applyJsonUpload16(){'),source.indexOf('function setupUploadControls16(){')));
for(let m of ['history','mind']){reset();Object.assign(ctx,{mode:m,staged:copy(patches[m])});element('jsonFile').files=[{name:'ui.json'}];element('uploadTarget').value='both';await run('applyJsonUpload16()');assert(element('importSummary').textContent.includes('로컬 저장 완료'));assert(element('importSummary').textContent.includes('GitHub 저장 완료'));assert(ctx.chosen.key.startsWith('online:'));}
reset();Object.assign(ctx,{rulerStage10:copy(patches.rulers),rulerStageName10:'rulers-ui.json'});element('rulerUploadTarget10').value='both';await run('applyRulerUpload16()');assert(element('rulerUploadStatus10').textContent.includes('로컬 저장 완료'));assert(element('rulerUploadStatus10').textContent.includes('GitHub 저장 완료'));
console.log('PASS: current unsaved credentials and repository URLs; PAT never persisted; history/mind/rulers local/online/both; exact selected payload and SHA guard; partial/failure/cancel/retry safety; actual final upload handlers.');
