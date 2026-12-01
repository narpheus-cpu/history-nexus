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
  let token=beginLoading35(label+' 여는 중');
  try{await paintLoading35();if(token!==loadingToken35)return;setLoading35('JSON 검사 · 연결 확인 · 화면 배치 중',selectedCount35(key,m));await paintLoading35();if(token!==loadingToken35)return;applyScope10(key,m);finishLoading35(token);}
  catch(error){finishLoading35(token,error);throw error;}
}
$('loadingClose35').onclick=()=>$('loadingPanel35').classList.add('hidden');
const initBefore35=init07;
init07=async function(){beginLoading35('HISTORY NEXUS · MIND MAP 데이터 읽는 중');await paintLoading35();return initBefore35();};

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
