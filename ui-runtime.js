// UI-only work: visible loading state and a retained concept panel for relation back navigation.
'use strict';
let loadingActive35=false,loadingToken35=0,loadingFiles35={},loadingLocks35=[],loadingFocus35=null;
function paintLoading35(){
  if(document.visibilityState==='hidden')return Promise.resolve();
  return new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
}
function loadingCounts35(data,m){
  if(!data)return '';
  let key=m==='mind'?'concepts':m==='rulers'?'rulers':'events',label=m==='mind'?'개념':m==='rulers'?'재위 구간':'사건';
  return (data[key]?.length||0).toLocaleString()+'개 '+label+(m==='rulers'?'':' · '+(data.relations?.length||0).toLocaleString()+'개 관계');
}
function setLoading35(message,detail=''){
  if(!loadingActive35)return;
  $('loadingMessage35').textContent=message;
  if(detail)$('loadingDetail35').textContent=detail;
}
function beginLoading35(message,detail=''){
  if(!loadingActive35){loadingFocus35=document.activeElement;loadingLocks35=[...document.querySelectorAll('header,main')].map(node=>({node,inert:node.inert,busy:node.getAttribute('aria-busy')}));for(let {node} of loadingLocks35){node.inert=true;node.setAttribute('aria-busy','true');}}
  loadingActive35=true;loadingFiles35={};let token=++loadingToken35;
  $('loadingPanel35').classList.remove('hidden','load-error35');$('loadingProgress35').classList.remove('hidden');$('loadingClose35').classList.add('hidden');
  $('loadingDetail35').textContent=detail||'자료를 확인하고 화면을 준비하고 있어. 항목이 많으면 시간이 더 걸릴 수 있어.';
  setLoading35(message);$('loadingPanel35').focus({preventScroll:true});return token;
}
function finishLoading35(token=loadingToken35,error=null){
  if(token!==loadingToken35)return;
  loadingActive35=false;for(let {node,inert,busy} of loadingLocks35){node.inert=inert;if(busy===null)node.removeAttribute('aria-busy');else node.setAttribute('aria-busy',busy);}loadingLocks35=[];
  if(error){$('loadingPanel35').classList.add('load-error35');$('loadingMessage35').textContent='데이터를 열지 못했어';$('loadingDetail35').textContent=error.message||String(error);$('loadingProgress35').classList.add('hidden');$('loadingClose35').classList.remove('hidden');$('loadingClose35').focus({preventScroll:true});}
  else{$('loadingPanel35').classList.add('hidden');if(loadingFocus35?.isConnected)loadingFocus35.focus({preventScroll:true});}loadingFocus35=null;
}
function loadedFile35(m,data){
  if(!loadingActive35)return;loadingFiles35[m]=loadingCounts35(data,m);
  setLoading35('데이터 읽기 · 형식 확인 중',Object.entries(loadingFiles35).map(([key,count])=>(key==='history'?'HISTORY NEXUS':key==='mind'?'MIND MAP':'지도자 연표')+': '+count+' 읽음').join('\n'));
}
function selectedCount35(key,m){
  let rows=key.startsWith('local:')?shelf[m]:parts(m).pub.file_catalog?.files,id=key.slice(key.indexOf(':')+1),patch=rows?.find(row=>row.id===id)?.patch;
  return loadingCounts35(patch||(key.startsWith('online:')?parts(m).pub:null),m);
}
async function openSelectedFile35(key,m,label){
  saveCurrentView36();
  let token=beginLoading35(label+' 여는 중');
  try{await paintLoading35();if(token!==loadingToken35)return;setLoading35('JSON 검사 · 연결 확인 · 화면 배치 중',selectedCount35(key,m));await paintLoading35();if(token!==loadingToken35)return;applyScope10(key,m);finishLoading35(token);}
  catch(error){finishLoading35(token,error);throw error;}
}
$('loadingClose35').onclick=()=>$('loadingPanel35').classList.add('hidden');
const initBefore35=init07;
init07=async function(){beginLoading35('HISTORY NEXUS · MIND MAP 데이터 읽는 중');await paintLoading35();return initBefore35();};

