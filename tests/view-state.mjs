import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const runtime=await readFile(new URL('../ui-runtime.js',import.meta.url),'utf8'),mind=await readFile(new URL('../mind-layout.js',import.meta.url),'utf8'),html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const node=(id,importance,extra={})=>({id,title:id,description:'PRIVATE_CONTENT',importance,...extra}),data={events:[node('a',5),node('b',4),node('c',1),node('d',1)],concepts:[node('a',5),node('b',4),node('c',1),node('d',1)],relations:[{id:'ab',from:'a',to:'b',strength:1},{id:'bc',from:'b',to:'c',strength:5},{id:'bd',from:'b',to:'d',strength:5}]};
const before=JSON.stringify(data),plain=value=>JSON.parse(JSON.stringify(value));
function setup(seed=null){
  const elements=new Map(),listeners=new Map(),store=new Map();if(seed)store.set('nexus-view-state-v1',structuredClone(seed));
  const $=id=>{if(!elements.has(id))elements.set(id,{value:'all',textContent:'',dataset:{state:'half'},scrollTop:0,classes:new Set(),classList:{toggle(name,on){const row=elements.get(id);on?row.classes.add(name):row.classes.delete(name);}}});return elements.get(id);};
  let viewport={w:1000,h:800},draws=0,updates=0;
  const context={structuredClone,mergeMind(){},readStore:(key,fallback)=>structuredClone(store.get(key)??fallback),writeStore(key,value){store.set(key,structuredClone(value));return true;},window:{addEventListener:(key,fn)=>listeners.set(key,fn)},document:{visibilityState:'visible',addEventListener:(key,fn)=>listeners.set(key,fn)},$,loadingActive35:false,shelfReady08:true,mode:'history',fileView09:{history:'online:A',mind:'online:M'},source:'all',mindSource33:'all',mindLayoutMode11:'auto',mindFocus11:null,historySourceGroups34:new Map(),db:data,mindData:data,selected:'a',mindSelected:'a',camera:{x:10,y:20,k:.8},mindCamera:{x:30,y:40,k:.9},positions:new Map(data.events.map(row=>[row.id,{x:100,y:200}])),mindPositions:new Map(data.concepts.map(row=>[row.id,{x:100,y:200}])),ms:{clientWidth:1000,clientHeight:800},usable:()=>viewport,center(x,y,k){context.camera={x:viewport.w/2-x*k,y:viewport.h/2-y*k,k};},updateCamera(){updates++;},mindTransform(){updates++;},cancelAnimationFrame(){},mindFrame:0,mobile:()=>viewport.w<760,currentMindReturn35:()=>false,mindReturn35:null,config:{token:'SECRET_TOKEN'},draw(){draws++;},showEvent(){},E:id=>data.events.find(row=>row.id===id),visible:()=>true,history:[],hi:0};
  vm.createContext(context);const run=code=>vm.runInContext(code,context);run(mind.split('// UI integration.')[0]);
  run(runtime.slice(runtime.indexOf('const VIEW_KEY36='),runtime.indexOf('let mindReturn35=')));
  run(html.split('\n').find(line=>line.startsWith('function mindFlight(id)')));
  run(html.split('\n').find(line=>line.startsWith('function focus(id,')));
  $('importance').value='0';$('focusMode').value='all';$('focusDepth').value='2';
  return {context,run,$,store,listeners,viewport(value){viewport=value;context.ms.clientWidth=value.w;context.ms.clientHeight=value.h;},counts:()=>({draws,updates})};
}
// First use: rank the entire selected JSON and center it without a second map render.
let env=setup();let target=env.run("prepareInitialFocus36(db,'history')");assert.equal(target.id,'b');env.context.selected=target.id;assert(env.run("finishInitialFocus36('history')"));assert.equal(env.context.camera.k,.69);assert.equal(env.counts().draws,0);
target=env.run("prepareInitialFocus36(mindData,'mind')");assert.equal(target.id,'b');env.context.mindSelected=target.id;env.run("finishInitialFocus36('mind')");assert.equal(env.context.mindCamera.k,.69);assert.equal(env.run("prepareInitialFocus36(mindData,'mind')"),null,'Existing view is not repeatedly recentered');
// Every normal card focus is 60% of the previous scale, after the original bounds are applied.
for(const viewport of [{w:1000,h:800},{w:360,h:600}]){env.viewport(viewport);env.run("focus('a')");assert(Math.abs(env.context.camera.k-.6*Math.max(.4,Math.min(1.15,viewport.w/440,viewport.h/320)))<1e-12);env.run("mindFlight('a')");assert(Math.abs(env.context.mindCamera.k-.6*Math.max(.65,Math.min(1.15,viewport.w/370)))<1e-12);}
// Save only view metadata, including the active mode, per-file selection and exact custom scale.
env=setup();env.context.selected='a';env.context.camera={x:-123,y:456,k:.91};env.$('detailBody').scrollTop=210;env.$('panel').dataset.state='full';assert(env.run('saveCurrentView36()'));
env.context.mode='mind';env.context.mindSelected='c';env.context.mindCamera={x:321,y:-654,k:.37};env.context.mindLayoutMode11='network';env.context.mindFocus11='a';env.$('mindBody').scrollTop=345;env.$('mindPanel').dataset.state='half';env.listeners.get('pagehide')();
let saved=env.store.get('nexus-view-state-v1');assert.equal(saved.mode,'mind');assert.equal(saved.views.length,2);assert(!JSON.stringify(saved).includes('PRIVATE_CONTENT'));assert(!JSON.stringify(saved).includes('SECRET_TOKEN'));assert(!JSON.stringify(saved).includes('relations'));
// A new page restores the remembered mode, selected concept and custom camera; it does not shrink it again.
env=setup(saved);env.run('restoreStartupMode36()');assert.equal(env.context.mode,'mind');target=env.run("prepareInitialFocus36(mindData,'mind')");assert.equal(target.id,'c');assert.equal(env.context.mindLayoutMode11,'network');assert.equal(env.context.mindFocus11,'a');env.context.mindSelected=target.id;env.run("finishInitialFocus36('mind')");assert.deepEqual(plain(env.context.mindCamera),{x:321,y:-654,k:.37});assert.equal(env.$('mindBody').scrollTop,345);assert.equal(env.counts().draws,0);
target=env.run("prepareInitialFocus36(db,'history')");assert.equal(target.id,'a');env.context.selected=target.id;env.run("finishInitialFocus36('history')");assert.deepEqual(plain(env.context.camera),{x:-123,y:456,k:.91});assert.equal(env.$('detailBody').scrollTop,210);assert.equal(env.$('panel').dataset.state,'full');
// Changed viewport keeps the same world center and exact remembered scale.
env=setup(saved);env.viewport({w:800,h:600});target=env.run("prepareInitialFocus36(db,'history')");env.context.selected=target.id;env.run("finishInitialFocus36('history')");assert.deepEqual(plain(env.context.camera),{x:-223,y:356,k:.91});
// Missing/deleted card, corrupt camera or missing file safely fall back to the representative.
for(const change of [view=>view.selected='deleted',view=>view.camera.k=0,view=>view.camera.x=Infinity]){const invalid=structuredClone(saved);change(invalid.views[0].view);env=setup(invalid);assert.equal(env.run("prepareInitialFocus36(db,'history')").id,'b');}
env=setup(saved);env.context.fileView09.history='online:new';assert.equal(env.run("prepareInitialFocus36(db,'history')").id,'b');
// Empty files and restricted sources retain safe behavior; no invented fallback card.
env=setup();env.context.empty={events:[],concepts:[],relations:[]};assert.equal(env.run("prepareInitialFocus36(empty,'history')"),null);env.context.source='specific';assert.equal(env.run("prepareInitialFocus36(db,'history')"),null);
// Saving during unfinished initialization cannot overwrite a good snapshot.
env=setup(saved);env.context.loadingActive35=true;assert.equal(env.run('saveCurrentView36()'),false);assert.deepEqual(env.store.get('nexus-view-state-v1'),saved);env.context.loadingActive35=false;env.context.shelfReady08=false;assert.equal(env.run('saveCurrentView36()'),false);
env=setup();env.context.document.visibilityState='hidden';env.listeners.get('visibilitychange')();assert(env.store.has('nexus-view-state-v1'));
// UI hooks choose before rendering, finalize after fitting and preserve the view on normal mode return.
assert(html.includes("prepareInitialFocus36(db,'history')"));assert(mind.includes("prepareInitialFocus36(mindData,'mind')"));assert(html.includes("if(!finishInitialFocus36('mind')&&!hasSeenView36('mind'))mindFit()"));assert(html.includes('restoreStartupMode36();syncFileUI09(true)'));
assert.equal(JSON.stringify(data),before,'View saving/restoration must never change original JSON');
// Repeated concept details must not revalidate/materialize the same large historical JSON.
const links={events:[{id:'h1',title:'A',aliases:['공통 이름'],concept_id:'shared'},{id:'h2',title:'B',aliases:['공통 이름'],concept_id:'shared'},{id:'h3',title:'C',aliases:[]}]};
let materializations=0,pub={},loc={},snapshot={};const linkContext={parts:()=>({pub,loc}),shelf:snapshot,fileView09:{history:'online:A'},norm:value=>String(value).trim().toLowerCase(),dataFor(){materializations++;return links;}};vm.createContext(linkContext);const linkRun=code=>vm.runInContext(code,linkContext);
linkRun(runtime.slice(runtime.indexOf('let historyLinks36='),runtime.indexOf('const VIEW_KEY36=')));
assert.deepEqual(plain(linkRun("linkHistory({history_id:'h2'})")).map(row=>row.id),['h2']);assert.equal(linkRun("linkHistory({history_id:'missing',title:'A'}).length"),0);
assert.deepEqual(plain(linkRun("linkHistory({concept_id:'shared'})")).map(row=>row.id),['h1','h2']);assert.deepEqual(plain(linkRun("linkHistory({title:'공통 이름',aliases:['A']})")).map(row=>row.id),['h1','h2']);
for(let i=0;i<100;i++)linkRun("linkHistory({title:'C'})");assert.equal(materializations,1);
pub={};linkRun("linkHistory({title:'C'})");loc={};linkRun("linkHistory({title:'C'})");linkContext.shelf={};linkRun("linkHistory({title:'C'})");linkContext.fileView09.history='online:B';linkRun("linkHistory({title:'C'})");assert.equal(materializations,5,'Every input boundary invalidates the historical lookup');
console.log('PASS: initial all-source representatives, exact 60% focus scales, last mode/card/custom camera/scroll restore, viewport adaptation, per-file isolation, invalid/missing fallback, close/background saves and no data/credential persistence.');
console.log('PASS: indexed history links preserve explicit IDs/common IDs/exact aliases/namesakes/order and avoid 100 repeated full materializations; input changes invalidate cache.');
