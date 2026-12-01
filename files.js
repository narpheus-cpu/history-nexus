// File catalog helpers. Existing aggregate arrays and browser-local snapshots remain authoritative.
'use strict';
// One contract for generation, chronology review and import diagnostics. No date is rewritten.
const HISTORY_CONTRACT22={required:['id','title','start_year','region','importance','description'],precision:['exact','approximate','unknown'],temporalKinds:['point','period','open']};
// Geographic navigation aliases only. Original polity/dynasty/reign records stay unchanged.
const RULER_GROUP_ALIASES24={'대한민국':'한반도','페르시아':'이란','수코타이 왕국':'태국','아유타야 왕국':'태국','톤부리 왕국':'태국'};
function rulerGroup24(value){let name=String(value||'').trim();return Object.hasOwn(RULER_GROUP_ALIASES24,name)?RULER_GROUP_ALIASES24[name]:name;}
function historyDateInfo22(event){
  let label=typeof event?.date==='string'?event.date:'',precision=event?.date_precision;
  if(!precision)precision=/미상|불명|미확정|알 수 없|불확실/.test(label)?'unknown':/근사|추정|무렵|대략|전후|초반|중반|후반|전반|\d+\s*세기|\d{2,}\s*년대|(?:년|월|일)\s*경/.test(label)?'approximate':'exact';
  let kind=event?.temporal_kind||(event?.end_year!=null?'period':/이후|부터/.test(label)?'open':'point');
  return {precision,kind};
}
function compactEventDate30(event){
  let start=event?.start_year,end=event?.end_year;if(!Number.isFinite(start))return '연도 확인 필요';
  let label=typeof event.date==='string'?event.date:'',info=historyDateInfo22(event),hasEnd=Number.isFinite(end)&&end>=start;
  let year=start<0?'기원전 '+Math.abs(start)+'년':start+'년';
  if(hasEnd&&end!==start)year=start<0&&end<0?'기원전 '+Math.abs(start)+'~'+Math.abs(end)+'년':start<0?'기원전 '+Math.abs(start)+'년~서기 '+end+'년':start+'~'+end+'년';
  let review=info.precision!=='exact'||info.kind==='open'||(info.kind==='period'&&!hasEnd)||label.length>32||/[;；]|근사|미확정|미상|미기재|확인|불명|불확실|추정|전후|무렵|이후|부터|화면|배치|충돌/.test(label)||(!hasEnd&&/[~∼〜–—]/.test(label));
  return year+(review?' · 확인 필요':'');
}
function historyTimeReview22(from,to,type){
  if(!from||!to||!(from.start_year>(to.end_year??to.start_year)))return null;
  let a=historyDateInfo22(from),b=historyDateInfo22(to);
  if(a.precision!=='exact'||b.precision!=='exact')return 'approximate';
  if(to.end_year==null&&b.kind!=='point')return 'open';
  return 'error';
}
function historyContractText22(){return '[검증 계약]\n새 사건 필수 필드: '+HISTORY_CONTRACT22.required.join(', ')+'. 기존 사건에 없는 ID를 보강 전용으로 쓰지 마. 기존 ID를 참조하려면 실제 업로드 대상에 그 기반 데이터가 설치되어 있어야 해. 다른 파일의 ID에 의존하면 그 파일을 먼저 적용하거나, 참조 자료에서 확인된 필수 필드와 출처를 포함하는 독립형 업데이트로 작성해. 없는 내용을 추정해서 채우지 마.\n날짜 정확도는 선택 필드 date_precision에 '+HISTORY_CONTRACT22.precision.join('/')+' 중 하나로 기록할 수 있어. exact는 확정 시기, approximate는 근사 배치 연대, unknown은 시기 미확정이야. 선택 필드 temporal_kind는 '+HISTORY_CONTRACT22.temporalKinds.join('/')+' 중 하나이며 각각 시점/기간/종료 미정 과정을 뜻해. 종료 연도가 확인되면 end_year를 기록해. 근사 배치 연도를 확정 시점으로 단정하지 마. 구버전 파일은 date의 근사·세기·년대·이후/부터 표현도 호환 인식해. 확정된 시점/종료 기간보다 늦은 원인은 오류, 근사 시기나 열린 기간의 선후관계는 근거 확인 주의로 구분해. 검사를 통과시키기 위해 연도나 관계 유형을 임의로 바꾸지 마.\n보강 전용 항목은 같은 대상의 기존 ID가 실제 참조 JSON에 있을 때만 작성해. 온라인 업로드는 온라인 기반 데이터만 참조하고, 로컬에만 있는 자료가 GitHub에 자동 전송된다고 가정하지 마.';}
function importDependencies22(base,patch,m){
  let node=m==='mind'?'concepts':'events',fields=m==='mind'?['id','title','description']:HISTORY_CONTRACT22.required,missing=[];
  if(!Array.isArray(patch?.[node])||!Array.isArray(patch?.relations))return missing;
  let known=new Set((base[node]||[]).map(row=>row.id)),provided=new Set(patch[node].filter(row=>row&&fields.every(key=>row[key]!==undefined&&row[key]!==null)).map(row=>row.id));
  for(let row of patch[node])if(row&&validID(row.id)&&!known.has(row.id)&&!provided.has(row.id))missing.push({id:row.id,fields:fields.filter(key=>row[key]===undefined||row[key]===null)});
  for(let row of patch.relations)for(let id of [row?.from,row?.to])if(validID(id)&&!known.has(id)&&!provided.has(id)&&!missing.some(item=>item.id===id))missing.push({id,fields:['참조 끝점']});
  return missing;
}
// Complete files own their IDs. Legacy partial patches still use strict additive merging.
function standaloneImport31(patch,m){
  if(!['history','mind'].includes(m))return null;
  try{let spec=fileSpec09(m),result=spec.merge(spec.empty,patch);if(result.errors.length||importDependencies22(spec.empty,patch,m).length)return null;
    if(m==='history'){let ids=new Set(patch.sources.map(row=>row.id));for(let row of [...patch.events,...patch.relations])for(let record of [row,...(row.interpretations||[]),...(row.evidence_records||[])])if((record.sources||[]).some(id=>!ids.has(id)))return null;}
    return result;
  }catch{return null;}
}
function scopedPatch31(entry,base,m){
  if(entry.isolated!==true)return entry.patch;
  if(!standaloneImport31(entry.patch,m))throw Error(entry.name+': 독립 파일 내부 검증 실패. 다른 파일로 오류를 보충할 수 없어.');
  let patch=filePatch09(entry.patch),keys=m==='mind'?['concepts','relations']:['sources','events','relations'],maps={},a=2166136261,b=5381;
  for(let char of String(entry.id)){a=Math.imul(a^char.charCodeAt(0),16777619)>>>0;b=(Math.imul(b,33)^char.charCodeAt(0))>>>0;}
  let token=a.toString(16)+'.'+b.toString(16);
  for(let key of keys){let used=new Set([...(base[key]||[]),...patch[key]].map(row=>row.id));maps[key]=new Map();patch[key].forEach((row,i)=>{let root='f31.'+token+'.'+key[0]+'.'+i,id=root,n=0;while(used.has(id))id=root+'.'+(++n);used.add(id);maps[key].set(row.id,id);});}
  let nodes=maps[m==='mind'?'concepts':'events'];
  for(let key of keys)for(let row of patch[key]){
    row.id=maps[key].get(row.id);if(key==='relations'){row.from=nodes.get(row.from);row.to=nodes.get(row.to);}
    if(m==='mind'&&key==='concepts'&&row.parent_ids)row.parent_ids=row.parent_ids.map(id=>nodes.get(id));
    if(m==='history')for(let record of [row,...(row.interpretations||[]),...(row.evidence_records||[])])if(record.sources)record.sources=record.sources.map(id=>maps.sources.get(id));
  }
  return patch;
}
function registeredMerge31(base,entry,m){return fileSpec09(m).merge(base,scopedPatch31(entry,base,m));}
function inspectImport22(m,published,local,patch,target,ready=true,working=false){
  let report={errors:[],warnings:[],changes:[],counts:{},dependencies:[],canApply:false};
  try{
    if(!ready)throw Error('저장소 준비 중 또는 준비 실패. 원본 보호를 위해 적용할 수 없어.');
    if(working)throw Error('다른 저장 작업이 진행 중이야. 완료 후 다시 검사해.');
    if(!patch)throw Error('JSON 파일을 선택해.');
    if((m==='mind'&&Array.isArray(patch.events))||(m==='history'&&patch.kind==='mindmap'))throw Error('현재 탭과 JSON 종류가 달라. HISTORY NEXUS/MIND MAP 탭을 확인해.');
    let mergeData=m==='mind'?mergeMind:merge,base=published;
    if(target!=='online'){let current=mergeData(published,local);if(current.errors.length)throw Error('현재 로컬 기반 데이터 충돌: '+current.errors.join(' / '));base=current.out;}
    report.dependencies=importDependencies22(base,patch,m);
    let result=mergeData(base,patch),own=result.errors.length?standaloneImport31(patch,m):null;
    if(own){report.isolated=true;report.counts=own.counts;report.warnings=[...new Set([...(own.warnings||[]),...result.errors.map(text=>'파일 간 차이 · 원본 분리 보관: '+text)])];report.changes=['독립 파일로 새 등록 · 선택한 파일의 제목·날짜·설명·관계 유형을 그대로 표시'];report.dependencies=[];report.canApply=true;return report;}
    report.counts=result.counts;report.warnings=[...new Set(result.warnings||[])];report.errors=[...new Set(result.errors||[])];
    if(report.dependencies.length){let ids=new Set(report.dependencies.map(item=>item.id)),cascades=new Set(report.dependencies.map(item=>'사건 필수항목 오류: '+item.id));for(let row of patch.relations)if(ids.has(row?.from)||ids.has(row?.to))cascades.add('관계 오류 '+row.id);report.errors=report.errors.filter(text=>!cascades.has(text));report.errors.unshift('기반 데이터 누락 '+ids.size+'개: '+[...ids].join(', ')+'\n보강 대상이 현재 '+(target==='online'?'온라인':'온라인+활성 로컬')+' 데이터에 없어. 해당 기반 JSON을 먼저 적용하거나, 실제 참조 자료로 필수 필드를 완성해.');}
    for(let key of m==='mind'?['concepts','relations']:['sources','events','relations']){let old=new Map((base[key]||[]).map(row=>[row.id,row]));for(let row of result.out[key]||[])if(!old.has(row.id))report.changes.push('추가: '+(row.title||row.id));else if(stable(old.get(row.id))!==stable(row))report.changes.push('보강: '+(row.title||row.id));}
    report.canApply=report.errors.length===0;
  }catch(error){report.errors=[error.message];}
  return report;
}
function importReportText22(report){
  let text=(report.canApply?'적용 가능':'적용 불가')+' · 오류 '+report.errors.length+'개 · 주의 '+report.warnings.length+'개\n';
  if(report.errors.length)text+='[저장을 막는 오류]\n'+report.errors.map((line,i)=>(i+1)+'. '+line).join('\n')+'\n';
  else text+=report.isolated?'파일 내부 검증 통과 · 기존 파일과 합치지 않고 별도 등록해. 기존 원본은 유지되며 목록에서 각각 선택할 수 있어.\n':'구조 검증 통과 · 주의사항만으로 저장을 차단하지 않아.\n';
  if(report.dependencies.length)text+='[필요한 기반 ID와 필드]\n'+report.dependencies.map(row=>row.id+': '+row.fields.join(', ')).join('\n')+'\n';
  if(report.warnings.length)text+='[주의 · 검토 필요]\n'+report.warnings.join('\n')+'\n';
  text+='[변경 개수]\n'+Object.entries(report.counts).map(([key,value])=>key+': '+value).join(' · ')+'\n[변경 항목]\n'+(report.changes.join('\n')||'변경 항목 없음');return text;
}
const EMPTY_R10={schema_version:1,kind:'rulers',rulers:[]};
function mergeRulers10(base,patch){
  assertSafeData08(patch);let out=structuredClone(base),errors=[],warnings=[],counts={rulers:0,enriched:0};
  if(!patch||patch.schema_version!==1||patch.kind!=='rulers'||!Array.isArray(patch.rulers))return {out,errors:['schema_version: 1, kind: rulers, rulers 배열이 필요해.'],warnings,counts};
  let by=new Map(out.rulers.map(row=>[row.id,row])),seen=new Set();
  for(let row of patch.rulers){
    if(!row||!validID(row.id)||seen.has(row.id)){errors.push('재위 ID 오류 또는 중복: '+row?.id);continue;}seen.add(row.id);let old=by.get(row.id);
    if(!old){let next=structuredClone(row);out.rulers.push(next);by.set(row.id,next);counts.rulers++;continue;}
    for(let [key,value] of Object.entries(row)){if(key==='id')continue;if(old[key]===undefined){old[key]=structuredClone(value);counts.enriched++;}
      else if(stable(old[key])!==stable(value)){if(key==='aliases'&&Array.isArray(value)&&Array.isArray(old[key])){old[key]=[...new Set([...old[key],...value])];counts.enriched++;}
        else if(['description','evidence','interpretations','evidence_records','notes','source'].includes(key)){if(keepVariant(old,row,key,value))counts.enriched++;}
        else errors.push(row.id+' '+key+' 충돌');}
    }
  }
  seen.clear();for(let row of out.rulers){if(!validID(row.id)||seen.has(row.id)||!['name','group','dynasty'].every(key=>typeof row[key]==='string'&&row[key].trim())||![row.start,row.end].every(year=>Number.isFinite(year)&&year!==0&&Math.abs(year)<=1000000000)||row.start>row.end||(row.aliases!==undefined&&(!Array.isArray(row.aliases)||row.aliases.some(alias=>typeof alias!=='string')))||(row.person_id!==undefined&&!validID(row.person_id)))errors.push('지도자 연표 필수항목/기간 오류: '+row.id);seen.add(row.id);}
  return {out,errors,warnings,counts};
}
function fileSpec09(m){return m==='rulers'?{empty:EMPTY_R10,node:'rulers',merge:mergeRulers10}:m==='mind'?{empty:EMPTY_M,node:'concepts',merge:mergeMind}:{empty:EMPTY_H,node:'events',merge};}
function fileName09(value){if(typeof value!=='string'||!value.trim()||value.trim().length>160||/[\x00-\x1f\x7f]/.test(value))throw Error('파일 이름은 공백이 아닌 1~160자로 입력해.');return value.trim();}
function filePatch09(value){assertSafeData08(value);let patch=structuredClone(value);delete patch.file_catalog;return patch;}
function singleRegisteredData23(entry,context,m){
  let spec=fileSpec09(m);if(!entry)return structuredClone(spec.empty);
  let patch=filePatch09(entry.patch),result=spec.merge(spec.empty,patch);
  let sources=new Set((patch.sources||[]).map(row=>row.id)),missingSource=m==='history'&&[...(patch.events||[]),...(patch.relations||[])].some(row=>[...(row.sources||[]),...[...(row.interpretations||[]),...(row.evidence_records||[])].flatMap(record=>record.sources||[])].some(id=>!sources.has(id)));
  if(!result.errors.length&&!missingSource)return patch;
  // Older registrations may be partial patches. Resolve only their required references.
  if(m==='rulers')throw Error(result.errors.join('\n'));
  return materializeFile09(typeof context==='function'?context():context,patch,m);
}
function allRegisteredData21(published,snapshot,m){
  let spec=fileSpec09(m),out=filePatch09(published),check=spec.merge(spec.empty,out);
  if(check.errors.length)throw Error('온라인 데이터 검증 실패: '+check.errors.slice(0,4).join(' / '));
  // Export originals, never the scoped compatibility IDs used inside registry aggregates.
  if(m!=='rulers'&&published.file_catalog){for(let key of m==='mind'?['concepts','relations']:['sources','events','relations'])out[key]=[];}
  let entries=[...(m!=='rulers'&&published.file_catalog?publicFiles09(published,m):[]),...(snapshot[m]||[])];
  for(let entry of entries){let result=spec.merge(out,filePatch09(entry.patch));if(result.errors.length)throw Error('전체 데이터 병합 실패: '+entry.name+' / '+result.errors.slice(0,4).join(' / ')+' — 수정 전·후 원본이 달라 한 JSON으로 합칠 수 없어. 원본별 다운로드나 데이터 백업으로 보관해.');out=result.out;}
  return filePatch09(out);
}
function conceptRulers15(concept,rulers){
  let explicit=Array.isArray(concept.ruler_ids)?concept.ruler_ids.filter(id=>typeof id==='string'):[];
  if(explicit.length){let ids=new Set(explicit);return rulers.filter(row=>ids.has(row.id));}
  let names=new Set([concept.title,...(Array.isArray(concept.aliases)?concept.aliases:[])].filter(name=>typeof name==='string'&&name.trim()).map(norm));
  return rulers.filter(row=>[row.name,...(Array.isArray(row.aliases)?row.aliases:[])].some(name=>typeof name==='string'&&name.trim()&&names.has(norm(name))));
}
function rulerGuideIndex15(online){return (online?rulerPublished10().rulers:RULERS).map(({id,name,aliases,group,dynasty,start,end,person_id})=>({id,name,aliases,group,dynasty,start,end,person_id}));}
function publicFiles09(data,m){
  if(data.file_catalog===undefined)return [{id:'legacy',name:'온라인 기본 데이터',patch:filePatch09(data)}];
  let catalog=data.file_catalog;assertSafeData08(catalog);
  if(!catalog||catalog.version!==1||!Array.isArray(catalog.files))throw Error('온라인 파일 목록 형식 오류. 원본 데이터는 유지돼.');
  let seen=new Set(),spec=fileSpec09(m);
  return catalog.files.map(entry=>{if(!entry||!validID(entry.id)||seen.has(entry.id)||!entry.patch||entry.patch.schema_version!==1||!Array.isArray(entry.patch[spec.node])||(m!=='rulers'&&!Array.isArray(entry.patch.relations))||(m==='rulers'&&entry.patch.kind!=='rulers')||(m==='mind'&&entry.patch.kind!=='mindmap')||(m==='history'&&!Array.isArray(entry.patch.sources))||(entry.isolated!==undefined&&(entry.isolated!==true||m==='rulers')))throw Error('온라인 파일 항목 오류. 원본 데이터는 유지돼.');seen.add(entry.id);return {id:entry.id,name:fileName09(entry.name),patch:filePatch09(entry.patch),...(entry.isolated?{isolated:true}:{})};});
}
function publishFile09(remote,patch,name,m,id){
  name=fileName09(name);patch=filePatch09(patch);let files=publicFiles09(remote,m),result=fileSpec09(m).merge(remote,patch);
  let duplicate=files.find(entry=>entry.name===name&&stable(entry.patch)===stable(patch));
  if(duplicate)return {out:structuredClone(remote),id:duplicate.id};
  let isolated=result.errors.length>0&&!!standaloneImport31(patch,m);
  if(result.errors.length&&!isolated)throw Error(result.errors.join('\n'));
  if(!validID(id)||files.some(entry=>entry.id===id))throw Error('파일 ID 충돌');
  let entry={id,name,patch,...(isolated?{isolated:true}:{})};if(isolated){result=registeredMerge31(remote,entry,m);if(result.errors.length)throw Error(result.errors.join('\n'));}files.push(entry);
  result.out.file_catalog={version:1,files};return {out:result.out,id:duplicate?.id||id};
}
function renamePublicFile09(remote,id,name,m){let files=publicFiles09(remote,m),entry=files.find(entry=>entry.id===id);if(!entry)throw Error('원격 파일 목록이 변경됐어. 다시 불러와.');entry.name=fileName09(name);let out=structuredClone(remote);out.file_catalog={version:1,files};return out;}
function renameLocalFile09(snapshot,m,id,name){let out=structuredClone(snapshot),entry=out[m].find(entry=>entry.id===id);if(!entry)throw Error('로컬 파일을 찾을 수 없어.');entry.name=fileName09(name);return out;}
function rebuildPublicFiles10(files,m){let spec=fileSpec09(m),out=structuredClone(spec.empty);for(let entry of files){let result=registeredMerge31(out,entry,m);if(result.errors.length)throw Error(entry.name+': '+result.errors.slice(0,5).join(' / '));out=result.out;}return out;}
function deletePublicFile10(remote,id,m){
  let files=publicFiles09(remote,m);if(!files.some(entry=>entry.id===id))throw Error('원격 파일 목록이 변경됐어. 다시 불러와.');
  let rebuilt=rebuildPublicFiles10(files,m),keys=m==='rulers'?['rulers']:m==='mind'?['concepts','relations']:['sources','events','relations'];
  if(keys.some(key=>stable(rebuilt[key])!==stable(remote[key])))throw Error('온라인 통합 데이터와 파일 원본 목록이 달라 삭제를 차단했어. 원본 JSON을 먼저 다운로드해.');
  let kept=files.filter(entry=>entry.id!==id),next;try{next=rebuildPublicFiles10(kept,m);}catch(error){throw Error('삭제하면 다른 JSON의 연결 또는 필수 정보가 없어져: '+error.message);}
  return {...structuredClone(remote),...next,file_catalog:{version:1,files:kept}};
}
function deleteLocalFile10(snapshot,m,id){let next=structuredClone(snapshot);if(!next[m].some(entry=>entry.id===id))throw Error('로컬 파일을 찾을 수 없어.');next[m]=next[m].filter(entry=>entry.id!==id);return next;}
function validateLocalAgainst10(published,snapshot,m){let out=structuredClone(published);for(let entry of snapshot[m]||[]){let result=registeredMerge31(out,entry,m);if(result.errors.length)throw Error('이 브라우저의 로컬 파일에 필요한 온라인 데이터야: '+entry.name+' / '+result.errors.slice(0,4).join(' / '));out=result.out;}return true;}
function checkRulerShelf10(snapshot,published){
  if(snapshot.rulers===undefined)return;
  if(!Array.isArray(snapshot.rulers))throw Error('지도자 연표 로컬 파일 목록 오류');let seen=new Set(),out=structuredClone(published);
  for(let entry of snapshot.rulers){if(!entry||!validID(entry.id)||seen.has(entry.id)||typeof entry.active!=='boolean')throw Error('지도자 연표 파일 항목 오류');fileName09(entry.name);seen.add(entry.id);let single=mergeRulers10(EMPTY_R10,entry.patch);if(single.errors.length)throw Error(entry.name+': '+single.errors.join(' / '));if(entry.active){let result=mergeRulers10(out,entry.patch);if(result.errors.length)throw Error(entry.name+': '+result.errors.join(' / '));out=result.out;}}
}
function materializeFile09(context,input,m){
  let spec=fileSpec09(m),patch=filePatch09(input),node=spec.node;
  if(patch.schema_version!==1||!Array.isArray(patch[node])||!Array.isArray(patch.relations)||(m==='mind'&&patch.kind!=='mindmap')||(m==='history'&&!Array.isArray(patch.sources)))throw Error('선택 파일의 JSON 형식 오류');
  for(let key of [node,'relations',...(m==='history'?['sources']:[])]){let seen=new Set();for(let row of patch[key]){if(!row||!validID(row.id)||seen.has(row.id))throw Error('선택 파일의 ID 오류 또는 중복');seen.add(row.id);}}
  let known=new Map(context[node].map(row=>[row.id,row])),own=new Map(patch[node].map(row=>[row.id,row])),needed=new Set(own.keys());
  let existingRelations=new Map(context.relations.map(row=>[row.id,row]));
  patch.relations=patch.relations.map(row=>{let complete=['from','to','type','description'].every(key=>row[key]!==undefined);return complete?row:{...structuredClone(existingRelations.get(row.id)||{}),...row};});
  for(let relation of patch.relations){needed.add(relation.from);needed.add(relation.to);}
  if(m==='mind'){let queue=[...needed];for(let i=0;i<queue.length;i++){let row=own.get(queue[i])||known.get(queue[i]);for(let parent of row?.parent_ids||[])if(!needed.has(parent)){needed.add(parent);queue.push(parent);}}}
  patch[node]=[...needed].map(id=>{let row=own.get(id),complete=row&&['title','description',...(m==='history'?['start_year','region','importance']:[])].every(key=>row[key]!==undefined);if(complete)return row;let existing=known.get(id);if(!existing)throw Error('선택 파일의 연결에 필요한 항목이 없어: '+id);return {...structuredClone(existing),...(row||{})};});
  if(m==='history'){
    let sources=new Map(context.sources.map(row=>[row.id,row])),ownSources=new Map(patch.sources.map(row=>[row.id,row])),sourceIDs=new Set(ownSources.keys());
    for(let row of [...patch[node],...patch.relations]){for(let id of row.sources||[])sourceIDs.add(id);for(let variant of [...(row.interpretations||[]),...(row.evidence_records||[])])for(let id of variant.sources||[])sourceIDs.add(id);}
    patch.sources=[...sourceIDs].map(id=>{let own=ownSources.get(id),base=sources.get(id);if(!own&&!base)throw Error('선택 파일의 출처를 찾을 수 없어: '+id);return own?.title?own:{...structuredClone(base||{}),...(own||{})};});
  }
  let result=spec.merge(spec.empty,patch);if(result.errors.length)throw Error(result.errors.join('\n'));return result.out;
}

