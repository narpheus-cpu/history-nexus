// File catalog helpers. Existing aggregate arrays and browser-local snapshots remain authoritative.
'use strict';
function fileSpec09(m){return m==='mind'?{empty:EMPTY_M,node:'concepts',merge:mergeMind}:{empty:EMPTY_H,node:'events',merge};}
function fileName09(value){if(typeof value!=='string'||!value.trim()||value.trim().length>160||/[\x00-\x1f\x7f]/.test(value))throw Error('파일 이름은 공백이 아닌 1~160자로 입력해.');return value.trim();}
function filePatch09(value){assertSafeData08(value);let patch=structuredClone(value);delete patch.file_catalog;return patch;}
function publicFiles09(data,m){
  if(data.file_catalog===undefined)return [{id:'legacy',name:'온라인 기본 데이터',patch:filePatch09(data)}];
  let catalog=data.file_catalog;assertSafeData08(catalog);
  if(!catalog||catalog.version!==1||!Array.isArray(catalog.files)||!catalog.files.length)throw Error('온라인 파일 목록 형식 오류. 원본 데이터는 유지돼.');
  let seen=new Set(),spec=fileSpec09(m);
  return catalog.files.map(entry=>{if(!entry||!validID(entry.id)||seen.has(entry.id)||!entry.patch||entry.patch.schema_version!==1||!Array.isArray(entry.patch[spec.node])||!Array.isArray(entry.patch.relations)||(m==='mind'&&entry.patch.kind!=='mindmap')||(m==='history'&&!Array.isArray(entry.patch.sources)))throw Error('온라인 파일 항목 오류. 원본 데이터는 유지돼.');seen.add(entry.id);return {id:entry.id,name:fileName09(entry.name),patch:filePatch09(entry.patch)};});
}
function publishFile09(remote,patch,name,m,id){
  name=fileName09(name);patch=filePatch09(patch);let files=publicFiles09(remote,m),result=fileSpec09(m).merge(remote,patch);
  if(result.errors.length)throw Error(result.errors.join('\n'));
  let duplicate=files.find(entry=>entry.name===name&&stable(entry.patch)===stable(patch));
  if(!duplicate){if(!validID(id)||files.some(entry=>entry.id===id))throw Error('파일 ID 충돌');files.push({id,name,patch});}
  result.out.file_catalog={version:1,files};return {out:result.out,id:duplicate?.id||id};
}
function renamePublicFile09(remote,id,name,m){let files=publicFiles09(remote,m),entry=files.find(entry=>entry.id===id);if(!entry)throw Error('원격 파일 목록이 변경됐어. 다시 불러와.');entry.name=fileName09(name);let out=structuredClone(remote);out.file_catalog={version:1,files};return out;}
function renameLocalFile09(snapshot,m,id,name){let out=structuredClone(snapshot),entry=out[m].find(entry=>entry.id===id);if(!entry)throw Error('로컬 파일을 찾을 수 없어.');entry.name=fileName09(name);return out;}
function materializeFile09(context,input,m){
  let spec=fileSpec09(m),patch=filePatch09(input),node=spec.node;
  if(patch.schema_version!==1||!Array.isArray(patch[node])||!Array.isArray(patch.relations)||(m==='mind'&&patch.kind!=='mindmap')||(m==='history'&&!Array.isArray(patch.sources)))throw Error('선택 파일의 JSON 형식 오류');
  for(let key of [node,'relations',...(m==='history'?['sources']:[])]){let seen=new Set();for(let row of patch[key]){if(!row||!validID(row.id)||seen.has(row.id))throw Error('선택 파일의 ID 오류 또는 중복');seen.add(row.id);}}
  let known=new Map(context[node].map(row=>[row.id,row])),own=new Map(patch[node].map(row=>[row.id,row])),needed=new Set(own.keys());
  let existingRelations=new Map(context.relations.map(row=>[row.id,row]));
  patch.relations=patch.relations.map(row=>{let complete=['from','to','type','description'].every(key=>row[key]!==undefined);return complete?row:{...structuredClone(existingRelations.get(row.id)||{}),...row};});
  for(let relation of patch.relations){needed.add(relation.from);needed.add(relation.to);}
  patch[node]=[...needed].map(id=>{let row=own.get(id),complete=row&&['title','description',...(m==='history'?['start_year','region','importance']:[])].every(key=>row[key]!==undefined);if(complete)return row;let existing=known.get(id);if(!existing)throw Error('선택 파일의 연결에 필요한 항목이 없어: '+id);return {...structuredClone(existing),...(row||{})};});
  if(m==='history'){
    let sources=new Map(context.sources.map(row=>[row.id,row])),ownSources=new Map(patch.sources.map(row=>[row.id,row])),sourceIDs=new Set(ownSources.keys());
    for(let row of [...patch[node],...patch.relations]){for(let id of row.sources||[])sourceIDs.add(id);for(let variant of [...(row.interpretations||[]),...(row.evidence_records||[])])for(let id of variant.sources||[])sourceIDs.add(id);}
    patch.sources=[...sourceIDs].map(id=>{let own=ownSources.get(id),base=sources.get(id);if(!own&&!base)throw Error('선택 파일의 출처를 찾을 수 없어: '+id);return own?.title?own:{...structuredClone(base||{}),...(own||{})};});
  }
  let result=spec.merge(spec.empty,patch);if(result.errors.length)throw Error(result.errors.join('\n'));return result.out;
}

