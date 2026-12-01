import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../ui-runtime.js',import.meta.url),'utf8'),html=await readFile(new URL('../index.html',import.meta.url),'utf8');
assert.equal(html.match(/<script id="uiRuntime35">\n([\s\S]*?)\n<\/script>/)?.[1],source,'Rebuild standalone UI runtime');
class Element{
  constructor(text=''){this.textContent=text;this.childNodes=[];this.attributes=new Map();this.dataset={};this.scrollTop=0;this.scrollLeft=0;this.inert=false;this.isConnected=true;this.classes=new Set();this.classList={add:(...names)=>names.forEach(name=>this.classes.add(name)),remove:(...names)=>names.forEach(name=>this.classes.delete(name)),contains:name=>this.classes.has(name),toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)};}
  setAttribute(key,value){this.attributes.set(key,String(value));}getAttribute(key){return this.attributes.get(key)??null;}removeAttribute(key){this.attributes.delete(key);}
  append(...nodes){for(const node of nodes){if(node.fragment){this.append(...node.childNodes);node.childNodes=[];}else{node.isConnected=true;this.childNodes.push(node);}}}
  replaceChildren(...nodes){for(const node of this.childNodes)node.isConnected=false;this.childNodes=[];this.append(...nodes);}
  contains(node){return this.childNodes.includes(node);}focus(){document.activeElement=this;}
}
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
const header=new Element(),main=new Element();header.setAttribute('aria-busy','false');
const document={visibilityState:'visible',activeElement:header,querySelectorAll:()=>[header,main],createDocumentFragment:()=>Object.assign(new Element(),{fragment:true})};
const line=new Element();line.setAttribute('stroke','#aaa');line.setAttribute('stroke-width','2');const mw={firstChild:{},querySelector:()=>line};
const frames=[];let draws=0,details=0,transforms=0,selectedFiles=[],initCalls=0;
const data={concepts:[{id:'a',title:'A'},{id:'b',title:'B'}],relations:[{id:'ab',from:'a',to:'b',type:'영향',description:'관계 설명'}]};
const context={document,$,setTimeout,structuredClone,requestAnimationFrame:callback=>frames.push(callback),init07:async()=>{initCalls++;},showMind(){details++;},drawMind(){draws++;},mindTransform(){transforms++;},html:(_tag,text)=>new Element(text),mindEdgeStyle11:()=>({color:'#aaa',width:2}),mobile:()=>true,mw,mindData:data,fileView09:{mind:'fileA'},mindSource33:'all',mindSelected:'a',mindRelation:null,mindLayoutMode11:'author',mindResult11:{graph:{by:new Map(data.concepts.map(row=>[row.id,row]))}},mindCamera:{x:10,y:20,k:.8},shelf:{mind:[]},parts:()=>({pub:{file_catalog:{files:[]}}}),applyScope10(key,m){selectedFiles.push([key,m]);}};
vm.createContext(context);const run=expression=>vm.runInContext(expression,context);run(source);
function concept(){const button=new Element('관계 해설');button.onclick=()=>{button.clicked=true;};$('mindBody').replaceChildren(new Element('개념 설명'),button);$('mindTitle').textContent='A';$('mindMeta').textContent='분야';$('mindBody').scrollTop=350;$('mindBody').scrollLeft=12;$('mindPanel').dataset.state='full';$('mindSheet').textContent='접기 ↓';$('mindAiActions24').classList.remove('hidden');document.activeElement=button;return button;}
const relation=data.relations[0];context.relation=relation;
let button=concept(),nodes=[...$('mindBody').childNodes];run('showMindRelation(relation)');$('mindAiActions24').classList.add('hidden');
assert.equal(draws,0,'Opening relation must not rebuild the entire graph');assert.equal(details,0);assert.equal($('mindPanel').dataset.state,'half');assert.equal($('mindBody').scrollTop,0);
assert.equal(line.getAttribute('stroke'),'#e65a08');run('returnMindDetail35()');
assert.equal(draws,0,'Back must not redraw the map');assert.equal(details,0,'Back must reuse the complete existing detail including ruler/AI wrappers');
assert.deepEqual($('mindBody').childNodes,nodes);assert.equal($('mindBody').scrollTop,350);assert.equal($('mindBody').scrollLeft,12);assert.equal($('mindPanel').dataset.state,'full');assert.equal($('mindTitle').textContent,'A');assert(!$('mindAiActions24').classList.contains('hidden'));assert.equal(transforms,0,'Unchanged camera requires no graph traversal');button.onclick();assert(button.clicked,'Existing event handlers survive detachment');assert.equal(document.activeElement,button);assert.equal(line.getAttribute('stroke'),'#aaa');
// Relation-to-relation navigation preserves the original concept, not the last relation panel.
concept();nodes=[...$('mindBody').childNodes];run('showMindRelation(relation);showMindRelation(relation)');context.mindCamera={x:90,y:80,k:.3};run('returnMindDetail35()');assert.deepEqual($('mindBody').childNodes,nodes);assert.equal(context.mindCamera.x,10);assert.equal(transforms,1);
// Changing file, source, data, selected concept, mode, layout result or rendered world invalidates the retained panel.
for(const change of [()=>context.fileView09.mind+='x',()=>context.mindSource33+='x',()=>context.mindData={...context.mindData},()=>context.mindSelected=context.mindSelected==='a'?'b':'a',()=>context.mindLayoutMode11+='x',()=>context.mindResult11={...context.mindResult11},()=>mw.firstChild={}]){
  concept();run('showMindRelation(relation)');change();const before=draws;run('returnMindDetail35()');assert.equal(draws,before+1,'Stale panels cannot replace current file/source content');
}
const flush=async()=>{for(const callback of frames.splice(0))callback();await new Promise(resolve=>setTimeout(resolve,0));await Promise.resolve();};
// Initial loading is visible before any loader runs and has no artificial minimum display time.
let startup=run('init07()');assert.equal(initCalls,0);assert.equal(main.inert,true);assert.equal(header.inert,true);assert.equal(main.getAttribute('aria-busy'),'true');assert(!$('loadingPanel35').classList.contains('hidden'));await flush();await startup;assert.equal(initCalls,1);
context.large={concepts:{length:30000},relations:{length:45000}};run("loadedFile35('mind',large)");assert($('loadingDetail35').textContent.includes('30,000개 개념'));run('finishLoading35()');assert($('loadingPanel35').classList.contains('hidden'));assert.equal(main.inert,false);assert.equal(main.getAttribute('aria-busy'),null);assert.equal(header.getAttribute('aria-busy'),'false');
// File application waits until after the loading UI has had a paint opportunity.
let opening=run("openSelectedFile35('online:A','mind','테스트 JSON')");assert.equal(selectedFiles.length,0);await flush();assert.equal(selectedFiles.length,0);await flush();await opening;assert.deepEqual(selectedFiles,[['online:A','mind']]);assert.equal(main.inert,false);
// Errors release the controls, retain the message and do not leave the app blocked forever.
context.applyScope10=()=>{throw Error('검증 실패 — 원본 유지');};opening=run("openSelectedFile35('online:A','mind','실패 테스트')");const rejected=assert.rejects(opening,/검증 실패/);await flush();await flush();await rejected;assert.equal(main.inert,false);assert($('loadingDetail35').textContent.includes('원본 유지'));assert(!$('loadingClose35').classList.contains('hidden'));$('loadingClose35').onclick();assert($('loadingPanel35').classList.contains('hidden'));
// A stale asynchronous selection cannot apply or hide a newer operation's indicator.
context.applyScope10=key=>selectedFiles.push(key);opening=run("openSelectedFile35('online:old','mind','이전 작업')");run("beginLoading35('새 작업')");await flush();await opening;assert.equal(selectedFiles.length,1);assert.equal(run('loadingActive35'),true);run('finishLoading35()');
assert(html.indexOf('id="loadingPanel35"')<html.indexOf('<script>'),'Loading UI exists before large embedded data/scripts');assert(!html.match(/id="loadingProgress35"[^>]*\bvalue=/),'Unknown progress remains indeterminate');
console.log('PASS: back restores original DOM/handlers/scroll/panel/AI/camera with zero normal redraws; stale-view protection; visible loading before work, real counts, paint ordering, failure unlock and stale-operation guards.');
