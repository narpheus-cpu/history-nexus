import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../mind-layout.js',import.meta.url),'utf8');
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
assert.equal(html.match(/<script id="mindLayout11">\n([\s\S]*?)\n<\/script>/)?.[1],source,'Rebuild standalone HTML');
const lines=html.split(/\r?\n/),context={structuredClone};vm.createContext(context);
vm.runInContext(lines.filter(l=>/^function (stable|keepVariant|assertSafeData08|mergeMind)\(/.test(l)||/^const norm=/.test(l)).join('\n'),context);
vm.runInContext(source.split('// UI integration.')[0],context);
const run=(expression,values={})=>{Object.assign(context,values);return vm.runInContext(expression,context);};
const plain=value=>JSON.parse(JSON.stringify(value));
const node=(id,props={})=>({id,title:id,description:'description',...props});
const edge=(id,from,to,strength=3)=>({id,from,to,strength,type:'영향',description:'description'});
const data={schema_version:1,kind:'mindmap',concepts:[node('root',{is_core:true,centrality:5,importance:2,cluster:'A'}),node('weak',{importance:5,cluster:'A'}),node('strong',{cluster:'A'}),node('second',{cluster:'B'}),node('isolated',{cluster:'B'})],relations:[edge('r1','root','weak',1),edge('r2','root','strong',5),edge('r3','strong','second',5)]};
let result=run("layoutMind11(data,{mode:'author'})",{data});
assert.equal(result.root,'root','Author assessment, not importance or first-array ID');
assert.equal(result.positions.get('weak').hop,1);assert.equal(result.positions.get('second').hop,2);assert.equal(result.positions.get('isolated').hop,null);
assert(result.positions.get('strong').radius<result.positions.get('weak').radius,'Stronger same-hop relation is closer');
assert(result.positions.get('second').radius>result.positions.get('weak').radius,'Second hop cannot look direct');
let focused=run("layoutMind11(data,{mode:'focus',focus:'second'})");assert.equal(focused.root,'second');assert.equal(focused.positions.get('root').hop,2);
assert(run('mindSize11(data.concepts[1]).w>mindSize11(data.concepts[0]).w'),'Importance controls size separately from center');
let shuffled={...data,concepts:[...data.concepts].reverse(),relations:[...data.relations].reverse()};
let again=run("layoutMind11(shuffled,{mode:'author'})",{shuffled});
assert.deepEqual(plain([...again.positions]),plain([...result.positions]),'Stable under array order changes');
let overview=run("layoutMind11(data,{mode:'network',overview:true})");assert.equal(overview.clusters.length,2);assert.notEqual(overview.clusters[0].root,overview.clusters[1].root);
let hierarchy={schema_version:1,kind:'mindmap',concepts:[node('parent'),node('root',{is_core:true,parent_ids:['parent']}),node('child',{parent_ids:['root']})],relations:[]};
let layered=run("layoutMind11(hierarchy,{mode:'author'})",{hierarchy});assert(layered.positions.get('parent').y<0);assert(layered.positions.get('child').y>0);
const empty={schema_version:1,kind:'mindmap',concepts:[],relations:[]};
assert.equal(run('mergeMind(empty,data)',{empty}).errors.length,0);
for(let [key,value] of [['importance',6],['centrality',0],['parent_ids',['missing']],['is_core','yes'],['cluster',{}],['layout_profiles',{}]]){
  let invalid=structuredClone(data);invalid.concepts[0][key]=value;assert(run('mergeMind(empty,invalid)',{invalid}).errors.length,key+' invalid should be rejected');
}
let invalid=structuredClone(data);invalid.relations[0].strength=2.5;assert(run('mergeMind(empty,invalid)',{invalid}).errors.length);
invalid=structuredClone(hierarchy);invalid.concepts[0].parent_ids=['child'];assert(run('mergeMind(empty,invalid)',{invalid}).errors.some(e=>e.includes('순환')));
let legacy={schema_version:1,kind:'mindmap',concepts:[node('z'),node('a')],relations:[edge('l','z','a')]};delete legacy.relations[0].strength;
let upgraded=run('upgradeMind11(legacy)',{legacy});assert.equal(legacy.concepts[0].importance,undefined,'Upgrade must preserve original input');assert(upgraded.concepts.every(c=>c.importance===3&&c.layout_origin==='network_fallback'));assert.equal(upgraded.relations[0].strength,3);
assert.deepEqual(plain(run('upgradeMind11(upgraded)',{upgraded})),plain(upgraded),'Migration must be idempotent');assert.equal(run('mergeMind(empty,legacy)').errors.length,0,'Old JSON remains valid');
assert.equal(run('layoutMind11(empty).positions.size'),0);
let labels=run('placeMindLabels11(Array.from({length:22},()=>({x:195,y:350})),390,685)');assert(labels.every(l=>!l.hidden));for(let [i,a] of labels.entries())for(let b of labels.slice(i+1))assert(Math.abs(a.x-b.x)>=118||Math.abs(a.y-b.y)>=39,'Mobile field annotations must not overlap');
let tree={schema_version:1,kind:'mindmap',concepts:Array.from({length:40},(_,i)=>node('t'+i,{is_core:i===0,parent_ids:i?['t'+Math.floor((i-1)/3)]:[],cluster:'tree'})),relations:[]};let treeLayout=run("layoutMind11(tree,{mode:'author'})",{tree});for(let c of tree.concepts)for(let p of c.parent_ids)assert(treeLayout.positions.get(c.id).y>treeLayout.positions.get(p).y,'Parents stay above descendants');
let authored={...upgraded,concepts:upgraded.concepts.map(c=>({...c,importance:1,centrality:2,is_core:false,layout_origin:'author_assessed'}))};let replaced=run('mergeMind(upgraded,authored)',{authored});assert.equal(replaced.errors.length,0);assert.equal(replaced.out.concepts[0].importance,1);assert.equal(replaced.out.concepts[0].layout_origin,'author_assessed');assert(replaced.out.concepts[0].layout_profiles.length>=2);
const many={schema_version:1,kind:'mindmap',concepts:Array.from({length:144},(_,i)=>node('n'+String(i).padStart(3,'0'),{importance:i%5+1,cluster:'cluster'+i%4,is_core:i===0})),relations:Array.from({length:143},(_,i)=>edge('e'+i,'n000','n'+String(i+1).padStart(3,'0'),i%5+1))};
let start=performance.now(),large=run("layoutMind11(many,{mode:'author'})",{many});
for(let [id,p] of large.positions){assert(Number.isFinite(p.x)&&Number.isFinite(p.y));for(let [other,q] of large.positions){if(id>=other)continue;let a=run('mindSize11(c)',{c:many.concepts.find(c=>c.id===id)}),b=run('mindSize11(c)',{c:many.concepts.find(c=>c.id===other)});assert(Math.abs(p.x-q.x)>(a.w+b.w)/2+5||Math.abs(p.y-q.y)>(a.h+b.h)/2+5,'Node overlap: '+id+' '+other);}}
console.log('PASS: semantic roots, weighted hop distance, hierarchy, multiple field centers, stable order, legacy migration, validation and 144-node non-overlap ('+Math.round(performance.now()-start)+' ms including assertions).');
// Exercise actual migration storage path and failure behavior without touching browser user data.
const migration=source.slice(source.indexOf('async function migrateMindShelf11(){'),source.indexOf('function setupMindLayout11(){'));
Object.assign(context,{shelfReady08:true,shelf:{version:1,history:[{id:'h',patch:{secret:'private'}}],mind:[{id:'m',name:'book',active:false,patch:legacy}],rulers:[{id:'r'}]},mindMigrationNotice11:'',checkShelf07(){},async applyShelf07(next){context.shelf=next;},console:{warn(){}}});vm.runInContext(migration,context);
await run('migrateMindShelf11()');assert.deepEqual(plain(context.shelf.mind_layout_originals_v1[0].patch),legacy);assert.equal(context.shelf.mind[0].active,false);assert.equal(context.shelf.history[0].patch.secret,'private');assert.equal(context.shelf.rulers[0].id,'r');
let saved=plain(context.shelf);await run('migrateMindShelf11()');assert.deepEqual(plain(context.shelf),saved);
context.shelf={version:1,history:[],mind:[{id:'m',name:'book',active:true,patch:legacy}]};context.applyShelf07=async()=>{throw Error('disk full');};saved=plain(context.shelf);await run('migrateMindShelf11()');assert.deepEqual(plain(context.shelf),saved,'Storage failure must retain original snapshot');
assert(html.includes('importance')&&html.includes('parent_ids')&&html.includes('strength'));
const emptyUI=new Map();Object.assign(context,{readMindData34:()=>empty,mindLayoutData34:null,dataFor:()=>empty,refreshMindSources33:data=>data,$:id=>{if(!emptyUI.has(id))emptyUI.set(id,{value:'all',textContent:'stale',replaceChildren(){}});return emptyUI.get(id);},mindMode11:()=> 'network',mindCacheKey11:'',mindFocus11:null,mindResult11:null,mindData:empty,mindSelected:'deleted',mindPositions:new Map(),mw:{replaceChildren(){}},T(){},Option:class{},mindTransform(){}});
vm.runInContext(source.slice(source.indexOf('drawMind=function(){'),source.indexOf('const selectMindLegacy11=')),context);run('drawMind()');assert.equal(emptyUI.get('mindVisible11').textContent,'전체 0개 개념 · 0개 관계');assert.equal(context.mindSelected,null);
console.log('PASS: actual migration retains original JSON, inactive flags and other collections; repeat/failure do not overwrite originals.');
const inputIndex=process.argv.indexOf('--backup');if(inputIndex!==-1){let backup=JSON.parse(await readFile(process.argv[inputIndex+1],'utf8'));for(let file of backup.mind){let upgraded=run('upgradeMind11(personal)',{personal:file.patch}),layout=run("layoutMind11(personal,{mode:'focus',focus:personal.concepts[0]?.id})",{personal:upgraded});assert.equal(layout.positions.size,file.patch.concepts.length);assert.equal(upgraded.relations.length,file.patch.relations.length);assert.equal(run('mergeMind(empty,personal)').errors.length,0);let ps=[...layout.positions];for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){let [a,p]=ps[i],[b,q]=ps[j],ca=upgraded.concepts.find(c=>c.id===a),cb=upgraded.concepts.find(c=>c.id===b),sa=run('mindSize11(c)',{c:ca}),sb=run('mindSize11(c)',{c:cb});assert(Math.abs(p.x-q.x)>(sa.w+sb.w)/2||Math.abs(p.y-q.y)>(sa.h+sb.h)/2,'Personal map overlap');}console.log('PASS: existing private file read-only check: '+file.patch.concepts.length+' concepts / '+file.patch.relations.length+' relations; complete finite, non-overlapping layout.');}}
