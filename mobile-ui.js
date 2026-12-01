// Responsive controls: the original controls and their handlers are returned to
// their exact desktop positions whenever a sheet closes or the viewport widens.
'use strict';
const mobileQuery38=matchMedia('(max-width:760px)');
let mobileOpen38='',mobilePortals38=[],mobileTrigger38=null;
const mobileStyle38=html('style');
mobileStyle38.textContent=`
.mobile-root38{display:none}
@media(max-width:760px){
 body>header{display:none!important}
 .main{height:100dvh!important;position:relative}
 .map,.mind-map{height:100%;width:100%}
 .toolbar,.mind-toolbar,.axis-label,.legend,.mini,.status,.mind-layout-caption11{display:none!important}
 .mobile-root38{display:block;position:fixed;inset:0;z-index:10;pointer-events:none}
 .mobile-context38,.mobile-filters38,.mobile-dock38,.mobile-sheet38{pointer-events:auto}
 .mobile-context38{position:absolute;top:max(10px,env(safe-area-inset-top));left:12px;max-width:calc(100% - 24px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:#142033;color:white;border:0;border-radius:24px;box-shadow:0 3px 14px #14203325;padding:11px 16px;font-size:13px}
 .mobile-filters38{position:absolute;top:calc(max(10px,env(safe-area-inset-top)) + 48px);left:12px;max-width:calc(100% - 24px);font-size:11px;padding:6px 10px;border-radius:16px;background:#fff4e8;color:#9b400b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .mobile-dock38{position:absolute;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;gap:5px;padding:5px;border-radius:24px;background:#142033;box-shadow:0 4px 18px #14203330}
 .mobile-dock38 button{border:0;background:transparent;color:white;min-width:64px;min-height:40px;padding:8px 14px;border-radius:20px;font-size:13px}
 .mobile-dock38 button[aria-expanded=true]{background:#e65a08}
 .mobile-sheet38{position:absolute;bottom:calc(72px + env(safe-area-inset-bottom));left:10px;right:10px;max-height:calc(100dvh - 145px);overflow:auto;overscroll-behavior:contain;border:1px solid #dce3ed;border-radius:18px;background:white;box-shadow:0 8px 35px #14203330;padding:16px}
 .mobile-sheet38 h2{font-size:16px;margin:0 60px 15px 0}
 .mobile-close38{position:absolute;right:12px;top:9px;min-height:38px}
 .mobile-sheet38 .app-tabs{width:auto;order:initial;margin-bottom:14px}
 .mobile-sheet38 .app-tab{flex:1;font-size:13px;min-height:42px}
 .mobile-sheet38 .header-tools10{display:flex;flex-wrap:wrap;gap:8px}
 .mobile-sheet38 .header-tools10 button{min-height:44px;flex:1;white-space:normal}
 .mobile-sheet38 .header-search10{height:auto}.mobile-sheet38 .search{position:relative;height:44px;min-width:0}
 .mobile-sheet38 .search input{font-size:16px;min-width:0;max-width:none!important;width:100%}
 .mobile-sheet38 .search>button{display:block;min-height:42px}
 .mobile-sheet38 .suggest{position:static;max-height:40dvh;overflow:auto;grid-column:1/-1}
 .mobile-sheet38 .search:has(.suggest:not(.hidden)){height:auto;display:grid;grid-template-columns:1fr auto}
 .mobile-sheet38 .toolbar,.mobile-sheet38 .mind-toolbar{position:static;display:flex!important;flex-wrap:wrap;max-width:none;pointer-events:auto;margin:0;gap:10px}
 .mobile-sheet38 .toolbar select,.mobile-sheet38 .mind-toolbar select{max-width:100%!important;flex:1 1 100%;min-height:44px;font-size:14px}
 .mobile-sheet38 .toolbar button,.mobile-sheet38 .mind-toolbar button{min-height:42px;font-size:14px}
 .mobile-sheet38 #minus,.mobile-sheet38 #plus,.mobile-sheet38 #mindMinus,.mobile-sheet38 #mindPlus{display:none}
 .mobile-sheet38 .axis-label,.mobile-sheet38 .legend,.mobile-sheet38 .status,.mobile-sheet38 .mind-layout-caption11{display:block!important;position:static;max-width:none;margin:14px 0 0;font-size:12px}
 .panel,.mind-panel{bottom:calc(68px + env(safe-area-inset-bottom));left:10px;right:10px;width:auto;max-height:none;border-radius:16px;z-index:5;padding-bottom:0;box-sizing:border-box;overflow:hidden}
 .panel[data-state=closed],.panel[data-view=relation][data-state=closed],.mind-panel[data-state=closed]{height:52px!important}
 .panel[data-state=half],.mind-panel[data-state=half]{height:43dvh}
 .panel[data-state=full],.mind-panel[data-state=full]{height:calc(100dvh - 138px - env(safe-area-inset-top) - env(safe-area-inset-bottom))}
 .panel-head,.mind-panel .panel-head{padding:12px 88px 10px 14px;touch-action:pan-y;min-height:50px;flex-shrink:0}
 .handle{display:none}.sheet-toggle,.mind-sheet{position:absolute;right:10px;top:9px;margin:0;font-size:11px;padding:7px;min-height:32px}
 .event-heading h2,.mind-panel h2,.panel[data-view=relation] .event-heading h2{font-size:17px;line-height:26px;margin:0;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .panel[data-state=closed] .ai-actions,.panel[data-state=closed] #detailDate,.panel[data-state=closed] #detailBack,.mind-panel[data-state=closed] #mindMeta,.mind-panel[data-state=closed] .ai-actions{display:none!important}
 .panel .panel-content,.mind-panel .panel-content{overflow:auto;min-height:0;overscroll-behavior:contain}
 .ai-status{bottom:130px}.mobile-sheet38 [hidden]{display:none!important}
}
`;
document.head.append(mobileStyle38);
const mobileRoot38=html('div',undefined,'mobile-root38');mobileRoot38.id='mobileRoot38';
const mobileContext38=html('button','지도 · JSON 선택 ▾','mobile-context38');
mobileContext38.type='button';mobileContext38.setAttribute('aria-label','지도와 JSON 선택');
const mobileFilters38=html('button',undefined,'mobile-filters38 hidden');mobileFilters38.type='button';
const mobileDock38=html('nav',undefined,'mobile-dock38');mobileDock38.setAttribute('aria-label','지도 도구');
const mobileSheet38=html('section',undefined,'mobile-sheet38 hidden');mobileSheet38.id='mobileSheet38';mobileSheet38.setAttribute('role','region');mobileSheet38.setAttribute('aria-labelledby','mobileSheetTitle38');
const mobileSheetTitle38=html('h2');mobileSheetTitle38.id='mobileSheetTitle38';
const mobileClose38=html('button','닫기','mobile-close38');mobileClose38.type='button';mobileClose38.setAttribute('aria-label','지도 도구 닫기');
const mobileContent38=html('div');mobileSheet38.append(mobileSheetTitle38,mobileClose38,mobileContent38);
mobileRoot38.append(mobileContext38,mobileFilters38,mobileDock38,mobileSheet38);document.body.append(mobileRoot38);
const mobileButtons38=new Map([['context',mobileContext38]]);
for(let [key,label] of [['search','검색'],['view','보기'],['more','···']]){let button=html('button',label);button.type='button';button.setAttribute('aria-label',key==='more'?'더보기':label);mobileDock38.append(button);mobileButtons38.set(key,button);}
for(let [key,button] of mobileButtons38){button.setAttribute('aria-controls','mobileSheet38');button.setAttribute('aria-expanded','false');button.onclick=()=>openMobile38(key,button);}
mobileFilters38.onclick=()=>openMobile38('view',mobileFilters38);
function closeMobile38(restoreFocus=false){
  if(!mobileOpen38)return;
  for(let {node,marker} of mobilePortals38){marker.replaceWith(node);}mobilePortals38=[];
  mobileSheet38.classList.add('hidden');mobileOpen38='';
  for(let button of mobileButtons38.values())button.setAttribute('aria-expanded','false');
  if(restoreFocus&&mobileTrigger38?.isConnected)mobileTrigger38.focus({preventScroll:true});mobileTrigger38=null;
}
function openMobile38(key,trigger){
  if(!mobileQuery38.matches||loadingActive35)return;
  if(mobileOpen38===key){closeMobile38(true);return;}
  closeMobile38();mobileOpen38=key;mobileTrigger38=trigger;
  let mind=mode==='mind',selectors={context:['.app-tabs','.header-data10'],search:['.header-search10'],view:[mind?'.mind-toolbar':'.toolbar',mind?'.mind-layout-caption11':'.axis-label',mind?'.mind-map .legend':'.map .legend',...(mind?[]:['#status'])],more:['.header-tools10']};
  mobileSheetTitle38.textContent=({context:'지도 · JSON 선택',search:'검색',view:'보기 · 출처와 표시',more:'관리 · 설정'})[key];
  for(let selector of selectors[key]){let node=document.querySelector(selector);if(!node)continue;let marker=document.createComment('mobile control position');node.before(marker);mobilePortals38.push({node,marker});mobileContent38.append(node);}
  mobileSheet38.classList.remove('hidden');mobileButtons38.get(key)?.setAttribute('aria-expanded','true');
  let input=key==='search'?$(mind?'mindSearch':'search'):null;(input||mobileClose38).focus({preventScroll:true});
}
mobileClose38.onclick=()=>closeMobile38(true);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&mobileOpen38){event.preventDefault();closeMobile38(true);}},true);
function syncMobile38(){
  let mind=mode==='mind',picker=$('jsonViewSelect'),label=picker?.selectedOptions[0]?.textContent||'JSON 선택';
  mobileContext38.textContent=(mind?'MIND MAP':'HISTORY NEXUS')+' · '+label+' ▾';
  let sourcePicker=$(mind?'mindSourceFilter33':'sourceFilter'),labels=[];
  if(sourcePicker&&sourcePicker.value!=='all')labels.push(sourcePicker.selectedOptions[0]?.textContent||'출처 선택');
  if(!mind&&Number($('importance').value)>0)labels.push('★'.repeat(Number($('importance').value))+' 이상');
  if(!mind&&$('focusMode').value==='focus')labels.push('인과 집중');
  mobileFilters38.textContent=labels.join(' · ');mobileFilters38.classList.toggle('hidden',!labels.length);
}
document.addEventListener('change',()=>syncMobile38());
const syncFilesBefore38=syncFileUI09;syncFileUI09=function(...args){let result=syncFilesBefore38(...args);syncMobile38();return result;};
function rememberSizeMobile38(){resizeViewport38={...size(),mw:ms.clientWidth,mh:ms.clientHeight,narrow:mobile()};}
const switchBefore38=switchMode;switchMode=function(...args){closeMobile38();let result=switchBefore38(...args);rememberSizeMobile38();syncMobile38();return result;};
const finishLoadingBefore38=finishLoading35;finishLoading35=function(...args){let result=finishLoadingBefore38(...args);rememberSizeMobile38();return result;};
function peekMobile38(m){
  if(!mobileQuery38.matches)return;
  if(m==='mind'){$('mindPanel').dataset.state='closed';$('mindSheet').textContent='펼치기 ↑';}else sheet('closed');
  closeMobile38();syncMobile38();
}
const focusBefore38=focus;focus=function(...args){let result=focusBefore38(...args);peekMobile38('history');return result;};
const selectMindBefore38=selectMind;selectMind=function(...args){let result=selectMindBefore38(...args);peekMobile38('mind');return result;};
function mindSheetState38(state){$('mindPanel').dataset.state=state;$('mindSheet').textContent=state==='closed'?'펼치기 ↑':state==='half'?'전체 ↑':'접기 ↓';}
$('mindSheet').onclick=()=>mindSheetState38(({closed:'half',half:'full',full:'closed'})[$('mindPanel').dataset.state]);
let mindSwipe38=null;
const mindHead38=$('mindPanel').querySelector('.panel-head');
mindHead38.addEventListener('pointerdown',event=>{if(!mobileQuery38.matches||event.target.closest('button'))return;mindSwipe38=event.clientY;mindHead38.setPointerCapture(event.pointerId);});
mindHead38.addEventListener('pointerup',event=>{if(mindSwipe38===null)return;let delta=event.clientY-mindSwipe38;mindSwipe38=null;let state=$('mindPanel').dataset.state;if(delta<-25)mindSheetState38(state==='closed'?'half':'full');else if(delta>25)mindSheetState38(state==='full'?'half':'closed');else if(state==='closed')mindSheetState38('half');});
mindHead38.addEventListener('pointercancel',()=>{mindSwipe38=null;});
for(let canvas of [svg,ms]){
  let pointers=new Map();
  canvas.addEventListener('pointerdown',event=>{if(mobileQuery38.matches&&event.button===0)pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});});
  canvas.addEventListener('pointermove',event=>{let start=pointers.get(event.pointerId);if(start&&(pointers.size>1||Math.hypot(event.clientX-start.x,event.clientY-start.y)>5)){closeMobile38();}});
  for(let eventName of ['pointerup','pointercancel'])window.addEventListener(eventName,event=>pointers.delete(event.pointerId));
  canvas.addEventListener('click',event=>{if(!mobileQuery38.matches||event.target.closest('.node,.edge,.mind-node,.mind-edge,.mind-cluster11'))return;closeMobile38();sheet('closed');mindSheetState38('closed');});
}
mobileRoot38.addEventListener('click',event=>{if(event.target.closest('.header-tools10 button'))closeMobile38();});
mobileQuery38.addEventListener('change',()=>{closeMobile38();syncMobile38();});
// The initial loader starts before this script creates the mobile controls.
// Mirror its inert state here; subsequent loads also include this root.
function lockMobile38(){mobileRoot38.inert=loadingActive35;mobileRoot38.setAttribute('aria-busy',String(loadingActive35));}
new MutationObserver(lockMobile38).observe($('loadingPanel35'),{attributes:true,attributeFilter:['class']});lockMobile38();syncMobile38();