let historyLinks36=null;
function historyLinkSignature36(){let p=parts('history');return [p.pub,p.loc,shelf,fileView09.history];}
function rememberHistoryLinks36(data){
  let byID=new Map(),byConcept=new Map(),byName=new Map(),order=new Map();
  for(let [index,row] of data.events.entries()){
    byID.set(row.id,row);order.set(row.id,index);
    if(row.concept_id){let list=byConcept.get(row.concept_id)||[];list.push(row);byConcept.set(row.concept_id,list);}
    for(let name of new Set([row.title,...(row.aliases||[])].map(norm))){let list=byName.get(name)||[];list.push(row);byName.set(name,list);}
  }
  historyLinks36={signature:historyLinkSignature36(),byID,byConcept,byName,order};return historyLinks36;
}
function historyLinkIndex36(){
  let signature=historyLinkSignature36();if(historyLinks36&&signature.every((value,index)=>value===historyLinks36.signature[index]))return historyLinks36;
  let data=dataFor('all','history');if(!historyLinks36||!signature.every((value,index)=>value===historyLinks36.signature[index]))rememberHistoryLinks36(data);return historyLinks36;
}
function linkHistory(concept){
  let index=historyLinkIndex36();if(concept.history_id){let row=index.byID.get(concept.history_id);return row?[row]:[];}
  if(concept.concept_id&&index.byConcept.has(concept.concept_id))return index.byConcept.get(concept.concept_id);
  let matches=new Map();for(let name of [concept.title,...(concept.aliases||[])].map(norm))for(let row of index.byName.get(name)||[])matches.set(row.id,row);
  return [...matches.values()].sort((a,b)=>index.order.get(a.id)-index.order.get(b.id));
}

const VIEW_KEY36='nexus-view-state-v1';
let rememberedView36={version:1,mode:'history',views:[]};
try{let saved=readStore(VIEW_KEY36,null);if(saved?.version===1&&['history','mind'].includes(saved.mode)&&Array.isArray(saved.views))rememberedView36={version:1,mode:saved.mode,views:saved.views.slice(-40)};}catch{}
function validView36(view,data,m){
  let nodes=m==='mind'?data.concepts:data.events,camera=view?.camera;
  return !!view&&typeof view.selected==='string'&&nodes.some(row=>row.id===view.selected)&&camera&&['x','y','k'].every(key=>Number.isFinite(camera[key]))&&camera.k>=.0001&&camera.k<=3&&Math.abs(camera.x)<=1e15&&Math.abs(camera.y)<=1e15;
}
function restoreStartupMode36(){
  mode=rememberedView36.mode;
  $('historyMain').classList.toggle('hidden',mode!=='history');$('mindMain').classList.toggle('hidden',mode!=='mind');$('histTab').classList.toggle('active',mode==='history');$('mindTab').classList.toggle('active',mode==='mind');
}
function saveCurrentView36(){
  if(loadingActive35||typeof shelfReady08==='undefined'||!shelfReady08||typeof fileView09==='undefined'||!['history','mind'].includes(mode))return false;
  let m=mode,file=fileView09[m];if(typeof file!=='string')return false;
  let data=m==='mind'?mindData:db,id=m==='mind'?mindSelected:selected,viewCamera=m==='mind'?mindCamera:camera;
  let viewport=m==='mind'?{w:ms.clientWidth,h:ms.clientHeight}:usable(),panel=$(m==='mind'?'mindPanel':'panel'),body=$(m==='mind'?'mindBody':'detailBody'),view={selected:id,camera:{...viewCamera},viewport,source:m==='mind'?mindSource33:source,panel:panel.dataset.state,scroll:body.scrollTop};
  if(!validView36(view,data,m))return false;
  if(m==='mind'){view.layout=mindLayoutMode11;view.focus=mindFocus11;if(currentMindReturn35(mindReturn35)){view.panel=mindReturn35.panel;view.scroll=mindReturn35.scroll;}}
  else{view.importance=Number($('importance').value);view.focusMode=$('focusMode').value;view.depth=$('focusDepth').value;}
  rememberedView36.mode=m;rememberedView36.views=rememberedView36.views.filter(row=>row?.mode!==m||row?.file!==file);rememberedView36.views.push({mode:m,file,view});rememberedView36.views=rememberedView36.views.slice(-40);
  return typeof writeStore==='function'?writeStore(VIEW_KEY36,rememberedView36):false;
}
if(typeof window!=='undefined')window.addEventListener('pagehide',saveCurrentView36);
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveCurrentView36();});