// UI integration. Metadata never reads or publishes other browser-local files.
let fileView09=readStore('nexus-file-view-v1',{history:null,mind:null}),renameTarget09=null,renameBusy09=false;
if(!fileView09||typeof fileView09!=='object'||Array.isArray(fileView09))fileView09={history:null,mind:null};
const originalDataFor09=dataFor,originalRefresh09=refreshActive,originalSwitch09=switchMode,originalShelfRender09=renderShelf07;
function fileEntries09(m){return [...publicFiles09(parts(m).pub,m).map(entry=>({...entry,location:'online',key:'online:'+entry.id})),...shelf[m].map(entry=>({...entry,location:'local',key:'local:'+entry.id}))];}
function selectedEntry09(m){return fileEntries09(m).find(entry=>entry.key===fileView09[m]);}
function fileContext09(entry,m){if(entry.location==='online')return parts(m).pub;let p=parts(m),result=p.merge(p.pub,collect07(shelf,m,true));if(result.errors.length)throw Error(result.errors.join('\n'));return result.out;}
dataFor=function(scope,m=mode){if(scope!=='file')return originalDataFor09(scope,m);let entry=selectedEntry09(m);if(!entry){storeWarning='선택했던 파일을 찾을 수 없어. 전체 데이터를 표시해.';return originalDataFor09('all',m);}return materializeFile09(fileContext09(entry,m),entry.patch,m);};
function scopeElement09(m){return $(m==='mind'?'mindScope':'dataScope');}
function syncFileUI09(restore=false){
  for(let m of ['history','mind']){let select=scopeElement09(m),option=select.querySelector('option[value="file"]'),entry;try{entry=selectedEntry09(m);}catch(error){$('filePickerStatus').textContent=error.message;}
    let previous=select.value;if(!option){option=new Option('선택 파일','file');select.add(option);}option.disabled=!entry;option.textContent=entry?'파일: '+entry.name:'선택 파일 없음';
    if(entry&&(restore||previous==='file'))select.value='file';else if(previous==='file')select.value='all';
  }
  let entry;try{entry=selectedEntry09(mode);}catch{}$('filePickerBtn').title=scopeElement09(mode).value==='file'&&entry?'현재 파일: '+entry.name:'온라인·로컬 파일을 선택하거나 이름 편집';
}
function refreshFileView09(){refreshActive();if(mode==='mind')mindFit();else fit();}
refreshActive=function(){syncFileUI09();originalRefresh09();};
switchMode=function(m){originalSwitch09(m);syncFileUI09();};
function selectFile09(key,m=mode){
  if(key){let entry=fileEntries09(m).find(entry=>entry.key===key);if(!entry)throw Error('파일을 찾을 수 없어.');materializeFile09(fileContext09(entry,m),entry.patch,m);}
  fileView09[m]=key;writeStore('nexus-file-view-v1',fileView09);syncFileUI09();scopeElement09(m).value=key?'file':'all';if(m===mode)refreshFileView09();
}
function openRename09(entry,m){if(renameBusy09)return;renameTarget09={id:entry.id,location:entry.location,m};$('fileNameInput').value=entry.name;$('fileNameStatus').textContent=entry.location==='online'?'온라인 파일의 표시 이름을 GitHub에 저장해. GitHub 설정의 PAT가 필요해.':'이 브라우저의 파일 표시 이름을 변경해. 원래 PC 파일은 그대로 유지돼.';$('fileNameSave').textContent=entry.location==='online'?'GitHub에 이름 저장':'이름 저장';$('fileNameDialog').showModal();$('fileNameInput').focus();}
function renderFiles09(){
  let root=$('filePickerList');root.replaceChildren();$('filePickerStatus').textContent='';let entries=fileEntries09(mode),current=scopeElement09(mode).value==='file'?fileView09[mode]:null;
  for(let location of ['online','local']){root.append(html('h3',location==='online'?'GitHub 온라인 파일':'이 브라우저의 로컬 파일'));let list=entries.filter(entry=>entry.location===location);
    if(!list.length)root.append(html('p','저장된 파일 없음','muted'));
    for(let entry of list){let row=html('div',undefined,'file-choice-row'+(entry.key===current?' chosen':'')),label=html('div',undefined,'file-choice-label');label.append(html('strong',entry.name),html('small',dataCount07(entry.patch,mode)+(entry.location==='local'&&!entry.active?' · 통합 보기에서 비활성':'')));
      let choose=html('button',entry.key===current?'선택됨':'선택'),rename=html('button','이름 편집'),exp=html('button','JSON');choose.setAttribute('aria-label',entry.name+' 선택');choose.setAttribute('aria-pressed',String(entry.key===current));rename.setAttribute('aria-label',entry.name+' 이름 편집');choose.onclick=()=>{try{selectFile09(entry.key);$('filePickerDialog').close();}catch(error){$('filePickerStatus').textContent=error.message;}};rename.onclick=()=>openRename09(entry,mode);exp.onclick=()=>download(entry.name.endsWith('.json')?entry.name:entry.name+'.json',entry.patch);row.append(label,choose,rename,exp);root.append(row);
    }
  }
  if(parts().pub.file_catalog===undefined)$('filePickerStatus').textContent='이전 온라인 업로드는 통합 저장되어 원래 파일명이 남아 있지 않아. 온라인 기본 데이터로 표시해. 앞으로 업로드하는 파일은 이름과 원본을 기록해.';
}
function setupFileUI09(){
  let style=html('style');style.textContent='.file-choice-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid #dce3ed;border-radius:12px;padding:12px;margin:8px 0}.file-choice-row.chosen{border-color:#e65a08;background:#fff7f1}.file-choice-label{flex:1;min-width:160px;overflow-wrap:anywhere}.file-choice-label strong,.file-choice-label small{display:block}.file-choice-label small{color:#64748b;margin-top:4px}.file-choice-row button{padding:7px 10px}.file-picker-note{font-size:14px;line-height:1.6}.toolbar select[aria-label="데이터 범위"],#mindScope{max-width:260px}@media(max-width:760px){.file-choice-label{flex-basis:100%}#filePickerBtn{font-size:12px}.toolbar select[aria-label="데이터 범위"],#mindScope{max-width:180px}}';document.head.append(style);
  let button=html('button','파일 선택');button.id='filePickerBtn';document.querySelector('header').insertBefore(button,$('uploadBtn'));
  let dialog=html('dialog',undefined,'modal');dialog.id='filePickerDialog';let inner=html('div',undefined,'modal-inner'),close=html('button','닫기','close'),all=html('button','전체 함께 보기','primary'),list=html('div'),status=html('p',undefined,'notice file-picker-note');list.id='filePickerList';status.id='filePickerStatus';status.setAttribute('role','status');close.onclick=()=>dialog.close();all.onclick=()=>{try{selectFile09(null);dialog.close();}catch(error){status.textContent=error.message;}};inner.append(close,html('h2','파일 선택'),html('p','온라인 파일과 로컬 파일 중 하나를 골라 볼 수 있어. 파일 선택은 다른 파일을 삭제하거나 통합 보기의 활성화 상태를 바꾸지 않아.','file-picker-note'),all,list,status);dialog.append(inner);document.body.append(dialog);button.onclick=()=>{try{renderFiles09();}catch(error){list.replaceChildren();status.textContent=error.message;}dialog.showModal();};
  let renameDialog=html('dialog',undefined,'modal');renameDialog.id='fileNameDialog';let renameInner=html('div',undefined,'modal-inner'),renameClose=html('button','닫기','close'),label=html('label','파일 표시 이름','field'),input=html('input'),save=html('button','이름 저장','primary'),message=html('p',undefined,'notice');input.id='fileNameInput';input.maxLength=160;save.id='fileNameSave';message.id='fileNameStatus';message.setAttribute('role','status');label.append(input);renameClose.onclick=()=>renameDialog.close();renameInner.append(renameClose,html('h2','파일 이름 편집'),label,save,message);renameDialog.append(renameInner);document.body.append(renameDialog);
  save.onclick=async()=>{if(renameBusy09||!renameTarget09)return;let target={...renameTarget09},ownsRemote=false;renameBusy09=true;save.disabled=true;try{let name=fileName09(input.value);if(target.location==='local'){await applyShelf07(renameLocalFile09(shelf,target.m,target.id,name));}else{if(busy)throw Error('GitHub 저장이 진행 중이야.');busy=true;ownsRemote=true;let c=cfg(),j=await remote06(c,target.m,'GET'),remote=validatedRemote(j,target.m),out=renamePublicFile09(remote,target.id,name,target.m);out.revision=new Date().toISOString();await remote06(c,target.m,'PUT',{message:'Nexus: rename uploaded file label',content:encode(JSON.stringify(out,null,2)),sha:j.sha,branch:c.branch});if(target.m==='mind')publishedM=out;else publishedH=out;refreshActive();}syncFileUI09();renderFiles09();if($('datasetDialog').open)renderShelf07();renameDialog.close();$('filePickerStatus').textContent='파일 이름을 저장했어.';}catch(error){message.textContent='이름 저장 실패: '+error.message;}finally{if(ownsRemote)busy=false;renameBusy09=false;save.disabled=false;}};
  for(let m of ['history','mind'])scopeElement09(m).onchange=()=>{fileView09[m]=null;writeStore('nexus-file-view-v1',fileView09);syncFileUI09();if(m==='history')installHistory();else{drawMind();showMind(mindSelected);}};
}
setupFileUI09();
renderShelf07=function(){originalShelfRender09();let m=mode;[...$('datasetList').querySelectorAll('.dataset-row')].forEach((row,index)=>{let entry=shelf[m][index];if(!entry)return;let choose=html('button','선택'),rename=html('button','이름 편집');choose.onclick=()=>{try{selectFile09('local:'+entry.id,m);$('datasetDialog').close();$('importDialog').close();}catch(error){$('datasetStatus').textContent=error.message;}};rename.onclick=()=>openRename09({...entry,location:'local'},m);row.append(choose,rename);});};
$('localApply').onclick=async()=>{try{if(!shelfReady08)throw Error('로컬 저장소 준비 전에는 변경할 수 없어.');if(!staged)throw Error('JSON을 선택해.');let m=mode,p=parts(m),patch=filePatch09(staged),result=p.merge(p.merge(p.pub,p.loc).out,patch);if(result.errors.length)throw Error(result.errors.join('\n'));let name=fileName09($('jsonFile').files[0]?.name||'추가 데이터.json'),duplicate=shelf[m].find(entry=>entry.name===name&&stable(entry.patch)===stable(patch)),id=duplicate?.id||crypto.randomUUID();if(!duplicate){let next=structuredClone(shelf);next[m].push({id,name,active:true,patch});await applyShelf07(next);}selectFile09('local:'+id,m);$('importSummary').textContent=(duplicate?'이미 저장된 파일을 선택했어.':'로컬 파일 저장 완료 · '+storageEngine)+'\nGitHub에는 전송하지 않았어.';}catch(error){$('importSummary').textContent='저장 실패: '+error.message;}};
$('githubApply').onclick=async()=>{if(busy||$('uploadTarget').value!=='online'||!staged)return;let m=mode,patch=filePatch09(staged),name=$('jsonFile').files[0]?.name||'업로드 데이터.json';if(!confirm(name+' 파일을 GitHub 온라인 데이터에 저장할까? 공개 저장소에서는 다른 사람도 볼 수 있어.'))return;busy=true;$('githubApply').disabled=true;try{let c=cfg(),j=await remote06(c,m,'GET'),remote=validatedRemote(j,m),result=publishFile09(remote,patch,name,m,crypto.randomUUID());if(stable(result.out)!==stable(remote)){result.out.revision=new Date().toISOString();await remote06(c,m,'PUT',{message:'Nexus: publish selected file and its name',content:encode(JSON.stringify(result.out,null,2)),sha:j.sha,branch:c.branch});}if(m==='mind')publishedM=result.out;else publishedH=result.out;selectFile09('online:'+result.id,m);$('importSummary').textContent='GitHub 파일 저장 완료 · '+name+'\n로컬 파일은 전송하지 않았어. 다른 기기에는 Pages 배포 후 반영돼.';}catch(error){$('importSummary').textContent='GitHub 저장 실패: '+error.message+'\n원격 상태를 다시 확인해.';}finally{busy=false;$('githubApply').disabled=false;}};