// Shared upload pipeline: local writes are atomic; a network write is an independent second phase.
async function githubRequest17(c,m,method,body){
  let path=m==='rulers'?'rulers.json':m==='mind'?'mindmap.json':'database.json';
  let url=`https://api.github.com/repos/${c.repo}/contents/data/${path}`;
  if(method==='GET')url+='?ref='+encodeURIComponent(c.branch)+'&_nexus='+encodeURIComponent(crypto.randomUUID());
  let response=await fetch(url,{method,cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:method==='GET'?'application/vnd.github.object+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),json=await response.json();
  if(!response.ok){let error=Error(response.status===409?'GitHub의 파일이 다른 저장 작업으로 변경됐어. 최신 데이터를 다시 확인한 뒤 재시도해.':'GitHub '+response.status+': '+(json.message||'요청 실패'));error.status=response.status;throw error;}
  if(method==='GET'&&(!json.content||json.encoding==='none')){
    if(!/^[a-f0-9]{40}$/.test(json.sha||''))throw Error('GitHub 파일의 버전 정보를 읽을 수 없어. 원본은 유지돼.');
    let raw=await fetch(`https://api.github.com/repos/${c.repo}/git/blobs/${json.sha}`,{cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:'application/vnd.github.raw+json','X-GitHub-Api-Version':'2022-11-28'}});
    if(!raw.ok){let failure=await raw.json(),error=Error('GitHub '+raw.status+': '+(failure.message||'큰 JSON 읽기 실패'));error.status=raw.status;throw error;}
    json={...json,encoding:'base64',content:encode(await raw.text())};
  }
  return json;
}
async function deleteRemoteFile17(c,m,entry){
  for(let attempt=0;attempt<3;attempt++){
    let json=m==='rulers'?await remoteRulers10(c,'GET'):await remote06(c,m,'GET'),remote=m==='rulers'?rulerRemoteData10(json):validatedRemote(json,m),current=publicFiles09(remote,m).find(file=>file.id===entry.id);
    if(!current)return remote;
    if(stable(current.patch)!==stable(entry.patch)||current.isolated!==entry.isolated)throw Error('선택한 JSON 원본이 다른 저장 작업으로 변경됐어. 목록을 다시 불러와 확인한 뒤 삭제해.');
    let out=deletePublicFile10(remote,entry.id,m);
    if(m==='rulers')checkRulerShelf10(shelf,out);else validateLocalAgainst10(out,shelf,m);
    out.revision=new Date().toISOString();
    let body={message:'Nexus: delete selected '+m+' JSON registration',content:encode(JSON.stringify(out,null,2)),sha:json.sha,branch:c.branch};
    try{if(m==='rulers')await remoteRulers10(c,'PUT',body);else await remote06(c,m,'PUT',body);return out;}
    catch(error){if(error.status!==409){error.putAttempted17=true;throw error;}if(attempt===2)throw error;}
  }
}
function normalizeGitConfig16(value){
  let repo=String(value.repo||'').trim(),branch=String(value.branch||'').trim()||'main',token=String(value.token||'').trim();
  if(/^https:\/\//i.test(repo)){let url;try{url=new URL(repo);}catch{throw Error('GitHub 저장소 주소 형식을 확인해.');}if(url.hostname!=='github.com'||url.username||url.password||url.search||url.hash)throw Error('https://github.com/소유자/저장소 주소를 입력해.');repo=url.pathname;}
  repo=repo.replace(/^\/+|\/+$/g,'').replace(/\.git$/i,'');if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw Error('GitHub 관리자 설정에서 소유자/저장소를 입력해. 예: narpheus-cpu/history-nexus');
  if(/[\x00-\x20~^:?*\[\\]/.test(branch)||branch.includes('..')||branch.startsWith('/')||branch.endsWith('/')||branch.endsWith('.'))throw Error('GitHub 브랜치 이름을 확인해.');
  return {repo,branch,token};
}
function currentGitConfig16(requireToken=false){
  let next=normalizeGitConfig16({repo:$('repo').value,branch:$('branch').value,token:$('token').value});
  config=next;$('repo').value=next.repo;$('branch').value=next.branch;
  try{localStorage.setItem('nexus-repo',JSON.stringify({repo:next.repo,branch:next.branch}));}catch{}
  if(requireToken&&!next.token)throw Error('PAT가 없어. 설정 → GitHub 관리자 설정에서 PAT를 입력해. 새로고침·새 탭에서는 보안상 다시 입력해야 해.');
  return {...next};
}
function localUploadDraft16(snapshot,m,patch,name,active,id){
  let next=structuredClone(snapshot),entries=next[m]||[],duplicate=entries.find(entry=>entry.name===name&&(stable(entry.patch)===stable(patch)||(m==='mind'&&(next.mind_layout_originals_v1||[]).some(old=>old.id===entry.id&&stable(old.patch)===stable(patch)))));
  if(duplicate)return {next,id:duplicate.id,changed:false};
  let isolated=false;if(['history','mind'].includes(m)){let p=parts(m),current=p.merge(p.pub,collect07(snapshot,m,true));if(current.errors.length)throw Error(current.errors.join('\n'));isolated=p.merge(current.out,patch).errors.length>0&&!!standaloneImport31(patch,m);}
  next[m]=entries;entries.push({id,name,active,patch:structuredClone(patch),...(isolated?{isolated:true}:{})});return {next,id,changed:true};
}
async function saveUpload16(m,input,name,target,active=true){
  let result={localSaved:false,remoteSaved:false,putAttempted:false,localId:null,remoteId:null,error:null};
  if(busy){result.error='다른 저장을 처리 중이야. 완료 후 다시 시도해.';return result;}
  if(!['local','online','both'].includes(target)){result.error='저장 위치를 확인해.';return result;}
  if(!shelfReady08){result.error='로컬 저장소 준비 실패 또는 초기화 중이야. 원본 보호를 위해 저장을 차단했어.';return result;}
  let patch;try{patch=filePatch09(input);name=fileName09(name);}catch(error){result.error=error.message;return result;}
  if(m!=='rulers'&&target!=='online'){let p=parts(m),report=inspectImport22(m,p.pub,p.loc,patch,target,true,false);if(!report.canApply){result.error=importReportText22(report);return result;}}
  if(target!=='local'&&!confirm(name+' 파일을 '+(target==='both'?'이 브라우저와 GitHub에 함께 저장할까?':'GitHub에 저장할까?')+' 공개 저장소라면 누구나 볼 수 있어. 선택한 JSON만 전송해.'))return {...result,cancelled:true};
  busy=true;
  try{
    if(target!=='online'){
      let draft=localUploadDraft16(shelf,m,patch,name,active,crypto.randomUUID());checkShelf07(draft.next);
      if(draft.changed)await applyShelf07(draft.next);result.localSaved=true;result.localId=draft.id;
    }
    if(target!=='local'){
      let c=cfg(),id=crypto.randomUUID();
      for(let attempt=0;attempt<3;attempt++){
        let json=m==='rulers'?await remoteRulers10(c,'GET'):await remote06(c,m,'GET'),remote=m==='rulers'?rulerRemoteData10(json):validatedRemote(json,m);
        if(m!=='rulers'){let report=inspectImport22(m,remote,fileSpec09(m).empty,patch,'online',true,false);if(!report.canApply)throw Error(importReportText22(report));}
        let publication=publishFile09(remote,patch,name,m,id);
        if(m==='rulers')checkRulerShelf10(shelf,publication.out);else validateLocalAgainst10(publication.out,shelf,m);
        if(stable(publication.out)!==stable(remote)){
          publication.out.revision=new Date().toISOString();result.putAttempted=true;
          let body={message:'Nexus: publish selected '+m+' JSON',content:encode(JSON.stringify(publication.out,null,2)),sha:json.sha,branch:c.branch};
          try{if(m==='rulers')await remoteRulers10(c,'PUT',body);else await remote06(c,m,'PUT',body);}
          catch(error){if(error.status!==409)throw error;result.putAttempted=false;if(attempt<2)continue;throw error;}
        }
        result.remoteSaved=true;result.remoteId=publication.id;
        if(m==='rulers')publishedRulers10=publication.out;else if(m==='mind'){publishedM=publication.out;localM=collect07(shelf,'mind');}else{publishedH=publication.out;localH=collect07(shelf,'history');}
        break;
      }
    }
  }catch(error){result.error=error.message;}
  finally{busy=false;}
  return result;
}
function uploadMessage16(result,target){
  if(result.cancelled)return '저장을 취소했어. 원본은 유지돼.';
  let saved=[...(result.localSaved?['로컬 저장 완료']:[]),...(result.remoteSaved?['GitHub 저장 완료']:[])];
  if(result.error){let remote=result.remoteSaved?'현재 화면 갱신 확인 필요':result.putAttempted?'GitHub 저장 완료 여부 확인 필요':'GitHub 저장 미완료';return (saved.length?saved.join(' · ')+'\n'+(target!=='local'?remote+' · ':''):'저장 실패 · 원본 유지: ')+result.error+(result.putAttempted&&!result.remoteSaved?'\n통신이 끊겼을 수 있어. GitHub 상태를 확인한 뒤 재시도해.':'')+(result.localSaved?'\n저장된 로컬 파일은 그대로 유지돼.':'');}
  return saved.join(' · ')+(target==='local'?'\nGitHub에는 전송하지 않았어.':'\n선택한 파일만 전송했어. 다른 기기에는 Pages 배포 후 반영돼.');
}

// UI integration. Metadata never reads or publishes other browser-local files.
let fileView09=readStore('nexus-file-view-v1',{history:null,mind:null}),renameTarget09=null,renameBusy09=false;
let managedFile10={history:null,mind:null};
const RULER_SAMPLE10={schema_version:1,kind:'rulers',sample:true,notes:'기존 기능 검증용 일부 재위 정보. 전수 자료가 아니며 별도 역사적 정확성 검증은 하지 않았음.',rulers:structuredClone(RULERS)};
let publishedRulers10=null,rulerStage10=null,rulerStageName10='',rulerGeneration10=0,managedRuler10=null;
if(!fileView09||typeof fileView09!=='object'||Array.isArray(fileView09))fileView09={history:null,mind:null};
const originalDataFor09=dataFor,originalRefresh09=refreshActive,originalSwitch09=switchMode,originalShelfRender09=renderShelf07;
function fileEntries09(m){return [...publicFiles09(parts(m).pub,m).map(entry=>({...entry,location:'online',key:'online:'+entry.id})),...shelf[m].map(entry=>({...entry,location:'local',key:'local:'+entry.id}))];}
function selectedEntry09(m){return fileEntries09(m).find(entry=>entry.key===fileView09[m]);}
function fileContext09(entry,m){if(entry.location==='online')return parts(m).pub;let p=parts(m),result=p.merge(p.pub,collect07(shelf,m,true));if(result.errors.length)throw Error(result.errors.join('\n'));return result.out;}
dataFor=function(scope,m=mode){let entries=fileEntries09(m),entry=entries.find(row=>row.key===scope)||selectedEntry09(m)||entries[0],out=singleRegisteredData23(entry,()=>fileContext09(entry,m),m);if(m==='history'&&entry?.key===fileView09.history&&typeof rememberHistoryLinks36==='function')rememberHistoryLinks36(out);return out;};
function scopeElement09(m){return $(m==='mind'?'mindScope':'dataScope');}
function syncFileUI09(restore=false){
  for(let m of ['history','mind']){
    let select=scopeElement09(m),entry;
    try{let entries=fileEntries09(m);entry=selectedEntry09(m)||entries[0];fileView09[m]=entry?.key||null;}catch(error){$('filePickerStatus').textContent=error.message;}
    select.replaceChildren(new Option(entry?'파일: '+entry.name:'선택 파일 없음','file'));select.value='file';
  }
  writeStore('nexus-file-view-v1',fileView09);
  let picker=$('jsonViewSelect'),entries=[];
  try{entries=fileEntries09(mode);}catch(error){$('filePickerStatus').textContent=error.message;}
  picker.replaceChildren();
  for(let location of ['online','local']){
    let group=html('optgroup');group.label=location==='online'?'GitHub 온라인 JSON':'이 브라우저의 로컬 JSON';
    for(let entry of entries.filter(entry=>entry.location===location))group.append(new Option(entry.name,entry.key));
    if(group.children.length)picker.append(group);
  }
  if(!entries.length)picker.append(new Option('등록된 JSON 없음',''));
  picker.value=fileView09[mode]||'';picker.disabled=!entries.length;
  let timeline=$('timelineScope'),previous=timeline.value;timeline.replaceChildren(new Option('현재 선택 JSON','current'),...fileEntries09('history').map(entry=>new Option(entry.name,entry.key)));timeline.value=[...timeline.options].some(option=>option.value===previous)?previous:'current';
  $('searchForm').classList.toggle('hidden',mode!=='history');$('mindSearchForm10').classList.toggle('hidden',mode!=='mind');
  $('timelineBtn').classList.remove('hidden');
}
function refreshFileView09(){let focused=refreshActive();if(!focused){if(mode==='mind')mindFit();else fit();}}
refreshActive=function(){refreshRulers10();syncFileUI09();originalRefresh09();let focused=finishInitialFocus36(mode);if($('settingsDialog').open){renderFiles09();renderRulerManagement10();}return focused;};
function renderConceptRulers15(concept){
  let body=$('mindBody');body.querySelector('.concept-rulers15')?.remove();let matches=conceptRulers15(concept,RULERS),explicit=Array.isArray(concept.ruler_ids)&&concept.ruler_ids.length;
  if(!matches.length&&!explicit)return;
  let section=html('section',undefined,'concept-rulers15');section.append(html('h3','지도자 연표'));
  section.append(html('p',explicit?'JSON의 지도자 ID로 연결한 재위 구간이야.':'이름·별칭이 일치하는 재위 구간이야. 동명이인은 국가·왕조·기간을 확인해 선택해.','muted'));
  for(let ruler of matches){let label=[ruler.name+(ruler.epithet?' ('+ruler.epithet+')':''),ruler.group,ruler.dynasty,ruler.start+'–'+ruler.end].filter(Boolean).join(' · '),button=html('button',label,'mind-action');button.dataset.rulerId=ruler.id;button.onclick=()=>openRuler(ruler);section.append(button);}
  if(!matches.length)section.append(html('p','연결된 지도자 ID가 현재 사용 중인 공통 연표에 없어. 지도자 연표 데이터 관리를 확인해.','muted'));
  let description=[...body.querySelectorAll('h3')].find(node=>node.textContent==='개념 설명');if(description?.nextElementSibling)description.nextElementSibling.after(section);else body.append(section);
}
const showMindWithoutRulers15=showMind;showMind=function(id){showMindWithoutRulers15(id);let concept=mindData.concepts.find(row=>row.id===id);if(concept)renderConceptRulers15(concept);};
switchMode=function(m){if(m!==mode&&typeof saveCurrentView36==='function')saveCurrentView36();originalSwitch09(m);if(m==='history'&&typeof hasSeenView36==='function'&&!hasSeenView36(m)){installHistory();finishInitialFocus36(m);}syncFileUI09();if($('settingsDialog').open)renderFiles09();};
function selectFile09(key,m=mode){
  if(typeof saveCurrentView36==='function')saveCurrentView36();
  if(key){let entry=fileEntries09(m).find(entry=>entry.key===key);if(!entry)throw Error('파일을 찾을 수 없어.');singleRegisteredData23(entry,()=>fileContext09(entry,m),m);}
  fileView09[m]=key;managedFile10[m]=key;writeStore('nexus-file-view-v1',fileView09);syncFileUI09();scopeElement09(m).value='file';if(m===mode)refreshFileView09();
}
function applyScope10(scope,m=mode){
  if(scope.startsWith('online:')||scope.startsWith('local:')){selectFile09(scope,m);return;}
  throw Error('표시할 JSON 파일 하나를 선택해.');
}
function managedEntry10(){return fileEntries09(mode).find(entry=>entry.key===managedFile10[mode]);}
function updateActions10(){
  let entry;try{entry=managedEntry10();}catch{}
  for(let id of ['jsonDownload10','jsonRename10','jsonDelete10'])$(id).disabled=!entry;
  if(entry&&!shelfReady08)$('jsonDelete10').disabled=true;
}
function openRename09(entry,m){
  if(renameBusy09)return;renameTarget09={id:entry.id,location:entry.location,m};$('fileNameInput').value=entry.name;
  $('fileNameStatus').textContent=entry.location==='online'?'온라인 JSON의 표시 이름을 GitHub에 저장해. GitHub 관리자 설정의 PAT가 필요해.':'이 브라우저의 JSON 표시 이름을 변경해. PC의 원본 파일명은 그대로 유지돼.';
  $('fileNameSave').textContent=entry.location==='online'?'GitHub에 이름 저장':'이름 저장';$('fileNameDialog').showModal();$('fileNameInput').focus();
}
function renderFiles09(){
  let root=$('filePickerList');root.replaceChildren();$('jsonMode10').textContent=mode==='mind'?'MIND MAP JSON':'HISTORY NEXUS JSON';
  let entries=fileEntries09(mode);
  if(!entries.some(entry=>entry.key===managedFile10[mode]))managedFile10[mode]=entries.find(entry=>entry.key===fileView09[mode])?.key||entries[0]?.key||null;
  for(let location of ['online','local']){
    root.append(html('h3',location==='online'?'GitHub 온라인 JSON':'이 브라우저의 로컬 JSON'));
    let list=entries.filter(entry=>entry.location===location);
    if(!list.length)root.append(html('p','등록된 JSON 없음','muted'));
    for(let entry of list){
      let row=html('label',undefined,'file-choice-row'+(entry.key===managedFile10[mode]?' chosen':'')),radio=html('input'),label=html('div',undefined,'file-choice-label');
      radio.type='radio';radio.name='managed-json';radio.value=entry.key;radio.checked=entry.key===managedFile10[mode];radio.setAttribute('aria-label',entry.name+' 관리');
      label.append(html('strong',entry.name),html('small',dataCount07(entry.patch,mode)+(entry.key===fileView09[mode]?' · 화면에 표시 중':'')));
      radio.onchange=()=>{managedFile10[mode]=entry.key;renderFiles09();};row.append(radio,label);root.append(row);
    }
  }
  $('fileCatalogNote10').textContent=parts().pub.file_catalog===undefined?'이전 온라인 업로드는 통합 저장되어 온라인 기본 데이터로 표시해. 앞으로 올리는 JSON부터 이름과 원본을 기록해.':'';
  updateActions10();
}
function showSettingsTab10(tab){
  for(let name of ['json','rulers','github']){let button=$(name+'SettingsTab10');if(!button)continue;let active=name===tab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;button.classList.toggle('active',active);$(name+'SettingsPanel10').classList.toggle('hidden',!active);}
}
function openSettings10(tab='json'){
  try{syncFileUI09();renderFiles09();renderRulerManagement10();}catch(error){$('filePickerStatus').textContent=error.message;}
  showSettingsTab10(tab);if(!$('settingsDialog').open)$('settingsDialog').showModal();
}
function backupLocal10(){if(!shelfReady08){$('backupStatus10').textContent='로컬 데이터를 확인할 수 없어 빈 백업 생성을 차단했어.';return;}download('nexus-local-backup.json',shelf);$('backupStatus10').textContent='HISTORY NEXUS·MIND MAP·지도자 연표의 로컬 데이터 전체 백업 다운로드를 시작했어.';}
async function deleteManagedFile10(){
  let entry=managedEntry10(),m=mode;if(!entry)return;
  if(!shelfReady08){$('filePickerStatus').textContent='로컬 저장소 준비 후 삭제할 수 있어.';return;}
  if(entry.location==='online'&&busy){$('filePickerStatus').textContent='GitHub 저장이 진행 중이야.';return;}
  let question=entry.location==='online'?entry.name+' 온라인 JSON을 GitHub에서 삭제할까? 다른 기기에도 반영돼. Git 커밋 이력에는 남아.':entry.name+' 로컬 JSON을 삭제할까? 복구하려면 다운로드 또는 데이터 백업이 필요해.';
  if(!confirm(question))return;
  let ownsRemote=false;$('jsonDelete10').disabled=true;
  try{
    if(entry.location==='local'){
      let next=deleteLocalFile10(shelf,m,entry.id);checkShelf07(next);await applyShelf07(next);
    }else{
      busy=true;ownsRemote=true;let out=await deleteRemoteFile17(cfg(),m,entry);
      if(m==='mind')publishedM=out;else publishedH=out;
      try{localH=collect07(shelf,'history');localM=collect07(shelf,'mind');}catch(error){storeWarning='로컬 원본 유지: '+error.message;}
    }
    if(fileView09[m]===entry.key){fileView09[m]=null;scopeElement09(m).value='file';writeStore('nexus-file-view-v1',fileView09);}
    managedFile10[m]=null;refreshActive();renderFiles09();$('filePickerStatus').textContent=entry.name+' JSON 등록을 삭제했어.';
  }catch(error){$('filePickerStatus').textContent=(error.putAttempted17?'GitHub 삭제 완료 여부 확인 필요: ':'삭제 실패 · 원본 유지: ')+error.message;}
  finally{if(ownsRemote)busy=false;updateActions10();}
}
function setupFileUI09(){
  let style=html('style');style.textContent=`
  header{display:grid!important;grid-template-areas:"tabs data search tools";grid-template-columns:auto minmax(180px,280px) minmax(120px,1fr) auto;gap:12px;height:auto!important;min-height:74px;padding:10px 14px}
  header>.app-tabs{grid-area:tabs} .header-data10{grid-area:data;min-width:0;display:flex;flex-direction:column;gap:3px;font-size:12px;color:#64748b} .header-data10 select{width:100%;min-width:0;font-size:14px;padding:8px;border:1px solid #dce3ed;border-radius:10px;background:white;color:#142033}
  .header-search10{grid-area:search;min-width:0}.header-search10 .search{width:100%;margin:0}.header-tools10{grid-area:tools;display:flex;gap:6px;align-items:center}.header-tools10 button{padding:9px 12px}.legacy-scope10{display:none!important}
  #settingsDialog{width:min(860px,calc(100vw - 24px));max-width:860px}.settings-tabs10{display:flex;gap:6px;border-bottom:1px solid #dce3ed;margin:20px 0 16px}.settings-tab10{border:0;border-radius:8px 8px 0 0;padding:11px 14px;background:#edf1f6;color:#52647e}.settings-tab10.active{background:#142033;color:white;border-bottom:3px solid #e65a08}
  #rulerDialog{overflow:hidden}#rulerDialog .modal-inner{max-height:calc(88dvh - 2px);box-sizing:border-box;overflow:auto}#rulerDialog .close{position:sticky;top:0;z-index:3;background:white;box-shadow:0 2px 8px #14203318}
  .backup-callout10{padding:16px;border:2px solid #e65a08;border-radius:14px;background:#fff5eb;display:flex;align-items:center;gap:16px;flex-wrap:wrap}.backup-callout10 .backup-copy10{flex:1;min-width:200px}.backup-callout10 h3{font-size:20px;margin:0 0 5px}.backup-callout10 p{margin:0;font-size:13px;line-height:1.5}.backup-buttons10{display:flex;gap:8px;flex-wrap:wrap}#backupLocal{background:#d94c00;color:#fff;border:0;padding:13px 20px;font-size:16px;font-weight:900;box-shadow:0 3px 8px #d94c0026}#backupStatus10{margin:8px 0 0;font-size:13px}
  .json-actions10{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0}.json-actions10 button{padding:9px 15px}#jsonDelete10{color:#ad2424;border-color:#e4bcbc}.file-choice-row{display:flex;align-items:center;gap:12px;border:1px solid #dce3ed;border-radius:11px;padding:12px;margin:8px 0;cursor:pointer}.file-choice-row.chosen{border-color:#e65a08;background:#fff7f1}.file-choice-row input{accent-color:#e65a08;flex:none}.file-choice-label{min-width:0;overflow-wrap:anywhere}.file-choice-label strong,.file-choice-label small{display:block}.file-choice-label small{color:#64748b;margin-top:4px}.file-picker-note{font-size:13px;line-height:1.6}#jsonMode10{font-size:14px;font-weight:800;color:#52647e}
  @media(max-width:760px){header{grid-template-areas:"tabs tools" "data data" "search search";grid-template-columns:minmax(0,1fr) auto;gap:7px;padding:8px!important}header>.app-tabs{width:auto;order:initial}.app-tab{font-size:12px;padding:6px 7px}.header-tools10 button{font-size:11px;padding:7px}.header-data10 select{font-size:14px}.header-search10{height:39px}.header-search10 .search{height:39px}.settings-tab10{font-size:14px;flex:1;padding:10px 5px}.backup-callout10{gap:10px;padding:12px}.backup-buttons10{width:100%}#backupLocal{flex:1;font-size:15px;padding:12px}.json-actions10{gap:5px}.json-actions10 button{flex:1;padding:9px 6px;font-size:13px}}
  `;document.head.append(style);
  let header=document.querySelector('header'),dataLabel=html('div',undefined,'header-data10'),picker=html('select');picker.id='jsonViewSelect';picker.setAttribute('aria-label','JSON 데이터 선택');dataLabel.style.justifyContent='center';dataLabel.append(picker);
  let searchSlot=html('div',undefined,'header-search10'),mindForm=html('form',undefined,'search hidden');mindForm.id='mindSearchForm10';
  searchSlot.append($('searchForm'),mindForm);$('mindSearch').setAttribute('aria-label','개념 검색');$('mindSearch').placeholder='개념 검색';$('mindSearch').onkeydown=null;$('mindFind').type='button';$('mindFind').textContent='검색';mindForm.append($('mindSearch'),$('mindFind'));mindForm.onsubmit=event=>{event.preventDefault();$('mindFind').click();};
  let tools=html('div',undefined,'header-tools10'),timelineButton=$('timelineBtn'),settingsButton=$('settingsBtn'),rulerButton=html('button','지도자 연표');rulerButton.id='rulerTimeline15';rulerButton.type='button';rulerButton.title='HISTORY NEXUS·MIND MAP 공통 지도자 재위 연표';rulerButton.onclick=openRulerTimeline15;tools.append(timelineButton,rulerButton,settingsButton);settingsButton.setAttribute('aria-label','설정');timelineButton.title='HISTORY NEXUS 사건 연표 생성';
  header.append(dataLabel,searchSlot,tools);for(let m of ['history','mind'])scopeElement09(m).classList.add('legacy-scope10');
  picker.onchange=async()=>{let key=picker.value,m=mode,label=picker.selectedOptions[0]?.textContent||'선택한 JSON';try{await openSelectedFile35(key,m,label);}catch(error){toast(error.message);syncFileUI09();}};
  let dialog=$('settingsDialog'),inner=dialog.querySelector('.modal-inner'),close=inner.querySelector('[data-close]'),heading=inner.querySelector('h2'),old=[...inner.childNodes].filter(node=>node!==close&&node!==heading);
  heading.textContent='설정';let jsonPanel=html('section'),githubPanel=html('section');jsonPanel.id='jsonSettingsPanel10';githubPanel.id='githubSettingsPanel10';githubPanel.append(html('h3','GitHub 관리자 설정'),...old);
  let tabs=html('div',undefined,'settings-tabs10');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','설정 항목');
  for(let name of ['json','github']){let tab=html('button',name==='json'?'JSON 데이터 관리':'GitHub 관리자 설정','settings-tab10');tab.id=name+'SettingsTab10';tab.type='button';tab.setAttribute('role','tab');tab.setAttribute('aria-controls',name+'SettingsPanel10');tab.onclick=()=>showSettingsTab10(name);tabs.append(tab);$(name==='json'?'jsonSettingsPanel10':'githubSettingsPanel10');let panel=name==='json'?jsonPanel:githubPanel;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);tab.onkeydown=event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();let next=event.key==='Home'?'json':event.key==='End'?'github':name==='json'?'github':'json';showSettingsTab10(next);$(next+'SettingsTab10').focus();}};}
  let backup=html('div',undefined,'backup-callout10'),backupCopy=html('div',undefined,'backup-copy10'),backupButtons=html('div',undefined,'backup-buttons10'),backupStatus=html('p');backupStatus.id='backupStatus10';backupStatus.setAttribute('role','status');backupCopy.append(html('h3','데이터 백업'),html('p','HISTORY NEXUS와 MIND MAP의 로컬 JSON 전체를 함께 저장해. 온라인 JSON은 아래 다운로드로 보관할 수 있어.'));
  backupCopy.lastElementChild.textContent='HISTORY NEXUS·MIND MAP·지도자 연표의 로컬 데이터를 함께 저장해. 온라인 JSON은 각 다운로드로 보관할 수 있어.';$('backupLocal').textContent='데이터 백업';$('backupLocal').title='역사·마인드맵·지도자 연표의 로컬 데이터 전체 백업';$('backupLocal').onclick=backupLocal10;backupButtons.append($('backupLocal'),$('restoreLocal'),$('restoreFile'));backup.append(backupCopy,backupButtons);
  let modeLabel=html('p');modeLabel.id='jsonMode10';let description=html('p','관리할 JSON을 아래에서 선택해. 화면에 표시할 JSON은 상단 펼침 목록에서 고를 수 있어.','file-picker-note'),actions=html('div',undefined,'json-actions10');
  let downloadButton=html('button','다운로드'),renameButton=html('button','이름변경'),deleteButton=html('button','삭제');downloadButton.id='jsonDownload10';renameButton.id='jsonRename10';deleteButton.id='jsonDelete10';
  actions.append($('uploadBtn'),downloadButton,renameButton,deleteButton);let list=html('div'),status=html('p'),note=html('p');list.id='filePickerList';status.id='filePickerStatus';status.className='notice';status.setAttribute('role','status');note.id='fileCatalogNote10';note.className='file-picker-note muted';
  let guides=html('div',undefined,'json-actions10'),sample=html('button','샘플 다운로드'),prompt=html('button','생성용 프롬프트');guides.id='jsonGuides14';sample.id='jsonSample14';prompt.id='jsonPrompt14';sample.type=prompt.type='button';sample.onclick=()=>$('templateBtn').click();prompt.onclick=()=>$('promptJsonBtn').click();guides.append(sample,prompt);
  jsonPanel.append(modeLabel,description,actions,guides,list,status,note);
  inner.replaceChildren(close,heading,backup,backupStatus,tabs,jsonPanel,githubPanel);$('settingsBtn').onclick=()=>openSettings10();
  downloadButton.onclick=()=>{try{let entry=managedEntry10();if(!entry)throw Error('다운로드할 JSON을 선택해.');download(/\.json$/i.test(entry.name)?entry.name:entry.name+'.json',entry.patch);status.textContent=entry.name+' 다운로드를 시작했어.';}catch(error){status.textContent=error.message;}};
  renameButton.onclick=()=>{try{let entry=managedEntry10();if(entry)openRename09(entry,mode);}catch(error){status.textContent=error.message;}};deleteButton.onclick=deleteManagedFile10;
  const restoreBase=$('restoreFile').onchange;$('restoreFile').onchange=async event=>{await restoreBase(event);backupStatus.textContent=$('datasetStatus').textContent;syncFileUI09();renderFiles09();};
  let renameDialog=html('dialog',undefined,'modal');renameDialog.id='fileNameDialog';let renameInner=html('div',undefined,'modal-inner'),renameClose=html('button','닫기','close'),label=html('label','파일 표시 이름','field'),input=html('input'),save=html('button','이름 저장','primary'),message=html('p',undefined,'notice');input.id='fileNameInput';input.maxLength=160;save.id='fileNameSave';message.id='fileNameStatus';message.setAttribute('role','status');label.append(input);renameClose.onclick=()=>renameDialog.close();renameInner.append(renameClose,html('h2','이름변경'),label,save,message);renameDialog.append(renameInner);document.body.append(renameDialog);
  save.onclick=async()=>{
    if(renameBusy09||!renameTarget09)return;let target={...renameTarget09},ownsRemote=false;renameBusy09=true;save.disabled=true;
    try{let name=fileName09(input.value);
      if(target.location==='local'){await applyShelf07(renameLocalFile09(shelf,target.m,target.id,name));}
      else{if(busy)throw Error('GitHub 저장이 진행 중이야.');busy=true;ownsRemote=true;let c=cfg(),j=target.m==='rulers'?await remoteRulers10(c,'GET'):await remote06(c,target.m,'GET'),remote=target.m==='rulers'?rulerRemoteData10(j):validatedRemote(j,target.m),out=renamePublicFile09(remote,target.id,name,target.m);out.revision=new Date().toISOString();let body={message:'Nexus: rename uploaded JSON label',content:encode(JSON.stringify(out,null,2)),sha:j.sha,branch:c.branch};if(target.m==='rulers')await remoteRulers10(c,'PUT',body);else await remote06(c,target.m,'PUT',body);if(target.m==='rulers')publishedRulers10=out;else if(target.m==='mind')publishedM=out;else publishedH=out;refreshActive();}
      syncFileUI09();renderFiles09();if(target.m==='rulers')renderRulerManagement10();if($('datasetDialog').open)renderShelf07();renameDialog.close();$(target.m==='rulers'?'rulerDataStatus10':'filePickerStatus').textContent=target.m==='rulers'?'이름을 저장했어. 지도자 연표 목록에 반영됐어.':'이름을 저장했어. 상단 목록에도 바로 반영됐어.';
    }catch(error){message.textContent='이름 저장 실패: '+error.message;}finally{if(ownsRemote)busy=false;renameBusy09=false;save.disabled=false;}
  };
  for(let m of ['history','mind'])scopeElement09(m).onchange=()=>{let scope=scopeElement09(m).value;if(scope==='file'){syncFileUI09();refreshActive();}else applyScope10(scope,m);};
  showSettingsTab10('json');
}
setupFileUI09();
renderShelf07=function(){originalShelfRender09();let m=mode;[...$('datasetList').querySelectorAll('.dataset-row')].forEach((row,index)=>{let entry=shelf[m][index];if(!entry)return;let choose=html('button','화면에 표시'),rename=html('button','이름변경');choose.onclick=()=>{try{selectFile09('local:'+entry.id,m);$('datasetDialog').close();if($('importDialog').open)$('importDialog').close();}catch(error){$('datasetStatus').textContent=error.message;}};rename.onclick=()=>openRename09({...entry,location:'local'},m);row.append(choose,rename);});};
$('localApply').onclick=async()=>{try{if(!shelfReady08)throw Error('로컬 저장소 준비 전에는 변경할 수 없어.');if(!staged)throw Error('JSON을 선택해.');let m=mode,p=parts(m),patch=filePatch09(staged),result=p.merge(p.merge(p.pub,p.loc).out,patch);if(result.errors.length)throw Error(result.errors.join('\n'));let name=fileName09($('jsonFile').files[0]?.name||'추가 데이터.json'),duplicate=shelf[m].find(entry=>entry.name===name&&stable(entry.patch)===stable(patch)),id=duplicate?.id||crypto.randomUUID();if(!duplicate){let next=structuredClone(shelf);next[m].push({id,name,active:true,patch});await applyShelf07(next);}selectFile09('local:'+id,m);$('importSummary').textContent=(duplicate?'이미 저장된 파일을 선택했어.':'로컬 파일 저장 완료 · '+storageEngine)+'\nGitHub에는 전송하지 않았어.';}catch(error){$('importSummary').textContent='저장 실패: '+error.message;}};
$('githubApply').onclick=async()=>{if(busy||$('uploadTarget').value!=='online'||!staged)return;let m=mode,patch=filePatch09(staged),name=$('jsonFile').files[0]?.name||'업로드 데이터.json';if(!confirm(name+' 파일을 GitHub 온라인 데이터에 저장할까? 공개 저장소에서는 다른 사람도 볼 수 있어.'))return;busy=true;$('githubApply').disabled=true;try{let c=cfg(),j=await remote06(c,m,'GET'),remote=validatedRemote(j,m),result=publishFile09(remote,patch,name,m,crypto.randomUUID());if(stable(result.out)!==stable(remote)){result.out.revision=new Date().toISOString();await remote06(c,m,'PUT',{message:'Nexus: publish selected file and its name',content:encode(JSON.stringify(result.out,null,2)),sha:j.sha,branch:c.branch});}if(m==='mind')publishedM=result.out;else publishedH=result.out;selectFile09('online:'+result.id,m);$('importSummary').textContent='GitHub 파일 저장 완료 · '+name+'\n로컬 파일은 전송하지 않았어. 다른 기기에는 Pages 배포 후 반영돼.';}catch(error){$('importSummary').textContent='GitHub 저장 실패: '+error.message+'\n원격 상태를 다시 확인해.';}finally{busy=false;$('githubApply').disabled=false;}};