// Restore a valid saved view first; otherwise choose the representative before rendering.
let initialFile36={history:undefined,mind:undefined},initialFocus36={history:null,mind:null};
function hasSeenView36(m){return initialFile36[m]===fileView09[m];}
function prepareInitialFocus36(data,m){
  let file=fileView09[m],all=m==='mind'?mindSource33==='all':source==='all';
  if(initialFile36[m]===file)return null;
  let saved=rememberedView36.views.find(row=>row?.mode===m&&row?.file===file)?.view;
  if(validView36(saved,data,m)){
    if(m==='mind'){
      let index=mindSourceIndex33(data),key=typeof saved.source==='string'?saved.source:'all';
      if(key!=='all'&&!index.labels.has(key)&&key!=='unassigned')key='all';
      if(key!=='all'&&!mindSourceView33(data,key,index).concepts.some(row=>row.id===saved.selected))key='all';
      mindSource33=key;mindLayoutMode11=['auto','author','network','focus'].includes(saved.layout)?saved.layout:'auto';$('mindLayoutMode11').value=mindLayoutMode11;
      mindFocus11=data.concepts.some(row=>row.id===saved.focus)?saved.focus:saved.selected;
    }else{
      source=typeof saved.source==='string'&&[...historySourceGroups34.values()].some(group=>group.key===saved.source)?saved.source:'all';$('sourceFilter').value=source;
      $('importance').value=Number.isInteger(saved.importance)&&saved.importance>=0&&saved.importance<=5?String(saved.importance):'0';
      $('focusMode').value=saved.focusMode==='focus'?'focus':'all';$('focusDepth').value=['1','2','3','4'].includes(saved.depth)?saved.depth:'2';$('focusDepth').classList.toggle('hidden',$('focusMode').value!=='focus');
    }
    initialFile36[m]=file;initialFocus36[m]={file,id:saved.selected,restored:saved};return (m==='mind'?data.concepts:data.events).find(row=>row.id===saved.selected);
  }
  if(!all)return null;
  let nodes=m==='mind'?data.concepts:data.events.filter(row=>row.importance>=Number($('importance').value)),target=sourceRepresentative34(nodes,data.relations,m==='mind');
  if(!target)return null;
  if(m==='mind'&&mindLayoutMode11==='focus')mindFocus11=target.id;
  initialFile36[m]=file;initialFocus36[m]={file,id:target.id};return target;
}
function finishInitialFocus36(m){
  let pending=initialFocus36[m];initialFocus36[m]=null;if(!pending||pending.file!==fileView09[m])return false;
  if(pending.restored){
    let view=pending.restored,panel=$(m==='mind'?'mindPanel':'panel');if(['closed','half','full'].includes(view.panel))panel.dataset.state=view.panel;
    $(m==='mind'?'mindSheet':'sheetToggle').textContent=view.panel==='closed'?'펼치기 ↑':'접기 ↓';
    let viewport=m==='mind'?{w:ms.clientWidth,h:ms.clientHeight}:usable(),old=view.viewport,shift=old&&Number.isFinite(old.w)&&Number.isFinite(old.h)&&old.w>0&&old.w<=1e6&&old.h>0&&old.h<=1e6?{x:(viewport.w-old.w)/2,y:(viewport.h-old.h)/2}:{x:0,y:0},restored={x:view.camera.x+shift.x,y:view.camera.y+shift.y,k:view.camera.k};
    if(m==='mind'){mindCamera=restored;mindTransform();}else{camera=restored;updateCamera();}
    $(m==='mind'?'mindBody':'detailBody').scrollTop=Number.isFinite(view.scroll)&&view.scroll>=0?view.scroll:0;return true;
  }
  if(m==='mind'){if(mindSelected!==pending.id||!mindPositions.has(pending.id))return false;mindFlight(pending.id);}
  else{if(selected!==pending.id)return false;let p=positions.get(pending.id);if(!p)return false;let {w,h}=usable();center(p.x,p.y,.6*Math.max(.4,Math.min(1.15,w/440,h/320)),true);}
  return true;
}

