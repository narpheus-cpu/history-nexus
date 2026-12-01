import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const require=createRequire(import.meta.url),V=require('../visual-theme.js'),source=await readFile(new URL('../visual-theme.js',import.meta.url),'utf8'),html=await readFile(new URL('../index.html',import.meta.url),'utf8'),build=await readFile(new URL('../scripts/build-files.mjs',import.meta.url),'utf8');
assert.equal(html.match(/<script id="nexusVisual42">\n([\s\S]*?)\n<\/script>/)?.[1],source);
assert.equal(V.card('person',true).fill,'#142333');assert.equal(V.card('person',true).stroke,'#e65a08');assert.equal(V.card('object').fill,'#eaf6f3');assert.equal(V.card('event').fill,'#f8ecee');assert.equal(V.card('statement').fill,'#fff3e8');assert.equal(V.card('place').fill,'#f0f3f8');assert.equal(V.card('theme',false,false,true).stroke,'#3f8eae');
assert.equal(V.edge('evidence','presented').color,'#238f87');assert.equal(V.edge('participation','presented').color,'#547ea9');assert(V.edge('other','claimed').dash);assert.equal(V.edge('evidence','refuted').color,'#a23e4e');assert.equal(V.tone('분야 A'),V.tone('분야 A'));
assert(!/\b(fetch|saveShelf07|writeStore|download|setTimeout)\s*\(/.test(source),'Theme performs no I/O or artificial waiting');assert(!/(?:camera|mindCamera|fictionCamera40)\.(?:x|y|k)\s*=(?!=)/.test(source),'Theme never changes map cameras');
assert(source.includes('header .app-tab'));assert(source.includes('@media(max-width:760px)'));assert(source.includes('.fiction-category-check49:focus-visible'));
class Node{
  constructor(tag,attrs={}){this.tag=tag;this.tagName=tag==='button'?'BUTTON':tag;this.attributes={};this.children=[];this.dataset={};this.style={};this.textContent='';this.classList={toggle:(key,on)=>{let names=new Set((this.attributes.class||'').split(' '));on?names.add(key):names.delete(key);this.attributes.class=[...names].join(' ');}};for(let [k,v] of Object.entries(attrs))this.setAttribute(k,v);}
  setAttribute(k,v){this.attributes[k]=String(v);}getAttribute(k){return this.attributes[k]??null;}
  append(n){this.children.push(n);}prepend(n){this.children.unshift(n);}insertBefore(n,before){let old=this.children.indexOf(n);if(old>=0)this.children.splice(old,1);this.children.splice(this.children.indexOf(before),0,n);}
  querySelectorAll(selector){let out=[];for(let child of this.children){if(selector[0]==='.'?(child.attributes.class||'').split(' ').includes(selector.slice(1)):child.tag===selector)out.push(child);out.push(...child.querySelectorAll(selector));}return out;}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
}
const elements=new Map(),document={createElementNS:(_ns,tag)=>new Node(tag),getElementById:id=>elements.get(id)};
const context={document,NexusVisual42:V};vm.createContext(context);
const from=source.indexOf('  function icon42('),to=source.indexOf('  const style42=',from);vm.runInContext("const ns42='http://www.w3.org/2000/svg',svg42=(tag,attrs={})=>new Node(tag,attrs);"+source.slice(from,to),vm.createContext(Object.assign(context,{Node})));
const cardStart=source.indexOf('  function decorateCard42('),cardEnd=source.indexOf('  function decorateHistory42',cardStart);vm.runInContext(source.slice(cardStart,cardEnd),context);
let card=new Node('g'),rect=new Node('rect',{x:-118,y:-47,width:236,height:94}),label=new Node('text'),title=new Node('text');label.textContent='진술 · 충돌·논쟁';title.textContent='유진의 증언';card.append(rect);card.append(label);card.append(title);let handler=()=>{};card.onclick=handler;context.card=card;
vm.runInContext("decorateCard42(card,'statement',false,false,false,true)",context);assert.equal(rect.getAttribute('fill'),'#fff3e8');assert.equal(card.querySelectorAll('.design-node-icon42').length,1);assert.equal(card.querySelectorAll('.design-pill42').length,1);assert.equal(card.onclick,handler);assert.equal(rect.getAttribute('width'),'236');assert.equal(title.textContent,'유진의 증언');
vm.runInContext("decorateCard42(card,'statement',true,true,false,true)",context);assert.equal(rect.getAttribute('fill'),'#142333');assert.equal(rect.getAttribute('stroke'),'#e65a08');assert.equal(card.querySelectorAll('.design-node-icon42').length,1,'Repeated selection must not duplicate SVG icons');assert.equal(card.querySelectorAll('.design-pill42').length,1);assert.equal(card.querySelector('.design-node-icon42').getAttribute('aria-hidden'),'true');
const guard=build.split('\n').find(line=>line.includes('FICTION generation prompt exceeds 8000'));assert(guard);assert.throws(()=>vm.runInNewContext(guard,{fictionPrompt:'a'.repeat(8001)}),/8000/);assert.throws(()=>vm.runInNewContext(guard,{fictionPrompt:'a'.repeat(7990)+'\n'.repeat(6)}),/8000/);vm.runInNewContext(guard,{fictionPrompt:'a'.repeat(8000)});
console.log('PASS: approved palette and semantic edge colors, icon/pill idempotence, original handlers/text/card geometry, accessible SVGs, no camera/storage/network writes, embedded parity and prompt length guard including CRLF.');