// Ruler timeline collections use the existing atomic local snapshot and a separate public JSON.
function openRulerTimeline15(){refreshRulers10();$('rulerTitle').textContent='공통 지도자 재위 연표';renderRulers($('rulerGroup').value);if(!$('rulerDialog').open)$('rulerDialog').showModal();$('rulerDialog').querySelector('.modal-inner').scrollTop=0;}
function rulerPublished10(){return publishedRulers10||RULER_SAMPLE10;}
function rulerEntries10(){return [...publicFiles09(rulerPublished10(),'rulers').map(entry=>({...entry,location:'online',key:'online:'+entry.id})),...(shelf.rulers||[]).map(entry=>({...entry,location:'local',key:'local:'+entry.id}))];}
function refreshRulers10(){
  if(!shelfReady08)return;if(!publishedRulers10)publishedRulers10={...RULER_SAMPLE10,rulers:structuredClone(RULERS)};
  try{let entries=rulerEntries10(),entry=entries.find(row=>row.key===fileView09.rulers)||entries[0];if(fileView09.rulers!==(entry?.key||null)){rulerSelected=null;$('rulerTitle').textContent='지도자 재위 연표';}fileView09.rulers=entry?.key||null;writeStore('nexus-file-view-v1',fileView09);RULERS=singleRegisteredData23(entry,null,'rulers').rulers;
    let picker=$('rulerFileSelect23');if(picker){picker.replaceChildren(...entries.map(row=>new Option((row.location==='online'?'온라인 · ':'로컬 · ')+row.name,row.key)));if(!entries.length)picker.append(new Option('등록된 JSON 없음',''));picker.value=fileView09.rulers||'';picker.disabled=!entries.length;}
    let group=$('rulerGroup'),previous=rulerGroup24(group.value),groups=[...new Set(RULERS.map(row=>rulerGroup24(row.group)))];group.replaceChildren(...groups.map(name=>new Option(name,name)));if(groups.includes(previous))group.value=previous;group.disabled=!groups.length;
    if(rulerSelected){rulerSelected=RULERS.find(row=>row.id===rulerSelected.id)||null;if(!rulerSelected)$('rulerTitle').textContent='지도자 재위 연표';}
    $('rulerDialog').querySelector('.notice').textContent=(entry?entry.name:'선택 파일 없음')+' · 재위 구간 '+RULERS.length+'개. 선택한 JSON 한 파일만 표시해.';
    if($('rulerDialog').open)renderRulers(group.value);
  }catch(error){if($('rulerDataStatus10'))$('rulerDataStatus10').textContent='지도자 연표 원본 유지: '+error.message;}
}
function renderRulerManagement10(){
  let root=$('rulerDataList10');if(!root)return;root.replaceChildren();let entries=rulerEntries10();if(!entries.some(entry=>entry.key===managedRuler10))managedRuler10=entries[0]?.key||null;
  for(let location of ['online','local']){root.append(html('h3',location==='online'?'GitHub 온라인 연표':'이 브라우저의 로컬 연표'));let list=entries.filter(entry=>entry.location===location);if(!list.length)root.append(html('p','등록된 지도자 연표 JSON 없음','muted'));
    for(let entry of list){let row=html('div',undefined,'file-choice-row'+(entry.key===managedRuler10?' chosen':'')),label=html('label',undefined,'ruler-entry-choice10'),radio=html('input'),text=html('span');radio.type='radio';radio.name='managed-ruler';radio.checked=entry.key===managedRuler10;radio.setAttribute('aria-label',entry.name+' 지도자 연표 관리');radio.onchange=()=>{managedRuler10=entry.key;renderRulerManagement10();};text.append(html('strong',entry.name),html('small',entry.patch.rulers.length+'개 재위 구간'));label.append(radio,text);row.append(label);
      let show=html('button',entry.key===fileView09.rulers?'표시 중':'화면에 표시');show.disabled=entry.key===fileView09.rulers;show.onclick=()=>selectRulerFile23(entry.key);row.append(show);
      root.append(row);
    }
  }
  $('rulerDownload10').disabled=!managedRuler10;$('rulerDelete10').disabled=!managedRuler10||!shelfReady08;if($('rulerRename21'))$('rulerRename21').disabled=!managedRuler10||!shelfReady08;
}
async function remoteRulers10(c,method,body){
  return githubRequest17(c,'rulers',method,body);
}
function rulerRemoteData10(json){if(json.encoding!=='base64'||!json.content)throw Error('원격 지도자 연표 JSON을 읽을 수 없어.');let data=JSON.parse(decode(json.content)),result=mergeRulers10(EMPTY_R10,data);if(result.errors.length)throw Error(result.errors.join('\n'));publicFiles09(data,'rulers');return data;}
async function applyRulerStage10(){
  if(!rulerStage10)return;let patch=structuredClone(rulerStage10),name=rulerStageName10,target=$('rulerUploadTarget10').value,ownsRemote=false;
  if(!shelfReady08){$('rulerUploadStatus10').textContent='로컬 저장소 준비 후 다시 적용해.';return;}
  if(target==='online'&&!confirm(name+' 지도자 연표를 GitHub에 공개 저장할까? 이 파일만 업로드해.'))return;
  $('rulerApply10').disabled=true;
  try{if(target==='local'){
      let duplicate=(shelf.rulers||[]).find(entry=>entry.name===name&&stable(entry.patch)===stable(patch));
      if(!duplicate){let next=structuredClone(shelf);next.rulers=next.rulers||[];next.rulers.push({id:crypto.randomUUID(),name,active:$('rulerUseOnImport10').checked,patch});await applyShelf07(next);}
      $('rulerUploadStatus10').textContent='지도자 연표 로컬 저장 완료. GitHub에는 전송하지 않았어.';
    }else{if(busy)throw Error('GitHub 저장이 진행 중이야.');busy=true;ownsRemote=true;let c=cfg(),json=await remoteRulers10(c,'GET'),remote=rulerRemoteData10(json),result=publishFile09(remote,patch,name,'rulers',crypto.randomUUID());checkRulerShelf10(shelf,result.out);result.out.revision=new Date().toISOString();await remoteRulers10(c,'PUT',{message:'Nexus: publish selected ruler timeline JSON',content:encode(JSON.stringify(result.out,null,2)),sha:json.sha,branch:c.branch});publishedRulers10=result.out;$('rulerUploadStatus10').textContent='지도자 연표 GitHub 저장 완료. Pages 배포 후 다른 기기에도 반영돼.';}
    refreshActive();renderRulerManagement10();
  }catch(error){$('rulerUploadStatus10').textContent='저장 실패 · 원본 유지: '+error.message;}
  finally{if(ownsRemote)busy=false;$('rulerApply10').disabled=!rulerStage10;}
}
async function deleteRulerFile10(){
  let entry=rulerEntries10().find(item=>item.key===managedRuler10);if(!entry)return;if(!shelfReady08){$('rulerDataStatus10').textContent='로컬 저장소 준비 후 삭제할 수 있어.';return;}
  if(!confirm(entry.name+' 지도자 연표 JSON을 '+(entry.location==='online'?'GitHub에서':'이 브라우저에서')+' 삭제할까? 필요하면 먼저 다운로드 또는 데이터 백업을 해.'))return;
  let ownsRemote=false;$('rulerDelete10').disabled=true;
  try{if(entry.location==='local'){let next=deleteLocalFile10(shelf,'rulers',entry.id);checkShelf07(next);await applyShelf07(next);}
    else{if(busy)throw Error('GitHub 저장이 진행 중이야.');busy=true;ownsRemote=true;publishedRulers10=await deleteRemoteFile17(cfg(),'rulers',entry);}
    managedRuler10=null;refreshActive();renderRulerManagement10();$('rulerDataStatus10').textContent='지도자 연표 JSON 등록을 삭제했어.';
  }catch(error){$('rulerDataStatus10').textContent=(error.putAttempted17?'GitHub 삭제 완료 여부 확인 필요: ':'삭제 실패 · 원본 유지: ')+error.message;}finally{if(ownsRemote)busy=false;renderRulerManagement10();}
}
function rulerPrompt10(){return `첨부 자료만 근거로 지도자 연표 JSON을 생성해. 외부 자료를 사용하거나 확인되지 않은 재위 연도·출처·근거 위치를 만들지 마. 불명확한 항목은 제외하고 확인이 필요한 내용을 notes에 남겨.
규격: schema_version: 1, kind: "rulers", rulers 배열.
각 재위 구간의 필수 필드: id, name, group, dynasty, start, end.
선택 필드: person_id, dynasty_parent, epithet, aliases, description, source, evidence, notes.
id는 영문·숫자·._:- 조합 100자 이하이며 이 파일 안에서 중복되지 않게 작성해.
복위는 재위 구간마다 별도 id로 작성하고 같은 인물임을 확인한 경우 공통 person_id를 사용해. 공동 통치는 겹치는 구간을 유지해. group에는 나라·정치체 등 연표 그룹을, dynasty에는 왕조·계열을 넣어.
연표의 지역 분류는 대한민국을 한반도, 페르시아를 이란, 수코타이·아유타야·톤부리 왕국을 태국으로 묶어 볼 수 있어. 원래 정치체·왕조·계열은 dynasty와 설명에 구별해 보존해. 로마·동로마·서로마처럼 구분이 필요한 정치체를 근거 없이 같은 계승 구간으로 합치지 마.
start/end는 숫자이며 start <= end. 기원전은 음수, 연도 0은 사용하지 마. 설명에서 외국 지명은 오늘날 위치, 연도는 동시기 한반도 정보를 자료로 확인할 수 있을 때 함께 적고 모르면 지어내지 마.
source와 evidence에 실제 첨부 자료 이름과 위치를 보존해. 역사적 사실과 자료의 해석을 구분해. 개인정보나 인증정보는 넣지 마. 결과는 UTF-8 JSON 파일로 제공해.
다른 JSON을 참조하지 않는 독립형 파일로 작성해. 각 재위 구간은 필수 필드를 모두 포함해. 이 프롬프트에는 예제 JSON이나 실제 데이터 목록을 넣지 않아.`;}
function setupRulerUI10(){
  let tabs=$('jsonSettingsTab10').parentElement,tab=html('button','지도자 연표 데이터 관리','settings-tab10'),panel=html('section');tab.id='rulersSettingsTab10';tab.type='button';tab.setAttribute('role','tab');tab.setAttribute('aria-controls','rulersSettingsPanel10');tab.onclick=()=>showSettingsTab10('rulers');tabs.insertBefore(tab,$('githubSettingsTab10'));panel.id='rulersSettingsPanel10';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);$('settingsDialog').querySelector('.modal-inner').append(panel);
  let note=html('p','HISTORY NEXUS와 MIND MAP에서 공통으로 선택한 지도자 JSON 한 파일을 표시해. 개념 이름·별칭이 지도자와 일치하면 이 연표로 연결돼.','file-picker-note'),actions=html('div',undefined,'json-actions10');
  let upload=html('button','업로드','primary'),downloadButton=html('button','다운로드'),del=html('button','삭제'),sample=html('button','샘플 다운로드'),prompt=html('button','생성용 프롬프트');upload.id='rulerUpload10';downloadButton.id='rulerDownload10';del.id='rulerDelete10';sample.id='rulerSample10';prompt.id='rulerPrompt10';actions.append(upload,downloadButton,del,sample,prompt);
  let targetLabel=html('label','저장 위치','field'),target=html('select'),useLabel=html('label','로컬 업로드 후 사용 '),use=html('input'),file=html('input');target.id='rulerUploadTarget10';target.append(new Option('내 PC·기기에서만 (로컬)','local'),new Option('GitHub 온라인 기본 데이터','online'));targetLabel.append(target);use.type='checkbox';use.checked=true;use.id='rulerUseOnImport10';useLabel.append(use);file.type='file';file.accept='.json,application/json';file.hidden=true;file.id='rulerUploadFile10';
  let apply=html('button','선택 JSON 적용','primary'),uploadStatus=html('p','업로드할 지도자 연표 JSON을 선택해.','notice'),list=html('div'),status=html('p',undefined,'notice'),preview=html('button','현재 연표 보기');apply.id='rulerApply10';apply.disabled=true;uploadStatus.id='rulerUploadStatus10';uploadStatus.setAttribute('role','status');list.id='rulerDataList10';status.id='rulerDataStatus10';status.setAttribute('role','status');preview.id='rulerPreview10';preview.onclick=openRulerTimeline15;panel.append(note,actions,targetLabel,useLabel,file,uploadStatus,apply,list,status,preview);
  upload.onclick=()=>{file.value='';file.click();};file.onchange=async()=>{let generation=++rulerGeneration10,selected=file.files[0];rulerStage10=null;apply.disabled=true;if(!selected)return;try{let data=JSON.parse(await selected.text());if(generation!==rulerGeneration10||file.files[0]!==selected)return;let result=mergeRulers10(EMPTY_R10,data);if(result.errors.length)throw Error(result.errors.join('\n'));rulerStage10=filePatch09(data);rulerStageName10=fileName09(selected.name);uploadStatus.textContent=selected.name+' · '+data.rulers.length+'개 재위 구간 · 구조 검증 통과 (역사적 사실 검증은 아님)';apply.disabled=false;}catch(error){if(generation===rulerGeneration10)uploadStatus.textContent='읽기/검증 실패: '+error.message;}};apply.onclick=applyRulerStage10;
  target.onchange=()=>{useLabel.classList.toggle('hidden',target.value!=='local');};
  downloadButton.onclick=()=>{let entry=rulerEntries10().find(item=>item.key===managedRuler10);if(entry)download(/\.json$/i.test(entry.name)?entry.name:entry.name+'.json',entry.patch);};del.onclick=deleteRulerFile10;sample.onclick=()=>download('지도자_연표_샘플.json',RULER_SAMPLE10);
  let promptDialog=html('dialog',undefined,'modal'),promptInner=html('div',undefined,'modal-inner'),close=html('button','닫기','close'),text=html('textarea',undefined,'prompt-area'),copy=html('button','프롬프트 복사','primary'),save=html('button','프롬프트 다운로드');promptDialog.id='rulerPromptDialog10';text.id='rulerPromptText10';text.readOnly=true;close.onclick=()=>promptDialog.close();copy.onclick=()=>copyPrompt(text.value);save.onclick=()=>downloadText('지도자_연표_생성_프롬프트.txt',text.value);let buttons=html('div',undefined,'actions');buttons.append(copy,save);promptInner.append(close,html('h2','지도자 연표 생성용 프롬프트'),text,buttons);promptDialog.append(promptInner);document.body.append(promptDialog);prompt.onclick=()=>{text.value=rulerPrompt10();promptDialog.showModal();};
  let names=['json','rulers','github'];for(let name of names)$(name+'SettingsTab10').onkeydown=event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();let index=names.indexOf(name),next=event.key==='Home'?names[0]:event.key==='End'?names.at(-1):names[(index+(event.key==='ArrowRight'?1:-1)+names.length)%names.length];showSettingsTab10(next);$(next+'SettingsTab10').focus();}};
  let style=html('style');style.textContent='.ruler-entry-choice10{display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer}.ruler-entry-choice10 strong,.ruler-entry-choice10 small{display:block}.ruler-entry-choice10 small{color:#64748b}#rulersSettingsPanel10 .file-choice-row{flex-wrap:wrap}.settings-tab10{white-space:normal;flex:1}@media(max-width:760px){.settings-tab10{font-size:12px;padding:9px 4px;word-break:keep-all}}';document.head.append(style);showSettingsTab10('json');
}
const checkShelfBeforeRulers10=checkShelf07,applyShelfBeforeRulers10=applyShelf07,renderRulersBefore10=renderRulers;
checkShelf07=function(snapshot){checkShelfBeforeRulers10(snapshot);checkRulerShelf10(snapshot,rulerPublished10());};
applyShelf07=async function(snapshot){checkRulerShelf10(snapshot,rulerPublished10());await applyShelfBeforeRulers10(snapshot);};
renderRulers=function(group){renderRulersBefore10(group);if(!RULERS.length)$('rulerList').append(html('p','등록된 지도자 연표 데이터가 없어. 설정에서 업로드할 수 있어.','muted'));};
setupRulerUI10();

