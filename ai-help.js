// AI help uses an explicit content allowlist, never rendered layout statistics or raw JSON.
'use strict';
const MIND_PROMPT_KEY24='nexus-ai-help-mind-template-v1';
function mindText24(value){return typeof value==='string'?value:'';}
function mindVariants24(row){return (Array.isArray(row?.interpretations)?row.interpretations:[]).filter(record=>record&&typeof record.text==='string').map(record=>'- '+record.text+(record.source?' (해석 출처: '+mindText24(record.source)+')':'')).join('\n');}
function mindEvidence24(row,data){
  let texts=[mindText24(row?.source),mindText24(row?.evidence)];
  for(let id of Array.isArray(row?.sources)?row.sources:[]){let source=(Array.isArray(data?.sources)?data.sources:[]).find(item=>item.id===id);if(source)texts.push([source.title,source.author,source.locator].filter(value=>typeof value==='string').join(' / '));}
  for(let record of [...(Array.isArray(row?.evidence_records)?row.evidence_records:[]),...(Array.isArray(row?.interpretations)?row.interpretations:[])])if(record&&typeof record==='object')texts.push([mindText24(record.text),mindText24(record.source),mindText24(record.evidence)].filter(Boolean).join(' / '));
  return [...new Set(texts.filter(Boolean))].join(' | ')||'등록된 자료 근거 없음';
}
function mindPromptValues24(data,id){
  let concept=data?.concepts?.find(row=>row.id===id);if(!concept)return null;
  let related=[],evidence=[concept.title+': '+mindEvidence24(concept,data)];
  for(let relation of data.relations||[]){if(relation.from!==id&&relation.to!==id)continue;let other=data.concepts.find(row=>row.id===(relation.from===id?relation.to:relation.from));if(!other)continue;
    let from=data.concepts.find(row=>row.id===relation.from),to=data.concepts.find(row=>row.id===relation.to),pair=relation.type==='대조'?from.title+' ↔ '+to.title:from.title+' → '+to.title;
    related.push('- 연결 개념: '+other.title+'\n  개념 설명: '+mindText24(other.description)+(mindVariants24(other)?'\n  추가 해석: '+mindVariants24(other):'')+'\n  관계 유형: '+mindText24(relation.type)+'\n  기록된 관계 방향: '+pair+'\n  관계 해설: '+mindText24(relation.description)+(mindVariants24(relation)?'\n  관계의 추가 해석: '+mindVariants24(relation):''));
    evidence.push(other.title+': '+mindEvidence24(other,data),pair+': '+mindEvidence24(relation,data));
  }
  return {'개념명':concept.title,'별칭':(Array.isArray(concept.aliases)?concept.aliases:[]).filter(value=>typeof value==='string').join(', ')||'등록된 별칭 없음','개념설명':mindText24(concept.description)+(mindVariants24(concept)?'\n자료의 추가 해석:\n'+mindVariants24(concept):''),'연결개념':related.join('\n\n')||'현재 파일에 등록된 연결 관계 없음. 실제로 관련 개념이 없다는 뜻은 아니며 자료 밖의 연결을 임의로 확정하지 마.','자료근거':[...new Set(evidence)].join('\n')};
}
function fillMindPrompt24(template,data,id){let values=mindPromptValues24(data,id);return values?template.replace(/\{([^{}]+)\}/g,(all,key)=>Object.hasOwn(values,key)?values[key]:all):'';}
function mindTemplateError24(template){
  if(!template.trim())return '프롬프트가 비어 있어.';
  for(let token of ['개념명','개념설명','연결개념'])if(!template.includes('{'+token+'}'))return '필수 변수가 없어: {'+token+'}';
  return '';
}
function storedMindTemplate24(storage,fallback){try{let saved=storage.getItem(MIND_PROMPT_KEY24);return saved&&!mindTemplateError24(saved)?saved:fallback;}catch{return fallback;}}