let mindReturn35=null,mindEdgeHighlight35=null;
function clearMindEdge35(){
  if(!mindEdgeHighlight35)return;let {line,stroke,width}=mindEdgeHighlight35;line.setAttribute('stroke',stroke);line.setAttribute('stroke-width',width);mindEdgeHighlight35=null;
}
function highlightMindEdge35(relation){
  clearMindEdge35();let line=mw.querySelector('[data-relation-id="'+relation.id+'"] .mind-edge-line35');if(!line)return;
  mindEdgeHighlight35={line,stroke:mindEdgeStyle11(relation).color,width:String(mindEdgeStyle11(relation).width)};line.setAttribute('stroke','#e65a08');line.setAttribute('stroke-width',mindEdgeStyle11(relation).width+2);
}
function currentMindReturn35(saved){return !!saved&&saved.data===mindData&&saved.file===fileView09.mind&&saved.source===mindSource33&&saved.id===mindSelected&&saved.layout===mindLayoutMode11&&saved.result===mindResult11&&saved.world===mw.firstChild;}
const showConceptBefore35=showMind;
showMind=function(id){mindReturn35=null;clearMindEdge35();showConceptBefore35(id);};
function returnMindDetail35(){
  let saved=mindReturn35;mindReturn35=null;mindRelation=null;clearMindEdge35();
  if(!currentMindReturn35(saved)){drawMind();showMind(mindSelected);return;}
  let body=$('mindBody');body.replaceChildren();let fragment=document.createDocumentFragment();for(let node of saved.nodes)fragment.append(node);body.append(fragment);
  $('mindTitle').textContent=saved.title;$('mindMeta').textContent=saved.meta;$('mindPanel').dataset.state=saved.panel;$('mindSheet').textContent=saved.sheet;
  $('mindAiActions24')?.classList.toggle('hidden',saved.aiHidden);
  if(saved.focus?.isConnected)saved.focus.focus({preventScroll:true});body.scrollTop=saved.scroll;body.scrollLeft=saved.scrollLeft;
  if(mindCamera.x!==saved.camera.x||mindCamera.y!==saved.camera.y||mindCamera.k!==saved.camera.k){mindCamera={...saved.camera};mindTransform();}
}
showMindRelation=function(relation){
  if(!mindData.relations.some(row=>row.id===relation.id))return;
  let body=$('mindBody');
  if(!currentMindReturn35(mindReturn35))mindReturn35={data:mindData,file:fileView09.mind,source:mindSource33,id:mindSelected,layout:mindLayoutMode11,result:mindResult11,world:mw.firstChild,nodes:[...body.childNodes],title:$('mindTitle').textContent,meta:$('mindMeta').textContent,scroll:body.scrollTop,scrollLeft:body.scrollLeft,panel:$('mindPanel').dataset.state,sheet:$('mindSheet').textContent,camera:{...mindCamera},focus:body.contains(document.activeElement)?document.activeElement:null,aiHidden:$('mindAiActions24')?.classList.contains('hidden')??true};
  mindRelation=relation.id;highlightMindEdge35(relation);body.replaceChildren();let back=html('button','이전 상세보기','detail-back');back.type='button';back.onclick=returnMindDetail35;
  body.append(back,html('h3',relation.type),html('p',relation.description));let by=mindResult11?.graph.by;
  $('mindTitle').textContent=(by?.get(relation.from)?.title||mindData.concepts.find(c=>c.id===relation.from)?.title||'')+' — '+(by?.get(relation.to)?.title||mindData.concepts.find(c=>c.id===relation.to)?.title||'');$('mindMeta').textContent='개념 관계';body.scrollTop=0;
  if(mobile()){$('mindPanel').dataset.state='half';$('mindSheet').textContent='접기 ↓';}
};