// Final upload controls for all three JSON kinds. Credentials stay in current page memory only.
let pendingUploadSettings16=null;
function openUploadSettings16(origin){
  pendingUploadSettings16=origin;if(origin==='json'&&$('importDialog').open)$('importDialog').close();
  openSettings10('github');$('uploadReturn16').hidden=false;$('token').focus();
}
function uploadReturn16(){
  let origin=pendingUploadSettings16;pendingUploadSettings16=null;$('uploadReturn16').hidden=true;
  showSettingsTab10(origin==='rulers'?'rulers':'json');if(origin==='json'){$('importDialog').showModal();targetChanged();}
}
async function applyJsonUpload16(){
  if(!staged){$('importSummary').textContent='JSON 파일을 먼저 선택해.';return;}
  let m=mode,patch=structuredClone(staged),name=$('jsonFile').files[0]?.name||'추가 데이터.json',target=$('uploadTarget').value;
  for(let id of ['localApply','githubApply','jsonFile','uploadTarget'])$(id).disabled=true;
  try{let result=await saveUpload16(m,patch,name,target,true);
    if(result.localSaved||result.remoteSaved){try{selectFile09((result.remoteSaved?'online:'+result.remoteId:'local:'+result.localId),m);}catch(error){result.error=result.error||error.message;}}
    $('importSummary').textContent=uploadMessage16(result,target);
  }finally{for(let id of ['jsonFile','uploadTarget'])$(id).disabled=false;try{let p=parts(m),report=inspectImport22(m,p.pub,p.loc,staged,target,shelfReady08,false);$('localApply').disabled=$('githubApply').disabled=!report.canApply;}catch{$('localApply').disabled=$('githubApply').disabled=true;}}
}
async function applyRulerUpload16(){
  if(!rulerStage10){$('rulerUploadStatus10').textContent='지도자 연표 JSON을 먼저 선택해.';return;}
  let patch=structuredClone(rulerStage10),name=rulerStageName10,target=$('rulerUploadTarget10').value,active=$('rulerUseOnImport10').checked;
  for(let id of ['rulerApply10','rulerUploadFile10','rulerUploadTarget10'])$(id).disabled=true;
  try{let result=await saveUpload16('rulers',patch,name,target,active);
    if(result.localSaved||result.remoteSaved){try{managedRuler10=result.remoteSaved?'online:'+result.remoteId:'local:'+result.localId;selectRulerFile23(managedRuler10);}catch(error){result.error=result.error||error.message;}}
    $('rulerUploadStatus10').textContent=uploadMessage16(result,target);
  }finally{for(let id of ['rulerUploadFile10','rulerUploadTarget10'])$(id).disabled=false;$('rulerApply10').disabled=!rulerStage10;}
}
function setupUploadControls16(){
  remote06=function(c,m,method,body){return githubRequest17(c,m,method,body);};
  readConfig=function(){return currentGitConfig16(false);};cfg=function(){return currentGitConfig16(true);};
  if(!$('repo').value.trim())$('repo').value=config.repo||'narpheus-cpu/history-nexus';if(!$('branch').value.trim())$('branch').value=config.branch||'main';
  for(let id of ['uploadTarget','rulerUploadTarget10'])$(id).append(new Option('GitHub와 로컬에 동시 저장','both'));
  $('localApply').onclick=applyJsonUpload16;$('githubApply').onclick=applyJsonUpload16;$('rulerApply10').onclick=applyRulerUpload16;
  targetChanged=function(){let target=$('uploadTarget').value,remote=target!=='local';$('localApply').classList.toggle('hidden',remote);$('githubApply').classList.toggle('hidden',!remote);$('githubApply').textContent=target==='both'?'GitHub와 로컬에 저장':'GitHub에 업로드';
    $('uploadScopeNotice').textContent=(mode==='mind'?'MIND MAP':'HISTORY NEXUS')+' · '+(target==='both'?'선택 파일을 먼저 로컬에 보관한 뒤 GitHub에 저장해. GitHub 실패 시 로컬은 유지되고 각 결과를 따로 알려줘.':remote?'선택한 JSON만 GitHub에 저장해. 다른 로컬 파일은 전송하지 않아.':'이 브라우저 전용 저장. GitHub에 전송하지 않아.');$('jsonGitSetup16').hidden=!remote;
    if(staged)preview06();else $('localApply').disabled=$('githubApply').disabled=true;
  };
  $('uploadTarget').onchange=targetChanged;
  let setup=html('button','GitHub 관리자 설정 열기');setup.id='jsonGitSetup16';setup.type='button';setup.hidden=true;setup.onclick=()=>openUploadSettings16('json');$('uploadScopeNotice').after(setup);
  let rulerSetup=html('button','GitHub 관리자 설정 열기');rulerSetup.id='rulerGitSetup16';rulerSetup.type='button';rulerSetup.hidden=true;rulerSetup.onclick=()=>openUploadSettings16('rulers');$('rulerUploadTarget10').parentElement.after(rulerSetup);
  $('rulerUploadTarget10').onchange=()=>{let target=$('rulerUploadTarget10').value;$('rulerUseOnImport10').parentElement.classList.toggle('hidden',target==='online');rulerSetup.hidden=target==='local';$('rulerApply10').textContent=target==='both'?'GitHub와 로컬에 저장':target==='online'?'GitHub에 저장':'선택 JSON 적용';};
  let returnButton=html('button','선택한 업로드로 돌아가기');returnButton.id='uploadReturn16';returnButton.type='button';returnButton.hidden=true;returnButton.onclick=uploadReturn16;$('githubSettingsPanel10').prepend(returnButton);
  let notice=html('p','GitHub 저장은 현재 입력란의 저장소·브랜치·PAT를 바로 사용해. PAT는 보안상 새로고침·새 탭에서 사라지므로 다시 입력해. [설정 적용]을 누르지 않아도 업로드 때 현재 입력값이 반영돼.','notice');$('githubSettingsPanel10').append(notice);
  $('promptJsonBtn').onclick=()=>{let online=$('uploadTarget').value!=='local';$('extractInfo').textContent=(mode==='mind'?'MIND MAP':'HISTORY NEXUS')+' / '+(online?'GitHub 저장용 · 온라인 색인만 포함':'로컬 저장용 · 온라인+로컬 색인 포함 — 로컬 항목명이 포함됨');$('extractText').value=extractionGuide(mode,online);$('extractDialog').showModal();};
}
setupUploadControls16();

