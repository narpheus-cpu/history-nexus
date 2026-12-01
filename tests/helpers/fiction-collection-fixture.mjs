// Synthetic, disposable contract/UI fixture. No real novel content.
export function makeCollection50(){
  const v=(chapter,label,person)=>({label,description:label+' · 기능 검사용 가상 데이터',status:'presented',known_from:{reader:chapter,...(person?{[person]:chapter}:{})},evidence:[{chapter,locator:'가상 장면',note:'독립 작품과 구간 누적 기능 검사'}]});
  const time=label=>({order:1,label,certainty:'explicit',reason:'가상 시연 내 순서'});
  return {schema_version:1,kind:'fiction',work:{id:'collection-demo50',title:'독립 단편 두 편 · 기능 시연',structure:'collection'},stories:[{id:'story_a',title:'첫 번째 독립 이야기'},{id:'story_b',title:'두 번째 독립 이야기'}],coverage:{through_chapter:'b2',complete:true},chapters:[
    {id:'a1',order:1,title:'A · 첫 구간',narration:'first',pov_ids:['a_person'],story_id:'story_a'},
    {id:'a2',order:2,title:'A · 다음 구간',narration:'third_limited',pov_ids:['a_person'],story_id:'story_a'},
    {id:'b1',order:3,title:'B · 첫 구간',narration:'first',pov_ids:['b_person'],story_id:'story_b'},
    {id:'b2',order:4,title:'B · 다음 구간',narration:'third_limited',pov_ids:['b_person'],story_id:'story_b'}],entities:[
    {id:'a_person',type:'person',versions:[v('a1','A 인물','a_person'),v('a2','A 인물의 변화','a_person')]},
    {id:'a_statement',type:'statement',versions:[{...v('a1','A의 발화자 추정'),attribution:{status:'estimated',candidates:['a_person'],reason:'가상 장면의 발화가 불명확함',reported_by:null,narrator_id:'a_person'}}]},
    {id:'a_event',type:'event',versions:[{...v('a2','A 사건','a_person'),story_time:time('A의 사건 시점')}]},
    {id:'b_person',type:'person',versions:[v('b1','B 인물','b_person')]},
    {id:'b_object',type:'object',versions:[v('b1','B 사물','b_person')]},
    {id:'b_event',type:'event',versions:[{...v('b2','B 사건','b_person'),story_time:time('B의 사건 시점')}]},
    {id:'b_question',type:'question',versions:[v('b1','B 의문')]}],relations:[
    {id:'a_speech',from:'a_person',to:'a_statement',kind:'speech',versions:[{...v('a1','A의 불확실 발화'),status:'inferred'}]},
    {id:'a_participation',from:'a_person',to:'a_event',kind:'participation',versions:[v('a2','A의 사건 관여','a_person')]},
    {id:'b_participation',from:'b_person',to:'b_event',kind:'participation',versions:[v('b2','B의 사건 관여','b_person')]},
    {id:'b_evidence',from:'b_object',to:'b_event',kind:'evidence',versions:[v('b2','B의 사건 근거','b_person')]}]};
}
