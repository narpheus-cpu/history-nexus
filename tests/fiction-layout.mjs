import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url),L=require('../fiction-layout.js'),F=require('../fiction-core.js');
const node=(id,type='person',description='등장 요소')=>({id,type,version:{label:id,description,status:'presented',evidence:[]}});
const edge=(id,from,to,label=id,status='presented',evidence=[])=>({id,from,to,kind:'social',version:{label,status,evidence}});
function check(nodes,edges,root){
  let g=L.layout(nodes,edges,root),r=L.routes(nodes,edges,g.positions),cards=nodes.map(n=>({...g.positions.get(n.id),w:236,h:94})),labels=[...r.values()].map(r=>r.label);
  assert.equal(g.positions.size,nodes.length);
  for(let [i,a] of cards.entries())for(let b of cards.slice(i+1))assert(!L.overlap(a,b,10),'Cards must have breathing room');
  for(let [i,a] of labels.entries()){for(let b of labels.slice(i+1))assert(!L.overlap(a,b,8),'Relationship boxes must not overlap');for(let b of cards)assert(!L.overlap(a,b,10),'Relationship boxes must avoid cards');}
  assert.deepEqual([...g.positions],[...L.layout([...nodes].reverse(),[...edges].reverse(),root).positions],'Input order must not reshuffle positions');
  return {g,r};
}
let nodes=[node('ema','person','이 소설의 주인공이다.'),node('naoto'),node('clue','object'),node('weak'),node('isolated','place')];
let edges=[edge('father','ema','naoto','아버지–딸'),edge('daughter','naoto','ema','딸–아버지'),edge('clue','ema','clue','발견한 단서'),edge('weak','ema','weak','불확실한 관계','uncertain')];
let {g,r}=check(nodes,edges);let oldSpacing=L.layout(nodes,edges,undefined,1);for(let [id,p] of g.positions){assert(Math.abs(p.x-oldSpacing.positions.get(id).x*1.5)<1e-9);assert(Math.abs(p.y-oldSpacing.positions.get(id).y*1.5)<1e-9);} // Card dimensions stay fixed; only center distances expand.
assert.equal(g.root,'ema');assert.deepEqual(g.positions.get('ema'),{x:0,y:0});assert.notEqual(r.get('father').d,r.get('daughter').d,'Opposite directions need separate lanes');
assert.equal(check(nodes,edges,'clue').g.root,'clue','Objects can become the exploration center');
assert.equal(L.layout(nodes,edges,'hidden-future-person').root,'ema','Hidden preferred roots must fall back without disclosing them');
let many=Array.from({length:55},(_,i)=>node('n'+i,i%4?'person':'object',i===0?'주인공이다.':'다른 요소'));
let dense=[];for(let i=1;i<many.length;i++){dense.push(edge('r'+i,'n0','n'+i,'관계가 긴 인물과 사건의 연결을 보여 주는 관계명 '+i));if(i>2)dense.push(edge('cross'+i,'n'+i,'n'+(i-1)));}
check(many,dense);check([],[]);check([node('alone')],[]);
let strongNodes=[node('root','person','주인공'),node('strong'),node('weak')],strongEdges=[edge('s1','root','strong'),edge('s2','root','strong'),edge('s3','root','strong'),edge('w','root','weak')],strong=L.layout(strongNodes,strongEdges);
assert(Math.hypot(...Object.values(strong.positions.get('strong')))<Math.hypot(...Object.values(strong.positions.get('weak'))),'Repeated strong connections should pull the neighbor inward');
assert.equal(L.weight(edge('a','x','y','', 'presented',[{chapter:'1',locator:'p1'},{chapter:'1',locator:'p1'}])),L.weight(edge('a','x','y','','presented',[{chapter:'1',locator:'p1'}])),'Duplicate citations must not inflate frequency');
let source=await readFile(new URL('../index.html',import.meta.url),'utf8'),layout=await readFile(new URL('../fiction-layout.js',import.meta.url),'utf8');assert(source.includes(layout));
let book=JSON.parse(await readFile(new URL('../data/fiction.json',import.meta.url),'utf8')).files[0].patch;
for(let ch of book.chapters){let view=F.safeView(book,ch.order,'reader'),{g}=check(view.entities,view.relations);if(ch.order===5){let direct=[...g.adj.get(g.root).keys()].map(id=>g.positions.get(id));assert(Math.min(...direct.map(p=>p.x))<-100&&Math.max(...direct.map(p=>p.x))>100&&Math.min(...direct.map(p=>p.y))<-100&&Math.max(...direct.map(p=>p.y))>100,'Dense branches must surround the center instead of collapsing onto one side');}}
console.log('PASS: protagonist/centrality and manual roots, weighted radial distance, deterministic layouts, separate bidirectional lanes, long/dense label collision avoidance, empty/disconnected graphs and each spoiler-gated chapter.');