// UI integration.
let mindAiTemplate24=DEFAULT_MIND_PROMPT24,mindHelpConcept24=null;try{mindAiTemplate24=storedMindTemplate24(localStorage,DEFAULT_MIND_PROMPT24);}catch{}
function makeMindPrompt24(template=mindAiTemplate24){return fillMindPrompt24(template,mindData,mindHelpConcept24||mindSelected);}
function mindPromptPreview24(){let value=$('mindPromptTemplate24').value,error=mindTemplateError24(value);$('mindPromptMessage24').textContent=error||'필수 변수 확인 완료';$('mindPromptPreview24').value=makeMindPrompt24(value);$('mindPromptSave24').disabled=$('mindPromptCopy24').disabled=!!error;}
function setupMindAI24(){
  let title=$('mindTitle'),heading=html('div',undefined,'event-heading'),actions=$('aiActions').cloneNode(true);actions.id='mindAiActions24';actions.classList.remove('hidden');title.before(heading);heading.append(title,actions);
  let help=actions.querySelector('#aiHelp'),edit=actions.querySelector('#aiEdit');help.id='mindAiHelp24';help.title='선택 개념과 연결 관계의 해설 요청 프롬프트 복사';edit.id='mindAiEdit24';edit.setAttribute('aria-label','AI도움 프롬프트 편집');help.onclick=()=>{let text=makeMindPrompt24();if(text)copyPrompt(text);else toast('먼저 개념을 선택해.');};
  let editor=$('promptDialog').cloneNode(true);editor.id='mindPromptDialog24';for(let name of ['Template','Preview','Save','Reset','Copy','Message']){let node=editor.querySelector('#prompt'+name);if(node)node.id='mindPrompt'+name+'24';}for(let label of editor.querySelectorAll('label[for]'))label.htmlFor='mind'+label.htmlFor[0].toUpperCase()+label.htmlFor.slice(1)+'24';
  editor.querySelector('h2').textContent='MIND MAP AI도움 프롬프트 편집';editor.querySelector('p').textContent='개념 설명과 연결 관계의 해설 지침을 편집해. 변경은 이 브라우저의 MIND MAP에만 저장돼.';editor.querySelector('.prompt-tokens').textContent='필수 변수: {개념명}, {개념설명}, {연결개념} · 선택 변수: {별칭}, {자료근거}';editor.querySelector('label[for="mindPromptPreview24"]').firstChild.textContent='현재 개념으로 완성된 프롬프트';editor.querySelector('[data-close]').onclick=()=>editor.close();document.body.append(editor);
  edit.onclick=()=>{$('mindPromptTemplate24').value=mindAiTemplate24;mindPromptPreview24();editor.showModal();};$('mindPromptTemplate24').oninput=mindPromptPreview24;$('mindPromptReset24').onclick=()=>{$('mindPromptTemplate24').value=DEFAULT_MIND_PROMPT24;mindPromptPreview24();};
  $('mindPromptSave24').onclick=()=>{let value=$('mindPromptTemplate24').value;if(mindTemplateError24(value))return;mindAiTemplate24=value;let saved=true;try{localStorage.setItem(MIND_PROMPT_KEY24,value);}catch{saved=false;}editor.close();toast(saved?'MIND MAP AI도움 프롬프트 설정 저장 완료':'현재 페이지에만 적용했어. 저장 공간을 사용할 수 없어.');};$('mindPromptCopy24').onclick=()=>{let value=$('mindPromptTemplate24').value;if(!mindTemplateError24(value))copyPrompt(makeMindPrompt24(value));};
  let previousShow=showMind;showMind=function(id){previousShow(id);mindHelpConcept24=id;let valid=mindData.concepts.some(row=>row.id===id);actions.classList.toggle('hidden',!valid);help.disabled=edit.disabled=!valid;};
  let previousRelation=showMindRelation;showMindRelation=function(relation){previousRelation(relation);actions.classList.add('hidden');};
}
setupMindAI24();