function downloadAllRegistered21(m,statusId){
  try{if(!shelfReady08)throw Error('데이터를 불러오는 중이거나 로컬 저장소 준비에 실패했어. 준비 후 다시 다운로드해.');
    let published=m==='rulers'?rulerPublished10():parts(m).pub,out=allRegisteredData21(published,shelf,m),name=m==='rulers'?'지도자-연표-전체참조.json':m==='mind'?'mind-map-전체참조.json':'history-nexus-전체참조.json';
    download(name,out);$(statusId).textContent='현재 분류의 온라인·로컬 전체 참조 JSON 다운로드를 시작했어. 사용 해제 자료도 포함하며 ID·출처·관계를 보존해.';
  }catch(error){$(statusId).textContent='다운로드 실패 · 원본 유지: '+error.message;}
}
function setupManagement21(){
  let common='아래 목록에서 관리할 JSON 파일을 선택해.',jsonActions=$('uploadBtn').parentElement,jsonGuides=$('jsonGuides14'),rulerPanel=$('rulersSettingsPanel10'),rulerActions=$('rulerUpload10').parentElement,rulerNote=rulerPanel.querySelector('.file-picker-note'),rulerGuides=html('div',undefined,'json-actions10');
  jsonActions.previousElementSibling.textContent=common;rulerGuides.id='rulerGuides21';rulerGuides.append($('rulerSample10'),$('rulerPrompt10'));rulerActions.after(rulerGuides);rulerGuides.after(rulerNote);
  let rulerLabel=html('p','지도자 연표 JSON'),rulerDescription=html('p',common,'file-picker-note');rulerLabel.id='rulerMode21';rulerActions.before(rulerLabel,rulerDescription);
  let rename=html('button','이름변경');rename.id='rulerRename21';rename.type='button';$('rulerDelete10').before(rename);rename.onclick=()=>{let entry=rulerEntries10().find(item=>item.key===managedRuler10);if(entry)openRename09(entry,'rulers');};
  for(let row of [jsonActions,rulerActions])row.classList.add('management-actions21');
  for(let row of [jsonGuides,rulerGuides]){row.classList.add('management-guides21');let note=html('p','샘플 다운로드는 보관용 전체 데이터야. 화면에는 선택한 한 파일만 표시해. 생성용 프롬프트는 다른 파일을 참조하지 않는 독립형 JSON을 만들도록 안내해.','file-picker-note muted');row.after(note);}
  for(let [ids,labels] of [[['uploadBtn','jsonDownload10','jsonRename10','jsonDelete10'],['업로드','다운로드','이름변경','삭제']],[['rulerUpload10','rulerDownload10','rulerRename21','rulerDelete10'],['업로드','다운로드','이름변경','삭제']],[['jsonSample14','jsonPrompt14','rulerSample10','rulerPrompt10'],['샘플 다운로드','생성용 프롬프트','샘플 다운로드','생성용 프롬프트']]])ids.forEach((id,index)=>{$(id).textContent=labels[index];});
  $('uploadBtn').classList.add('primary');$('rulerUpload10').classList.add('primary');
  $('templateBtn').textContent='샘플 다운로드';$('templateBtn').onclick=()=>downloadAllRegistered21(mode,'importSummary');$('jsonSample14').onclick=()=>downloadAllRegistered21(mode,'filePickerStatus');$('rulerSample10').onclick=()=>downloadAllRegistered21('rulers','rulerDataStatus10');
  $('promptJsonBtn').textContent='생성용 프롬프트';$('promptJsonBtn').onclick=()=>{$('extractInfo').textContent=(mode==='mind'?'MIND MAP':'HISTORY NEXUS')+' · 한 파일로 완결되는 독립형 JSON 생성 지침';$('extractText').value=extractionGuide(mode,false);$('extractDialog').showModal();};
  let style=html('style');style.textContent='.management-actions21{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.management-guides21{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.management-actions21 button,.management-guides21 button{width:100%;min-width:0;white-space:normal;word-break:keep-all;padding:9px 10px}#rulerMode21{font-size:14px;font-weight:800;color:#52647e}#rulerDelete10{color:#ad2424;border-color:#e4bcbc}';document.head.append(style);renderRulerManagement10();
}
setupManagement21();

