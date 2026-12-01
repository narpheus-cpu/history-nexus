import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../mobile-ui.js',import.meta.url),'utf8'),built=await readFile(new URL('../index.html',import.meta.url),'utf8');
assert.equal(built.match(/<script id="mobileUI38">\n([\s\S]*?)\n<\/script>/)?.[1],source);
class Node{
  constructor(text='',cls=''){this.textContent=text;this.children=[];this.attrs=new Map();this.dataset={state:'closed'};this.listeners=new Map();this.isConnected=true;this.classes=new Set(cls.split(' '));this.classList={add:(...v)=>v.forEach(x=>this.classes.add(x)),remove:(...v)=>v.forEach(x=>this.classes.delete(x)),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x),contains:x=>this.classes.has(x)};}
  append(...nodes){for(const n of nodes){n.detach();n.parent=this;this.children.push(n);}}
  detach(){if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);}
  before(n){n.detach();let index=this.parent.children.indexOf(this);n.parent=this.parent;this.parent.children.splice(index,0,n);}
  replaceWith(n){n.detach();let index=this.parent.children.indexOf(this);n.parent=this.parent;this.parent.children.splice(index,1,n);this.parent=null;}
  setAttribute(k,v){this.attrs.set(k,v);}getAttribute(k){return this.attrs.get(k)??null;}
  addEventListener(k,fn){if(!this.listeners.has(k))this.listeners.set(k,[]);this.listeners.get(k).push(fn);}
  fire(k,event={}){for(const fn of this.listeners.get(k)||[])fn(event);}
  querySelector(){return this.head;}
  focus(){document.activeElement=this;}
  closest(){return null;}
}
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,new Node());return elements.get(id);};
const header=new Node(),map=new Node(),mindMap=new Node(),nodes=new Map();
for(let [selector,parent] of [['.app-tabs',header],['.header-data10',header],['.header-search10',header],['.header-tools10',header],['.toolbar',map],['.axis-label',map],['.map .legend',map],['#status',map],['.mind-toolbar',mindMap],['.mind-layout-caption11',mindMap],['.mind-map .legend',mindMap]]){const node=selector==='#status'?$('status'):new Node();parent.append(node);nodes.set(selector,node);}
$('mindPanel').head=new Node();$('jsonViewSelect').selectedOptions=[{textContent:'파일 A'}];$('importance').value='0';$('focusMode').value='all';for(let id of ['sourceFilter','mindSourceFilter33']){$(id).value='all';$(id).selectedOptions=[{textContent:'모든 출처'}];}
const document=new Node();document.head=new Node();document.body=new Node();document.createComment=()=>new Node();document.querySelector=selector=>nodes.get(selector);const window=new Node();const query=new Node();query.matches=true;let changes=0;
const context={document,window,$,html:(_tag,text,cls)=>new Node(text,cls),matchMedia:()=>query,loadingActive35:false,finishLoading35(){},mode:'history',syncFileUI09(){changes++;},switchMode(m){context.mode=m;},focus(){context.camera.k=.42;},selectMind(){context.mindCamera.k=.31;$('mindPanel').dataset.state='half';},sheet:state=>{$('panel').dataset.state=state;},svg:new Node(),ms:Object.assign(new Node(),{clientWidth:390,clientHeight:844}),mobile:()=>query.matches,size:()=>({w:390,h:844}),resizeViewport38:{},camera:{x:12,y:34,k:.8},mindCamera:{x:56,y:78,k:.7},MutationObserver:class{constructor(fn){this.fn=fn;}observe(){this.fn();}}};
vm.createContext(context);const run=code=>vm.runInContext(code,context);run(source);
const originalHeader=[...header.children],originalMap=[...map.children];const toolbar=nodes.get('.toolbar');toolbar.onclick=()=>changes++;
run("openMobile38('view',mobileFilters38)");assert.equal(toolbar.parent,run('mobileContent38'));assert.equal(run('mobileOpen38'),'view');
run("openMobile38('search',mobileButtons38.get('search'))");assert.deepEqual(map.children,originalMap);assert.equal(document.activeElement,$('search'));
run('closeMobile38(true)');assert.deepEqual(header.children,originalHeader);assert.deepEqual(map.children,originalMap);toolbar.onclick();assert.equal(changes,1,'Original handlers survive moving controls');
run("openMobile38('context',mobileContext38)");query.matches=false;query.fire('change');assert.equal(run('mobileOpen38'),'');assert.deepEqual(header.children,originalHeader,'Widening restores exact desktop node order and identity');
run("openMobile38('view',mobileFilters38)");assert.equal(run('mobileOpen38'),'','Desktop cannot open mobile tools');
context.loadingActive35=true;query.matches=true;run("openMobile38('view',mobileFilters38);lockMobile38()");assert.equal(run('mobileOpen38'),'');assert.equal(run('mobileRoot38.inert'),true);
context.loadingActive35=false;run('lockMobile38()');assert.equal(run('mobileRoot38.inert'),false);
$('sourceFilter').value='chapter3';$('sourceFilter').selectedOptions=[{textContent:'제3장'}];$('importance').value='3';run('syncMobile38()');assert.equal(run('mobileFilters38.textContent'),'제3장 · ★★★ 이상');
run("openMobile38('view',mobileFilters38)");const camera=JSON.stringify(context.camera);context.svg.fire('pointerdown',{button:0,pointerId:1,clientX:1,clientY:1});context.svg.fire('pointermove',{pointerId:1,clientX:30,clientY:10});assert.equal(run('mobileOpen38'),'');assert.equal(JSON.stringify(context.camera),camera,'Closing controls does not move the camera');
run("switchMode('mind');openMobile38('search',mobileButtons38.get('search'));selectMind('a')");assert.equal(run('mobileOpen38'),'');assert.equal($('mindPanel').dataset.state,'closed');assert.equal(context.mindCamera.k,.31,'Selection keeps the normal camera operation');
$('mindSheet').onclick();assert.equal($('mindPanel').dataset.state,'half');$('mindSheet').onclick();assert.equal($('mindPanel').dataset.state,'full');$('mindSheet').onclick();assert.equal($('mindPanel').dataset.state,'closed');
context.ms.fire('click',{target:new Node()});assert.equal($('panel').dataset.state,'closed');assert.equal($('mindPanel').dataset.state,'closed');
run("openMobile38('view',mobileFilters38)");let prevented=false;document.fire('keydown',{key:'Escape',preventDefault(){prevented=true;}});assert(prevented);assert.equal(run('mobileOpen38'),'');
query.matches=false;$('panel').dataset.state='full';run("focus('b')");assert.equal($('panel').dataset.state,'full','Desktop selection retains its panel state');
console.log('PASS: responsive sheet lifecycle preserves controls/handlers/order, desktop restoration, search selection peek, three detail heights, filter summary, drag/blank/Escape closure, camera isolation and loading lock.');

