// FICTION v1: one contract drives validation, generation and chapter-safe views.
'use strict';
const Fiction40=(()=>{
  const ID='^[A-Za-z0-9_.:-]{1,100}$',id={type:'string',pattern:ID},text={type:'string',minLength:1},nullableID={anyOf:[id,{type:'null'}]},refs={type:'array',items:id,uniqueItems:true};
  const object=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
  const choice=values=>({type:'string',enum:values}),array=items=>({type:'array',items});
  const types=['person','event','place','object','statement','theme','question'],statuses=['presented','claimed','inferred','interpreted','disputed','refuted','uncertain'],kinds=['social','participation','location','evidence','speech','inner','theme','other'];
  const attribution=object({status:choice(['certain','estimated','unknown']),candidates:refs,reason:{type:'string'},reported_by:nullableID,narrator_id:nullableID});
  const storyTime=object({order:{anyOf:[{type:'number'},{type:'null'}]},label:text,certainty:choice(['explicit','estimated','unknown']),reason:{type:'string'},after:refs},['order','label','certainty','reason']);
  const evidence=object({chapter:id,locator:text,note:text});
  const version=object({label:text,description:{type:'string'},status:choice(statuses),known_from:{type:'object',required:['reader'],patternProperties:{[ID]:id},additionalProperties:false},evidence:{type:'array',minItems:1,items:evidence},attribution,story_time:storyTime},['label','description','status','known_from','evidence']);
  const schema={$schema:'https://json-schema.org/draft/2020-12/schema',title:'History Nexus FICTION v1',...object({schema_version:{const:1},kind:{const:'fiction'},work:object({id,title:text,author:{type:'string'},genre:{type:'string'},structure:choice(['single','collection'])},['id','title']),coverage:object({through_chapter:id,complete:{type:'boolean'},notes:{type:'string'}},['through_chapter','complete']),chapters:{type:'array',minItems:1,items:object({id,order:{type:'integer',minimum:1},title:text,narration:choice(['first','third_limited','third_omniscient','mixed','other','unknown']),pov_ids:refs,story_id:id},['id','order','title','narration','pov_ids'])},stories:{type:'array',minItems:1,items:object({id,title:text})},entities:array(object({id,type:choice(types),versions:{type:'array',minItems:1,items:version}})),relations:array(object({id,from:id,to:id,kind:choice(kinds),versions:{type:'array',minItems:1,items:version}}))},['schema_version','kind','work','coverage','chapters','entities','relations'])};
  function shape(value,s,path,errors){
    const fail=message=>errors.push(path+': '+message);
    if(s.anyOf){if(!s.anyOf.some(option=>{let found=[];shape(value,option,path,found);return !found.length;}))fail('값 형식을 확인해');return;}
    if(s.const!==undefined&&value!==s.const)fail('필수 값은 '+s.const);
    if(s.type){let valid=s.type==='null'?value===null:s.type==='array'?Array.isArray(value):s.type==='object'?value!==null&&typeof value==='object'&&!Array.isArray(value):s.type==='integer'?Number.isInteger(value):s.type==='number'?typeof value==='number'&&Number.isFinite(value):typeof value===s.type;if(!valid){fail(s.type+' 형식 필요');return;}}
    if(s.enum&&!s.enum.includes(value))fail('허용 값: '+s.enum.join(', '));
    if(typeof value==='string'){if(s.minLength&&value.trim().length<s.minLength)fail('빈 문자열 불가');if(s.pattern&&!new RegExp(s.pattern).test(value))fail('ID는 영문·숫자·._:- 1~100자');}
    if(typeof value==='number'&&s.minimum!==undefined&&value<s.minimum)fail('최솟값 '+s.minimum);
    if(Array.isArray(value)){if(s.minItems&&value.length<s.minItems)fail('최소 '+s.minItems+'개 필요');if(s.uniqueItems&&new Set(value.map(x=>JSON.stringify(x))).size!==value.length)fail('중복 항목');if(s.items)value.forEach((item,i)=>shape(item,s.items,path+'['+i+']',errors));}
    if(value&&typeof value==='object'&&!Array.isArray(value)){
      for(let key of s.required||[])if(!Object.hasOwn(value,key))fail('필수 필드 누락: '+key);
      for(let [key,item] of Object.entries(value)){let sub=s.properties?.[key]||Object.entries(s.patternProperties||{}).find(([pattern])=>new RegExp(pattern).test(key))?.[1];if(sub)shape(item,sub,path+'.'+key,errors);else if(s.additionalProperties===false)fail('정의되지 않은 필드: '+key);}
    }
  }
  const isCollection=data=>data?.work?.structure==='collection';
  function storyAt(data,cutoff){return isCollection(data)?[...data.chapters].filter(c=>c.order<=cutoff).sort((a,b)=>a.order-b.order).at(-1)?.story_id||null:null;}
  function scopedChapters(data,cutoff){let story=storyAt(data,cutoff);return data.chapters.filter(c=>!isCollection(data)||!!story&&c.story_id===story);}
  const chapters=data=>new Map(data.chapters.map(ch=>[ch.id,ch.order]));
  const when=(version,perspective,orders)=>orders.get(version.known_from[perspective])??Infinity;
  function active(record,cutoff,perspective,orders){return record.versions.filter(v=>when(v,'reader',orders)<=cutoff&&when(v,perspective,orders)<=cutoff).sort((a,b)=>when(a,perspective,orders)-when(b,perspective,orders)||when(a,'reader',orders)-when(b,'reader',orders)).at(-1)||null;}
  function validate(data){
    let errors=[],warnings=[];shape(data,schema,'$',errors);if(errors.length)return {errors,warnings};
    const orders=chapters(data),entities=new Map(),all=new Set(),chapterOrders=new Set();
    if(isCollection(data)){if(!data.stories?.length)errors.push('collection은 stories 목록이 필요해.');for(let story of data.stories||[]){if(all.has(story.id)||story.id==='reader')errors.push('수록 작품 ID 중복 또는 예약어: '+story.id);all.add(story.id);}}
    else if(data.stories!==undefined||data.chapters.some(c=>c.story_id!==undefined))errors.push('stories/story_id를 쓰려면 work.structure를 collection으로 표시해.');
    for(let chapter of data.chapters){if(all.has(chapter.id))errors.push('중복 ID: '+chapter.id);all.add(chapter.id);if(chapterOrders.has(chapter.order))errors.push('챕터 order 중복: '+chapter.order);chapterOrders.add(chapter.order);}
    for(let record of [...data.entities,...data.relations]){if(all.has(record.id)||record.id==='reader')errors.push('중복 또는 예약 ID: '+record.id);all.add(record.id);}
    for(let entity of data.entities)entities.set(entity.id,entity);
    const person=id=>entities.get(id)?.type==='person',reference=(id,context,type)=>{if(!entities.has(id)||(type&&entities.get(id)?.type!==type))errors.push(context+': 없는 '+(type||'요소')+' ID '+id);};
    if(!orders.has(data.coverage.through_chapter)||orders.get(data.coverage.through_chapter)!==Math.max(...orders.values()))errors.push('coverage.through_chapter는 포함된 마지막 챕터여야 해.');
    for(let ch of data.chapters)for(let id of ch.pov_ids)reference(id,'chapters.pov_ids','person');
    for(let record of [...data.entities,...data.relations]){
      if(record.from){reference(record.from,record.id+'.from');reference(record.to,record.id+'.to');if(record.from===record.to)errors.push(record.id+': 자기 자신과의 관계 불가');}
      let seen=new Set();for(let v of record.versions){
        let first=orders.get(v.known_from.reader);if(seen.has(first))errors.push(record.id+': 같은 공개 챕터의 버전 중복');seen.add(first);
        for(let [viewer,ch] of Object.entries(v.known_from)){if(!orders.has(ch))errors.push(record.id+': 없는 챕터 '+ch);if(viewer!=='reader'&&!person(viewer))errors.push(record.id+': 관점은 reader 또는 인물 ID여야 해: '+viewer);}
        for(let e of v.evidence){if(!orders.has(e.chapter))errors.push(record.id+': 근거 챕터 없음 '+e.chapter);else if(orders.get(e.chapter)>first)errors.push(record.id+': 공개 시점 뒤의 근거를 앞 버전에 넣을 수 없어.');}
        if(record.type==='statement'&&!v.attribution)errors.push(record.id+': 진술에는 attribution 필수');
        if(v.attribution){let a=v.attribution;for(let id of a.candidates)reference(id,record.id+'.attribution.candidates','person');for(let key of ['reported_by','narrator_id'])if(a[key]!==null)reference(a[key],record.id+'.'+key,'person');
          if(a.status==='certain'&&a.candidates.length!==1)errors.push(record.id+': 확정 발화자는 한 명이어야 해.');if(a.status==='estimated'&&(!a.candidates.length||!a.reason.trim()))errors.push(record.id+': 추정 발화자는 후보와 추정 근거 필수');if(a.status==='unknown'&&a.candidates.length)errors.push(record.id+': 미상은 candidates를 비워 둬.');if(a.status!=='certain')warnings.push(record.id+': 발화자 '+(a.status==='estimated'?'추정':'미상')+' — 지식·믿음 자동 확정 금지');}
        if(record.type==='event'&&!v.story_time)errors.push(record.id+': 사건 버전에는 story_time 필수');
        if(v.story_time){let t=v.story_time;if(t.order!==null&&t.certainty==='unknown')errors.push(record.id+': 순서를 배치했다면 explicit 또는 estimated로 표시해.');if(t.certainty==='estimated'&&!t.reason.trim())errors.push(record.id+': 시간순 추정 근거 필수');for(let id of t.after||[]){reference(id,record.id+'.story_time.after','event');if(id===record.id)errors.push(record.id+': 사건이 자기 자신보다 뒤일 수 없어.');}}
        if(v.status==='inferred'||v.status==='interpreted')warnings.push(record.id+': '+(v.status==='inferred'?'추정':'해석')+'을 사실과 구분해 표시');
      }
    }
    if(isCollection(data)){
      const stories=new Set((data.stories||[]).map(s=>s.id)),chapterStory=new Map(data.chapters.map(c=>[c.id,c.story_id])),owners=new Map();
      for(let ch of data.chapters)if(!stories.has(ch.story_id))errors.push(ch.id+': 유효한 story_id가 필요해.');
      for(let story of data.stories||[])if(!data.chapters.some(c=>c.story_id===story.id))errors.push(story.id+': 수록 작품에는 구간이 하나 이상 필요해.');
      let ended=new Set(),last=null;for(let ch of [...data.chapters].sort((a,b)=>a.order-b.order)){if(ch.story_id!==last){if(ended.has(ch.story_id))errors.push('수록 작품 구간이 교차해: '+ch.story_id);if(last)ended.add(last);last=ch.story_id;}}
      for(let r of [...data.entities,...data.relations]){let ids=new Set(r.versions.map(v=>chapterStory.get(v.known_from.reader)));if(ids.size!==1||!stories.has([...ids][0]))errors.push(r.id+': 한 요소/관계의 버전은 같은 수록 작품 안에 있어야 해.');owners.set(r.id,[...ids][0]);}
      const same=(id,owner,context)=>{if(owners.has(id)&&owners.get(id)!==owner)errors.push(context+': 독립 작품 사이의 참조를 연결할 수 없어: '+id);};
      for(let ch of data.chapters)for(let id of ch.pov_ids)same(id,ch.story_id,'chapters.pov_ids');
      for(let r of [...data.entities,...data.relations]){let owner=owners.get(r.id);if(r.from){same(r.from,owner,r.id);same(r.to,owner,r.id);}for(let v of r.versions){for(let [viewer,ch] of Object.entries(v.known_from)){if(chapterStory.get(ch)!==owner)errors.push(r.id+': known_from은 같은 수록 작품의 구간만 참조해.');if(viewer!=='reader')same(viewer,owner,r.id+'.known_from');}for(let e of v.evidence)if(chapterStory.get(e.chapter)!==owner)errors.push(r.id+': 근거는 같은 수록 작품 안에 있어야 해.');if(v.attribution){for(let id of [...v.attribution.candidates,v.attribution.reported_by,v.attribution.narrator_id].filter(Boolean))same(id,owner,r.id+'.attribution');}for(let id of v.story_time?.after||[])same(id,owner,r.id+'.after');}}
    }
    if(errors.length)return {errors:[...new Set(errors)],warnings:[...new Set(warnings)]};
    for(let ch of data.chapters){
      let cut=ch.order,view=project(data,cut,'reader'),by=new Map(view.entities.map(e=>[e.id,e]));
      for(let edge of view.relations)if(!by.has(edge.from)||!by.has(edge.to))errors.push(edge.id+': 관계 공개 전에 양쪽 요소가 공개돼야 해.');
      for(let edge of view.relations.filter(e=>e.kind==='speech')){let target=by.get(edge.to),a=target?.version.attribution;if(target?.type!=='statement'||!person(edge.from))errors.push(edge.id+': speech는 인물→진술이어야 해.');else if(edge.version.status==='presented'&&!(a?.status==='certain'&&a.candidates[0]===edge.from))errors.push(edge.id+': 추정·미상 발화자를 확정 발화 관계로 만들 수 없어.');else if(a?.status!=='certain'&&!['inferred','uncertain','disputed','refuted'].includes(edge.version.status))errors.push(edge.id+': 불확실 발화 관계는 inferred/uncertain/disputed/refuted로 표시해.');}
      for(let event of view.entities.filter(e=>e.type==='event'))for(let previous of event.version.story_time.after||[]){let before=by.get(previous);if(!before)errors.push(event.id+': 시간 선행 사건이 아직 공개되지 않았어.');else if(before.version.story_time?.order!==null&&event.version.story_time.order!==null&&before.version.story_time.order>event.version.story_time.order)errors.push(event.id+': story_time.order와 after의 선후관계가 충돌해.');}
      try{timeline(data,cut,'reader');}catch(error){errors.push(error.message);}
    }
    return {errors:[...new Set(errors)],warnings:[...new Set(warnings)]};
  }
  function project(data,cutoff,perspective='reader'){
    const orders=new Map(scopedChapters(data,cutoff).map(ch=>[ch.id,ch.order])),entities=data.entities.flatMap(e=>{let v=active(e,cutoff,perspective,orders);return v?[{id:e.id,type:e.type,version:v}]:[];}),visible=new Set(entities.map(e=>e.id));
    const relations=data.relations.flatMap(e=>{let v=active(e,cutoff,perspective,orders);return v?[{id:e.id,from:e.from,to:e.to,kind:e.kind,version:v}]:[];});
    return {entities,relations,perspective,cutoff,orders,visible,story_id:storyAt(data,cutoff)};
  }
  function safeView(data,cutoff,perspective='reader'){let v=project(data,cutoff,perspective);v.relations=v.relations.filter(e=>v.visible.has(e.from)&&v.visible.has(e.to));return v;}
  function timeline(data,cutoff,perspective='reader'){
    let view=safeView(data,cutoff,perspective),events=view.entities.filter(e=>e.type==='event'),by=new Map(events.map(e=>[e.id,e])),pending=new Map(events.map(e=>[e.id,new Set((e.version.story_time?.after||[]).filter(id=>by.has(id)))])),out=[];
    const priority=(a,b)=>(a.version.story_time?.order??Infinity)-(b.version.story_time?.order??Infinity)||a.id.localeCompare(b.id);
    while(pending.size){let ready=[...pending.keys()].filter(id=>!pending.get(id).size).map(id=>by.get(id)).sort(priority);if(!ready.length)throw Error('사건 시간순 after에 순환이 있어.');let first=ready[0];out.push(first);pending.delete(first.id);for(let list of pending.values())list.delete(first.id);}
    return out;
  }
  function changes(data,cutoff,perspective='reader'){
    let previous=Math.max(0,...scopedChapters(data,cutoff).filter(c=>c.order<cutoff).map(c=>c.order)),before=safeView(data,previous,perspective),after=safeView(data,cutoff,perspective),old=new Map([...before.entities,...before.relations].map(row=>[row.id,row]));
    return new Set([...after.entities,...after.relations].filter(row=>!old.has(row.id)||JSON.stringify(old.get(row.id).version)!==JSON.stringify(row.version)).map(row=>row.id));
  }
  const labels={person:'인물',event:'사건',place:'장소',object:'사물·단서',statement:'진술',theme:'주제·내면',question:'의문·가설',presented:'사실로 제시',claimed:'진술·주장',inferred:'추정',interpreted:'해석',disputed:'충돌·논쟁',refuted:'반박됨',uncertain:'미확정',explicit:'명시된 시간순',estimated:'추정',unknown:'순서 미상'};
  function timelineRows(data,cutoff,perspective='reader'){
    let view=safeView(data,cutoff,perspective),by=new Map(view.entities.map(e=>[e.id,e])),chapterBy=new Map(data.chapters.map(c=>[c.id,c])),events=timeline(data,cutoff,perspective);
    return [['표시 순서','소설 속 시점','사건','내용','관련 인물','장소','정보 상태','시간순 확실성','시간순 배치 근거','공개 챕터','자료 근거'],...events.map((event,i)=>{
      let v=event.version,t=v.story_time,neighbors=view.relations.filter(r=>r.from===event.id||r.to===event.id).map(r=>by.get(r.from===event.id?r.to:r.from)).filter(Boolean),names=type=>[...new Set(neighbors.filter(n=>n.type===type).map(n=>n.version.label))].join(' · ');
      return [i+1,t.label,v.label,v.description,names('person'),names('place'),labels[v.status],labels[t.certainty]+(t.order===null?' · 순서 미정':''),t.reason||(t.certainty==='unknown'?'본문에서 선후관계를 확인할 수 없음':'본문의 명시 순서'),chapterBy.get(v.known_from.reader)?.title||'',v.evidence.map(e=>(chapterBy.get(e.chapter)?.title||'')+' · '+e.locator+' · '+e.note).join('\n')];
    })];
  }
  return {schema,isCollection,storyAt,scopedChapters,types,statuses,kinds,labels,validate,safeView,active,chapters,timeline,timelineRows,changes};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Fiction40;