function setupImportDiagnostics22(){
  let details=html('details'),heading=html('summary','전체 검증 결과'),text=html('pre'),buttons=html('div',undefined,'actions'),copy=html('button','검증 결과 복사'),save=html('button','검증 결과 다운로드');details.id='importDiagnostics22';text.id='importReport22';text.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 system-ui;max-height:35vh;overflow:auto';copy.type=save.type='button';copy.onclick=()=>copyPrompt(text.textContent);save.onclick=()=>downloadText('history-nexus-검증결과.txt',text.textContent);buttons.append(copy,save);details.append(heading,buttons,text);$('importSummary').after(details);
  let previous=$('uploadBtn').onclick;$('uploadBtn').onclick=()=>{text.textContent='JSON을 선택하면 전체 검증 결과가 표시돼.';details.open=false;previous();};
}
setupImportDiagnostics22();

function selectRulerFile23(key){
  let entry=rulerEntries10().find(row=>row.key===key);if(!entry)throw Error('지도자 연표 파일을 찾을 수 없어.');
  singleRegisteredData23(entry,null,'rulers');fileView09.rulers=key;managedRuler10=key;rulerSelected=null;writeStore('nexus-file-view-v1',fileView09);refreshActive();renderRulerManagement10();
}
function setupSingleFile23(){
  let label=html('label','지도자 연표 JSON','field'),picker=html('select');picker.id='rulerFileSelect23';picker.setAttribute('aria-label','지도자 연표 JSON 선택');label.append(picker);$('rulerGroup').parentElement.before(label);picker.onchange=()=>selectRulerFile23(picker.value);
  let target=$('rulerUploadTarget10'),before=target.onchange;target.onchange=()=>{before();$('rulerUseOnImport10').parentElement.hidden=true;};target.onchange();
  renderShelf07=function(){
    let root=$('datasetList');root.replaceChildren();let m=mode;
    for(let entry of shelf[m]){let row=html('div',undefined,'dataset-row'),radio=html('input'),name=html('strong',entry.name),downloadButton=html('button','다운로드'),rename=html('button','이름변경'),del=html('button','삭제');radio.type='radio';radio.name='single-local-json23';radio.checked=fileView09[m]==='local:'+entry.id;radio.setAttribute('aria-label',entry.name+' 화면에 표시');radio.onchange=()=>{selectFile09('local:'+entry.id,m);renderShelf07();};downloadButton.onclick=()=>download(/\.json$/i.test(entry.name)?entry.name:entry.name+'.json',entry.patch);rename.onclick=()=>openRename09({...entry,location:'local'},m);del.onclick=()=>{managedFile10[m]='local:'+entry.id;return deleteManagedFile10().then(renderShelf07);};row.append(radio,name,downloadButton,rename,del,html('small',dataCount07(entry.patch,m)));root.append(row);}
    if(!shelf[m].length)root.append(html('p','등록된 로컬 JSON 없음','muted'));$('datasetStatus').textContent='파일 하나를 선택해 표시해. 원본 파일과 백업은 유지돼.';
  };
  $('manageDataBtn').textContent='로컬 JSON 관리';
  $('datasetDialog').querySelector('h2').textContent='로컬 JSON 관리';
  $('datasetDialog').querySelector('p').textContent='현재 탭의 로컬 JSON을 한 파일씩 선택해 표시하고 다운로드·이름변경·삭제할 수 있어.';
}
setupSingleFile23();