// A cold startup in MIND MAP has no installed history layout. Resize must only
// touch the visible map, keeping its zoom and the inactive history camera.
let handler,now={w:0,h:0};const resize={mode:'mind',window:{addEventListener:(_key,fn)=>handler=fn},size:()=>now,mobile:()=>true,$:()=>({clientWidth:1000,clientHeight:600}),ms:{clientWidth:1000,clientHeight:600},setTimeout:fn=>fn(),clearTimeout(){},camera:{x:9,y:8,k:.4},mindCamera:{x:500,y:300,k:.7},mindTransform(){},updateCamera(){throw Error('Inactive history has no layout');}};
vm.createContext(resize);const line=built.split('\n').find(l=>l.includes('let resizeTimer,resizeViewport38='));vm.runInContext(line.slice(line.indexOf('let resizeTimer,resizeViewport38=')),resize);resize.ms.clientWidth=390;resize.ms.clientHeight=844;handler();assert.deepEqual(resize.mindCamera,{x:195,y:422,k:.7});assert.deepEqual(resize.camera,{x:9,y:8,k:.4});

// A native checkbox change must use the later FICTION-aware wrapper, not a captured legacy callback.
let changedCallback46,changedMode46='';const changeContext46={document:{addEventListener:(_event,callback)=>changedCallback46=callback},syncMobile38:()=>changedMode46='legacy'};vm.createContext(changeContext46);vm.runInContext(source.split('\n').find(line=>line.includes("document.addEventListener('change',")),changeContext46);changeContext46.syncMobile38=()=>changedMode46='fiction';changedCallback46();assert.equal(changedMode46,'fiction');
