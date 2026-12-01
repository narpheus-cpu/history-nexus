// Semantic map: graph distance is a constraint; layout never invents a book's argument.
'use strict';
const MIND_FIELDS11=['importance','centrality','parent_ids','cluster','is_core','strength','layout_origin','layout_profiles'];
const mindOrder11=(a,b)=>a<b?-1:a>b?1:0;
const mindWeight11=r=>r.strength??3;
const mindSize11=c=>({w:166+20*(c.importance??3),h:64+6*(c.importance??3),font:14+2*(c.importance??3)});
const mindCluster11=c=>c.cluster||c.category||'미분류';
function mindFieldsErrors11(data){
  let errors=[];
  for(let c of data.concepts||[]){
    for(let key of ['importance','centrality'])if(c[key]!==undefined&&(!Number.isInteger(c[key])||c[key]<1||c[key]>5))errors.push(c.id+' '+key+'는 1~5 정수');
    if(c.is_core!==undefined&&typeof c.is_core!=='boolean')errors.push(c.id+' is_core는 boolean');
    if(c.ruler_ids!==undefined&&(!Array.isArray(c.ruler_ids)||c.ruler_ids.some(id=>!validID(id))||new Set(c.ruler_ids).size!==c.ruler_ids.length))errors.push(c.id+' ruler_ids 오류');
    if(c.cluster!==undefined&&(typeof c.cluster!=='string'||!c.cluster.trim()||c.cluster.length>100))errors.push(c.id+' cluster 오류');
    if(c.parent_ids!==undefined&&(!Array.isArray(c.parent_ids)||c.parent_ids.some(id=>!validID(id)||id===c.id)||new Set(c.parent_ids).size!==c.parent_ids.length))errors.push(c.id+' parent_ids 오류');
    if(c.layout_profiles!==undefined&&(!Array.isArray(c.layout_profiles)||c.layout_profiles.some(p=>!p||typeof p!=='object'||Array.isArray(p))))errors.push(c.id+' layout_profiles 오류');
  }
  for(let r of data.relations||[])if(r.strength!==undefined&&(!Number.isInteger(r.strength)||r.strength<1||r.strength>5))errors.push(r.id+' strength는 1~5 정수');
  for(let r of data.relations||[])if(r.layout_profiles!==undefined&&(!Array.isArray(r.layout_profiles)||r.layout_profiles.some(p=>!p||typeof p!=='object'||Array.isArray(p))))errors.push(r.id+' layout_profiles 오류');
  return errors;
}
function mindParentErrors11(data){
  let by=new Map(data.concepts.map(c=>[c.id,c])),errors=[],state=new Map();
  // Iterative DFS avoids a call-stack overflow for long parent chains.
  for(let c of data.concepts){if(state.get(c.id))continue;let stack=[[c.id,false]];
    while(stack.length){let [id,exit]=stack.pop();if(exit){state.set(id,2);continue;}if(state.get(id)===2)continue;if(state.get(id)===1){errors.push('상위 개념 순환: '+id);continue;}state.set(id,1);stack.push([id,true]);
      for(let parent of by.get(id)?.parent_ids||[]){if(!by.has(parent))errors.push('상위 개념 없음: '+id+' → '+parent);else if(state.get(parent)===1)errors.push('상위 개념 순환: '+id+' → '+parent);else if(state.get(parent)!==2)stack.push([parent,false]);}
    }
  }return errors;
}
const mergeMindLegacy11=mergeMind;
mergeMind=function(base,patch){
  assertSafeData08(patch);
  if(!patch||!Array.isArray(patch.concepts)||!Array.isArray(patch.relations))return mergeMindLegacy11(base,patch);
  let fieldErrors=mindFieldsErrors11(patch),clean=structuredClone(patch);
  for(let row of [...clean.concepts,...clean.relations])for(let key of MIND_FIELDS11)delete row[key];
  let result=mergeMindLegacy11(base,clean);result.errors.push(...fieldErrors);if(result.errors.length)return result;
  for(let key of ['concepts','relations']){let by=new Map(result.out[key].map(row=>[row.id,row]));
    for(let input of patch[key]){let row=by.get(input.id);if(!row)continue;
      let incoming=Object.fromEntries(MIND_FIELDS11.filter(k=>input[k]!==undefined&&k!=='layout_profiles').map(k=>[k,structuredClone(input[k])]));
      let authoredReplacement=row.layout_origin==='network_fallback'&&input.layout_origin==='author_assessed';
      let conflict=Object.keys(incoming).some(k=>row[k]!==undefined&&stable(row[k])!==stable(incoming[k]));
      if(conflict){let profiles=[...(row.layout_profiles||[]),{source:row.source||'',...Object.fromEntries(Object.keys(incoming).filter(k=>row[k]!==undefined).map(k=>[k,structuredClone(row[k])]))},{source:input.source||'',...incoming}],next=[...new Map(profiles.map(p=>[stable(p),p])).values()];if(stable(next)!==stable(row.layout_profiles)){row.layout_profiles=next;result.counts.enriched++;}}
      for(let [k,v] of Object.entries(incoming)){
        let next=row[k]===undefined||authoredReplacement?v:k==='parent_ids'?[...new Set([...row[k],...v])].sort(mindOrder11):['importance','centrality','strength'].includes(k)?Math.max(row[k],v):k==='is_core'?(row[k]||v):row[k];
        if(stable(next)!==stable(row[k])){row[k]=next;result.counts.enriched++;}
      }
      if(input.layout_profiles){let all=[...(row.layout_profiles||[]),...structuredClone(input.layout_profiles)],next=[...new Map(all.map(p=>[stable(p),p])).values()];if(stable(next)!==stable(row.layout_profiles)){row.layout_profiles=next;result.counts.enriched++;}}
    }
  }
  result.errors.push(...mindFieldsErrors11(result.out),...mindParentErrors11(result.out));return result;
};
function mindGraph11(data){
  let nodes=[...data.concepts].sort((a,b)=>mindOrder11(a.id,b.id)),by=new Map(nodes.map(c=>[c.id,c])),adj=new Map(nodes.map(c=>[c.id,new Map()]));
  const link=(a,b,w)=>{if(a===b||!by.has(a)||!by.has(b))return;adj.get(a).set(b,Math.max(adj.get(a).get(b)||0,w));adj.get(b).set(a,Math.max(adj.get(b).get(a)||0,w));};
  for(let r of data.relations)link(r.from,r.to,mindWeight11(r));
  for(let c of nodes)for(let p of c.parent_ids||[])link(p,c.id,5);
  return {nodes,by,adj};
}
function mindNetwork11(graph){
  let {nodes,adj}=graph,n=nodes.length,degree=new Map(nodes.map(c=>[c.id,[...adj.get(c.id).values()].reduce((a,b)=>a+b,0)])),rank=new Map(nodes.map(c=>[c.id,1/Math.max(1,n)])),between=new Map(nodes.map(c=>[c.id,0]));
  for(let i=0;i<24;i++){let dangling=nodes.filter(c=>!degree.get(c.id)).reduce((a,c)=>a+rank.get(c.id),0),next=new Map(nodes.map(c=>[c.id,(.15+.85*dangling)/Math.max(1,n)]));for(let c of nodes)for(let [id,w] of adj.get(c.id))next.set(id,next.get(id)+.85*rank.get(c.id)*w/degree.get(c.id));rank=next;}
  // Brandes on all small graphs, deterministic evenly spaced sample on larger graphs.
  let sources=nodes.length<=180?nodes:nodes.filter((_,i)=>i%Math.ceil(n/32)===0);
  for(let source of sources){let stack=[],pred=new Map(nodes.map(c=>[c.id,[]])),sigma=new Map([[source.id,1]]),dist=new Map([[source.id,0]]),queue=[source.id],delta=new Map();
    for(let head=0;head<queue.length;head++){let v=queue[head];stack.push(v);for(let w of adj.get(v).keys()){if(!dist.has(w)){dist.set(w,dist.get(v)+1);queue.push(w);}if(dist.get(w)===dist.get(v)+1){sigma.set(w,(sigma.get(w)||0)+sigma.get(v));pred.get(w).push(v);}}}
    for(let w of stack.reverse()){for(let v of pred.get(w))delta.set(v,(delta.get(v)||0)+sigma.get(v)/sigma.get(w)*(1+(delta.get(w)||0)));if(w!==source.id)between.set(w,between.get(w)+(delta.get(w)||0));}
  }
  let maxD=Math.max(1,...degree.values()),maxR=Math.max(1/Math.max(1,n),...rank.values()),maxB=Math.max(1,...between.values());
  return new Map(nodes.map(c=>[c.id,{degree:degree.get(c.id),pagerank:rank.get(c.id),bridge:between.get(c.id),score:.4*degree.get(c.id)/maxD+.35*rank.get(c.id)/maxR+.25*between.get(c.id)/maxB}]));
}
function mindRoot11(graph,network,mode,focus){
  if(mode==='focus'&&graph.by.has(focus))return focus;
  let author=mode==='author'&&graph.nodes.some(c=>c.layout_origin!=='network_fallback'&&(c.is_core||c.centrality));
  return [...graph.nodes].sort((a,b)=>(author?Number(b.layout_origin!=='network_fallback'&&!!b.is_core)-Number(a.layout_origin!=='network_fallback'&&!!a.is_core)||(b.layout_origin==='network_fallback'?0:b.centrality||0)-(a.layout_origin==='network_fallback'?0:a.centrality||0):0)||network.get(b.id).score-network.get(a.id).score||(b.importance??3)-(a.importance??3)||mindOrder11(a.id,b.id))[0]?.id;
}
function mindDistances11(graph,root,allowed){
  let hops=new Map(),cost=new Map();if(!root)return {hops,cost};hops.set(root,0);cost.set(root,0);let queue=[root];
  for(let i=0;i<queue.length;i++){let v=queue[i];for(let [w,strength] of graph.adj.get(v)||[]){if(allowed&&!allowed.has(w))continue;let h=hops.get(v)+1,c=cost.get(v)+6-strength;if(!hops.has(w)){hops.set(w,h);cost.set(w,c);queue.push(w);}else if(h===hops.get(w))cost.set(w,Math.min(cost.get(w),c));}}
  return {hops,cost};
}
function mindHierarchy11(graph,positions,root){
  let hasParents=[...positions.keys()].some(id=>graph.by.get(id)?.parent_ids?.some(p=>positions.has(p)));if(!hasParents)return positions;
  let pending=new Map([...positions.keys()].map(id=>[id,(graph.by.get(id)?.parent_ids||[]).filter(p=>positions.has(p)).length])),children=new Map([...positions.keys()].map(id=>[id,[]])),queue=[];
  for(let [id,n] of pending){if(!n)queue.push(id);for(let parent of graph.by.get(id)?.parent_ids||[])children.get(parent)?.push(id);}
  for(let i=0;i<queue.length;i++){let id=queue[i],p=positions.get(id);for(let child of children.get(id)){let q=positions.get(child);q.y=Math.max(q.y,p.y+(mindSize11(graph.by.get(id)).h+mindSize11(graph.by.get(child)).h)/2+100);pending.set(child,pending.get(child)-1);if(!pending.get(child))queue.push(child);}}
  let anchor={...positions.get(root)};for(let p of positions.values()){p.x-=anchor.x;p.y-=anchor.y;}
  // Resolve hierarchy-induced overlaps horizontally, retaining parent-before-child vertical order.
  for(let pass=0;pass<40;pass++){let changed=false,rows=[...positions];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){let [a,p]=rows[i],[b,q]=rows[j],sa=mindSize11(graph.by.get(a)),sb=mindSize11(graph.by.get(b)),x=(sa.w+sb.w)/2+35-Math.abs(p.x-q.x),y=(sa.h+sb.h)/2+35-Math.abs(p.y-q.y);if(x<=0||y<=0)continue;let sign=p.x===q.x?(mindOrder11(a,b)<0?-1:1):Math.sign(p.x-q.x);if(a===root)q.x-=sign*x;else if(b===root)p.x+=sign*x;else{p.x+=sign*x/2;q.x-=sign*x/2;}changed=true;}if(!changed)break;}
  for(let p of positions.values())p.radius=Math.hypot(p.x,p.y);return positions;
}
function mindShells11(graph,network,root,allowed){
  let {hops,cost}=mindDistances11(graph,root,allowed),positions=new Map(),rings=new Map(),list=graph.nodes.filter(c=>!allowed||allowed.has(c.id)),unlinked=[];
  for(let c of list){if(!hops.has(c.id)){unlinked.push(c);continue;}let h=hops.get(c.id);if(!rings.has(h))rings.set(h,[]);rings.get(h).push(c);}
  positions.set(root,{x:0,y:0,hop:0,radius:0});let radius=0;
  for(let [hop,rows] of [...rings].sort(([a],[b])=>a-b)){if(!hop)continue;
    // Parent branches precede lower branches. Within a branch, group by field then neighbor angle.
    const sector=c=>graph.by.get(root)?.parent_ids?.includes(c.id)?0:c.parent_ids?.includes(root)?2:1;
    const angle=c=>{let prev=[...graph.adj.get(c.id)].filter(([id])=>hops.get(id)===hop-1&&positions.has(id));if(!prev.length)return 0;let x=0,y=0;for(let [id,w] of prev){let p=positions.get(id),a=Math.atan2(p.y,p.x);x+=Math.cos(a)*w;y+=Math.sin(a)*w;}return Math.atan2(y,x);};
    rows.sort((a,b)=>sector(a)-sector(b)||mindOrder11(mindCluster11(a),mindCluster11(b))||angle(a)-angle(b)||network.get(b.id).score-network.get(a.id).score||mindOrder11(a.id,b.id));
    let maxW=Math.max(...rows.map(c=>mindSize11(c).w)),circumference=(maxW+85)*rows.length;
    let directional=hop===1&&rows.some(c=>sector(c)!==1),slots=Array.from({length:rows.length*(directional?2:1)},(_,i)=>2*Math.PI*i/(rows.length*(directional?2:1))-Math.PI/2),angles=new Map();
    if(directional){for(let kind of [0,2])for(let c of rows.filter(c=>sector(c)===kind)){let target=kind===0?-Math.PI/2:Math.PI/2;slots.sort((a,b)=>Math.abs(Math.atan2(Math.sin(a-target),Math.cos(a-target)))-Math.abs(Math.atan2(Math.sin(b-target),Math.cos(b-target))));angles.set(c.id,slots.shift());}slots.sort((a,b)=>a-b);for(let c of rows.filter(c=>sector(c)===1))angles.set(c.id,slots.shift());}
    radius=Math.max(radius+300,circumference/(directional?Math.PI:2*Math.PI)+95);
    for(let [i,c] of rows.entries()){let a=angles.get(c.id)??(2*Math.PI*i/rows.length+(rows.length===1?angle(c):0)),related=cost.get(c.id)/hop,rr=radius+(related-1)*19;
      // Direct parents stay above the center, direct children below it.
      if(hop===1&&rows.length===1){if(c.parent_ids?.includes(root))a=Math.PI/2;else if(graph.by.get(root)?.parent_ids?.includes(c.id))a=-Math.PI/2;}
      positions.set(c.id,{x:Math.cos(a)*rr,y:Math.sin(a)*rr,hop,radius:rr});
    }radius+=76;
  }
  // A disconnected component gets its own center and local distance rings, never a false 1st ring.
  let islands=[];while(unlinked.length){let seed=[...unlinked].sort((a,b)=>network.get(b.id).score-network.get(a.id).score||mindOrder11(a.id,b.id))[0],remaining=new Set(unlinked.map(c=>c.id)),component=new Set(),queue=[seed.id];component.add(seed.id);
    for(let i=0;i<queue.length;i++)for(let id of graph.adj.get(queue[i]).keys())if(remaining.has(id)&&!component.has(id)){component.add(id);queue.push(id);}
    let sub=mindShells11(graph,network,seed.id,component),extent=Math.max(180,...[...sub.values()].map(p=>Math.hypot(p.x,p.y)+180));islands.push({sub,extent,root:seed.id});unlinked=unlinked.filter(c=>!component.has(c.id));
  }if(islands.length){let extent=Math.max(...islands.map(p=>p.extent)),columns=Math.ceil(Math.sqrt(islands.length)),step=2*extent+400;for(let [i,island] of islands.entries()){let x=radius+extent+450+(i%columns)*step,y=(Math.floor(i/columns)-Math.floor((islands.length-1)/columns)/2)*step;for(let [id,p] of island.sub)positions.set(id,{...p,x:p.x+x,y:p.y+y,hop:null,component:island.root});}}return positions;
}
function layoutMind11(data,options={}){
  let graph=mindGraph11(data),network=mindNetwork11(graph),root=mindRoot11(graph,network,options.mode||'network',options.focus),positions=new Map(),clusters=[];
  if(!root)return {root,positions,network,clusters,graph};
  let grouped=new Map();for(let c of graph.nodes){let name=mindCluster11(c);if(!grouped.has(name))grouped.set(name,[]);grouped.get(name).push(c);}
  if(options.overview&&grouped.size>1){
    let packs=[...grouped].map(([name,rows])=>{let ids=new Set(rows.map(c=>c.id)),localRoot=mindRoot11({...graph,nodes:rows},network,'network'),ps=mindHierarchy11(graph,mindShells11(graph,network,localRoot,ids),localRoot),extent=Math.max(180,...[...ps.values()].map(p=>Math.hypot(p.x,p.y)+180));return {name,rows,root:localRoot,ps,extent};}).sort((a,b)=>Number(b.rows.some(c=>c.id===root))-Number(a.rows.some(c=>c.id===root))||mindOrder11(a.name,b.name));
    let maxExtent=Math.max(...packs.map(p=>p.extent)),step=2*maxExtent+400,placed=new Map([[packs[0].name,{x:0,y:0}]]),pending=packs.slice(1),gridUsed=new Set(['0,0']);
    // Connected fields occupy nearest free grid cells; unrelated fields stay on separate outer cells.
    for(let pack of pending){let links=packs.filter(p=>placed.has(p.name)).map(p=>({p,w:pack.rows.reduce((sum,c)=>sum+[...graph.adj.get(c.id)].filter(([id])=>p.rows.some(r=>r.id===id)).reduce((a,[,w])=>a+w,0),0)})).sort((a,b)=>b.w-a.w||mindOrder11(a.p.name,b.p.name));let anchor=placed.get(links[0]?.p.name)||{x:0,y:0},best;
      for(let ring=1;!best;ring++){let cells=[];for(let x=-ring;x<=ring;x++)for(let y=-ring;y<=ring;y++)if(Math.max(Math.abs(x),Math.abs(y))===ring&&!gridUsed.has(x+','+y))cells.push({x,y});cells.sort((a,b)=>Math.hypot(a.x*step-anchor.x,a.y*step-anchor.y)-Math.hypot(b.x*step-anchor.x,b.y*step-anchor.y)||a.y-b.y||a.x-b.x);if(cells.length)best=cells[0];}
      gridUsed.add(best.x+','+best.y);placed.set(pack.name,{x:best.x*step,y:best.y*step});
    }
    let globalHops=mindDistances11(graph,root).hops;
    for(let pack of packs){let center=placed.get(pack.name);for(let [id,p] of pack.ps)positions.set(id,{...p,x:p.x+center.x,y:p.y+center.y,hop:globalHops.get(id)??null});clusters.push({name:pack.name,root:pack.root,x:center.x,y:center.y,radius:pack.extent});}
  }else{positions=mindHierarchy11(graph,mindShells11(graph,network,root),root);for(let [name,rows] of grouped){let ps=rows.map(c=>positions.get(c.id));clusters.push({name,root:[...rows].sort((a,b)=>network.get(b.id).score-network.get(a.id).score)[0].id,x:ps.reduce((s,p)=>s+p.x,0)/ps.length,y:ps.reduce((s,p)=>s+p.y,0)/ps.length,radius:0});}}
  return {root,positions,network,clusters,graph};
}
function upgradeMind11(input){
  let data=structuredClone(input);if(data.kind!=='mindmap'||!Array.isArray(data.concepts)||!Array.isArray(data.relations))throw Error('마인드맵 구조 오류');
  for(let c of data.concepts){let legacy=(c.centrality===undefined&&c.is_core===undefined)||c.layout_origin==='network_fallback';c.importance??=3;c.centrality??=3;c.parent_ids??=[];c.cluster??=c.category||'미분류';c.is_core??=false;if(legacy){c.centrality=3;c.is_core=false;c.layout_origin='network_fallback';}}
  for(let r of data.relations)if(r.strength===undefined){r.strength=3;r.layout_origin='legacy_default';}
  if(data.file_catalog)for(let entry of data.file_catalog.files)entry.patch=upgradeMind11(entry.patch);
  return data;
}
function placeMindLabels11(anchors,width,height){
  let minY=Math.min(175,height*.35),maxY=Math.max(minY,height-(width<700?125:65)),labels=anchors.map(p=>({...p,x:Math.max(62,Math.min(width-62,p.x)),y:Math.max(minY,Math.min(maxY,p.y))}));
  let overlaps=labels.some((a,i)=>labels.slice(i+1).some(b=>Math.abs(a.x-b.x)<118&&Math.abs(a.y-b.y)<39));if(!overlaps)return labels;
  let columns=Math.max(1,Math.floor((width-8)/118)),rows=Math.max(1,Math.floor((maxY-minY)/39)+1),slots=[];
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)slots.push({x:columns===1?width/2:62+x*(width-124)/(columns-1),y:minY+y*39});
  for(let label of labels){slots.sort((a,b)=>Math.hypot(a.x-label.x,a.y-label.y)-Math.hypot(b.x-label.x,b.y-label.y)||a.y-b.y||a.x-b.x);let slot=slots.shift();if(slot){label.x=slot.x;label.y=slot.y;}else label.hidden=true;}
  return labels;
}
// Use only explicit chapter markers; subsection titles remain in the original records.
function chapterSource34(value){
  if(typeof value!=='string')return null;
  let text=value.trim(),match=/(?:^|[\s/·:>|｜(（\[【—–-])(?:제\s*)?(\d+)\s*장(?=$|[\s/·:>|｜)）\]】.,—–-])/.exec(text),number,prefix;
  if(match){number=String(Number(match[1]));prefix=text.slice(0,match.index).trim();}
  else{
    match=/(?:^|[\s/·:>|｜(（\[【—–-])(?:chapter|ch\.)\s*(\d+|[ivxlcdm]+)(?=$|[\s/·:>|｜)）\]】.,—–-])/i.exec(text);
    if(match){number=match[1].toUpperCase();if(/^\d+$/.test(number))number=String(Number(number));prefix=text.slice(0,match.index).trim();}
    else{match=/(?:^|\s*[/|｜>]\s*)(\d+)[.)]\s+/.exec(text);if(!match)return null;number=String(Number(match[1]));prefix=text.slice(0,match.index).trim();}
  }
  prefix=prefix.replace(/[\s/·:>|｜(（\[【—–-]+$/g,'').replace(/\s+/g,' ');
  let book=prefix.replace(/\s+[·|｜>]\s+|\s*\/\s*/g,' / '),label=(prefix?prefix+' / ':'')+'제'+number+'장';
  return {key:'chapter:'+JSON.stringify([book,number]),label};
}
// Equal-weight navigation score; never writes assessments into the original data.
function sourceRepresentative34(nodes,relations,includeParents=false){
  let adjacent=new Map(nodes.map(node=>[node.id,new Map()]));
  const link=(a,b,weight)=>{if(a===b||!adjacent.has(a)||!adjacent.has(b))return;for(let [from,to] of [[a,b],[b,a]])adjacent.get(from).set(to,Math.max(adjacent.get(from).get(to)||0,weight));};
  // Causal type is not strength. Missing strength is a neutral compatibility value.
  for(let relation of relations)link(relation.from,relation.to,Number.isFinite(relation.strength)&&relation.strength>=1&&relation.strength<=5?relation.strength:3);
  if(includeParents)for(let node of nodes)for(let parent of node.parent_ids||[])if(!adjacent.get(node.id).has(parent))link(node.id,parent,3);
  let rows=nodes.map(node=>({node,importance:Number.isFinite(node.importance)&&node.importance>=1&&node.importance<=5?node.importance:3,count:adjacent.get(node.id).size,strength:[...adjacent.get(node.id).values()].reduce((sum,weight)=>sum+weight,0)})),maxCount=1,maxStrength=1;
  for(let row of rows){maxCount=Math.max(maxCount,row.count);maxStrength=Math.max(maxStrength,row.strength);}
  for(let row of rows)row.score=row.importance/5+row.count/maxCount+row.strength/maxStrength;
  rows.sort((a,b)=>b.score-a.score||b.importance-a.importance||b.count-a.count||b.strength-a.strength||mindOrder11(a.node.id,b.node.id));
  return rows[0]?.node||null;
}
// Sources are display-only memberships. Never infer chapters from fields or layout clusters.
function mindSources33(row){
  let keys=new Map();
  const add=(value,prefix)=>{if(typeof value==='string'&&value.trim()){let chapter=prefix==='text:'?chapterSource34(value):null;keys.set(chapter?.key||prefix+value.trim(),chapter?.label||value.trim());}};
  for(let record of [row,...(Array.isArray(row?.interpretations)?row.interpretations:[]),...(Array.isArray(row?.evidence_records)?row.evidence_records:[])]){
    add(record?.source,'text:');
    for(let id of Array.isArray(record?.sources)?record.sources:[])add(id,'id:');
  }
  return keys;
}
function mindSourceIndex33(data){
  let labels=new Map(),members=new Map(data.concepts.map(c=>[c.id,new Set()])),relations=new Map();
  const collect=row=>{let keys=mindSources33(row),grouped=new Set();for(let [key,label] of keys){let registered=key.startsWith('id:')?(Array.isArray(data.sources)?data.sources:[]).find(s=>s.id===label):null,chapter=registered?chapterSource34([registered.title,registered.locator].filter(Boolean).join(' / ')):null,group=chapter?.key||key;labels.set(group,chapter?.label||registered?.title||label);grouped.add(group);}return grouped;};
  for(let c of data.concepts)members.set(c.id,collect(c));
  for(let r of data.relations){let keys=collect(r);relations.set(r.id,keys);for(let id of [r.from,r.to])for(let key of keys)members.get(id)?.add(key);}
  return {labels,members,relations};
}
function mindSourceView33(data,key,index=mindSourceIndex33(data)){
  if(key==='all')return data;
  let concepts=data.concepts.filter(c=>key==='unassigned'?!index.members.get(c.id)?.size:index.members.get(c.id)?.has(key)),ids=new Set(concepts.map(c=>c.id));
  return {...data,concepts:concepts.map(c=>({...c,parent_ids:(c.parent_ids||[]).filter(id=>ids.has(id))})),relations:data.relations.filter(r=>ids.has(r.from)&&ids.has(r.to)&&(key==='unassigned'?!index.relations.get(r.id)?.size:index.relations.get(r.id)?.has(key)))};
}
// UI integration.
let mindSource33='all',mindSourceFile33=null,mindFullData33=null,mindSourceCache34=null,mindSourcePickerData34=null,mindReadCache34=null,mindLayoutData34=null;
function readMindData34(){
  let p=parts('mind'),signature=[p.pub,p.loc,shelf,fileView09.mind,$('mindScope').value];
  if(mindReadCache34&&signature.every((value,index)=>value===mindReadCache34.signature[index]))return mindReadCache34.data;
  let data=dataFor($('mindScope').value,'mind');mindReadCache34={signature,data};return data;
}
let historySourceGroups34=new Map();
function matchesHistorySource34(row){return sourceIds(row).some(id=>id===source||historySourceGroups34.get(id)?.key===source);}
refreshSources=function(){
  let picker=$('sourceFilter'),groups=new Map();historySourceGroups34=new Map();
  for(let item of db.sources){let chapter=chapterSource34([item.title,item.locator].filter(Boolean).join(' / ')),group=chapter||{key:item.id,label:item.title};historySourceGroups34.set(item.id,group);if(!groups.has(group.key))groups.set(group.key,group.label);}
  if(historySourceGroups34.has(source))source=historySourceGroups34.get(source).key;
  picker.replaceChildren(new Option('모든 출처','all'));for(let [key,label] of [...groups].sort((a,b)=>a[1].localeCompare(b[1],'ko',{numeric:true})))picker.add(new Option(label,key));
  if(source!=='all'&&!groups.has(source))source='all';picker.value=source;picker.title=picker.selectedOptions?.[0]?.textContent||'모든 출처';
};
function focusHistorySource34(){
  cancelAnimationFrame(frame);source=$('sourceFilter').value;selectedRel=null;detailReturn=null;
  let relations=db.relations.filter(r=>source==='all'||matchesHistorySource34(r)),members=new Set();
  for(let relation of relations){members.add(relation.from);members.add(relation.to);}
  let nodes=db.events.filter(e=>e.importance>=Number($('importance').value)&&(source==='all'||matchesHistorySource34(e)||members.has(e.id))),target=sourceRepresentative34(nodes,relations);
  if(target){focus(target.id);return;}
  selected=null;draw();$('detailTitle').textContent='선택한 출처·중요도에 맞는 사건 없음';$('detailDate').textContent='';$('detailBody').replaceChildren();$('aiActions').classList.add('hidden');$('detailBack').classList.add('hidden');fit();
}
function focusMindSource34(key){
  cancelAnimationFrame(mindFrame);mindSource33=key;mindRelation=null;
  mindFullData33=readMindData34();mindData=refreshMindSources33(mindFullData33);
  let target=sourceRepresentative34(mindData.concepts,mindData.relations,true);
  if(target){selectMind(target.id);return;}
  drawMind();showMind(mindSelected);mindFit();
}
function refreshMindSources33(data){
  let file=typeof fileView09==='undefined'?null:fileView09.mind,picker=$('mindSourceFilter33');
  if(mindSourceCache34?.data!==data)mindSourceCache34={data,index:mindSourceIndex33(data),views:new Map()};
  let index=mindSourceCache34.index;
  if(file!==mindSourceFile33){mindSource33='all';mindSourceFile33=file;mindRelation=null;}
  let unassigned=[...index.members.values()].some(keys=>!keys.size);
  if(mindSource33!=='all'&&!index.labels.has(mindSource33)&&!(mindSource33==='unassigned'&&unassigned)){mindSource33='all';mindRelation=null;}
  if(mindSourcePickerData34!==data){picker.replaceChildren(new Option('모든 출처','all'));
    for(let [key,label] of [...index.labels].sort((a,b)=>a[1].localeCompare(b[1],'ko',{numeric:true})))picker.append(new Option(label,key));
    if(unassigned)picker.append(new Option('출처 미등록','unassigned'));mindSourcePickerData34=data;}
  picker.value=mindSource33;picker.title=picker.selectedOptions?.[0]?.textContent||'모든 출처';
  if(!mindSourceCache34.views.has(mindSource33))mindSourceCache34.views.set(mindSource33,mindSourceView33(data,mindSource33,index));
  return mindSourceCache34.views.get(mindSource33);
}
let mindLayoutMode11='auto',mindFocus11=null,mindResult11=null,mindCacheKey11='',mindMigrationNotice11='';
function mindSingleBook11(){return true;}
function mindMode11(){return mindLayoutMode11==='auto'?(mindSingleBook11()?'author':'network'):mindLayoutMode11;}
function mindEdgeStyle11(r){let type=r.type||'',contrast=/대조|반대|대립/.test(type),hierarchy=/포함|구성|상위|하위/.test(type),causal=/인과|영향|변화|배경/.test(type);return {dash:contrast?'9 5':hierarchy?'3 4':'',arrow:!contrast&&(hierarchy||causal||/사례|방법/.test(type)),color:contrast?'#8c4768':hierarchy?'#71836a':'#7a8ea6',width:1+mindWeight11(r)*.65};}
function mindZoomDetail11(){
  if(!mindResult11)return;let overview=mindCamera.k<.20&&mindData.concepts.length>30,medium=mindCamera.k<.42,visible=new Set();
  for(let el of mw.querySelectorAll('.mind-node')){let c=mindResult11.graph.by.get(el.dataset.id),show=!overview||c.id===mindResult11.root||c.id===mindSelected||mindResult11.clusters.some(g=>g.root===c.id)||c.is_core;el.style.display=show?'':'none';if(show)visible.add(c.id);el.classList.toggle('mind-compact11',medium);}
  for(let el of mw.querySelectorAll('.mind-edge')){el.style.display=visible.has(el.dataset.from)&&visible.has(el.dataset.to)?'':'none';let incident=el.dataset.from===mindSelected||el.dataset.to===mindSelected,near=mindPositions.get(el.dataset.from)?.hop<=1&&mindPositions.get(el.dataset.to)?.hop<=1;el.style.opacity=mindMode11()==='focus'?(incident?'1':near?'.25':'.06'):'.65';}
  // Screen-sized annotations retain leader lines to the actual field centers.
  let labels=placeMindLabels11([...mw.querySelectorAll('.mind-cluster11')].map(el=>({el,x:Number(el.dataset.x)*mindCamera.k+mindCamera.x,y:Number(el.dataset.y)*mindCamera.k+mindCamera.y})),ms.clientWidth,ms.clientHeight);
  for(let label of labels){let el=label.el,x=(label.x-mindCamera.x)/mindCamera.k,y=(label.y-mindCamera.y)/mindCamera.k;el.style.display=overview&&!label.hidden?'':'none';el.setAttribute('transform',`translate(${x} ${y}) scale(${1/mindCamera.k})`);let leader=mw.querySelector('[data-cluster-line="'+el.dataset.index+'"]');if(leader){leader.style.display=overview&&!label.hidden?'':'none';leader.setAttribute('x2',x);leader.setAttribute('y2',y);}}
  let count=$('mindVisible11');if(count)count.textContent=overview?'분야 조망 · '+visible.size+'/'+mindData.concepts.length+'개 표시 (확대하면 세부 개념)':'전체 '+mindData.concepts.length+'개 개념 · '+mindData.relations.length+'개 관계';
}
const transformMindLegacy11=mindTransform;
mindTransform=function(){transformMindLegacy11();mindZoomDetail11();};
mindFit=function(){let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity;for(let [id,p] of mindPositions){let size=mindSize11(mindData.concepts.find(c=>c.id===id)||{});minx=Math.min(minx,p.x-size.w/2);maxx=Math.max(maxx,p.x+size.w/2);miny=Math.min(miny,p.y-size.h/2);maxy=Math.max(maxy,p.y+size.h/2);}if(!mindPositions.size){mindCamera={x:0,y:0,k:1};mindTransform();return;}let w=Math.max(80,ms.clientWidth),h=Math.max(120,ms.clientHeight-(mobile()?110:0)),k=Math.max(.0001,Math.min(1.25,(w-70)/(maxx-minx+120),(h-160)/(maxy-miny+120)));mindCamera={x:w/2-(minx+maxx)*k/2,y:95+(h-95)/2-(miny+maxy)*k/2,k};mindTransform();};
// Allow zooming back out to the fitted scale for larger maps.
mindZoom=function(f,x=ms.clientWidth/2,y=ms.clientHeight/2){let k=Math.max(.0001,Math.min(3,mindCamera.k*f));mindCamera={x:x-(x-mindCamera.x)*k/mindCamera.k,y:y-(y-mindCamera.y)*k/mindCamera.k,k};mindTransform();};
drawMind=function(){
  mindFullData33=readMindData34();mindData=refreshMindSources33(mindFullData33);
  let initial=typeof prepareInitialFocus36==='function'?prepareInitialFocus36(mindData,'mind'):null;if(initial){mindSelected=initial.id;mindData=refreshMindSources33(mindFullData33);}
  let layoutMode=mindMode11(),key=layoutMode+':'+(layoutMode==='focus'?mindFocus11:'');
  if(mindLayoutData34!==mindData||key!==mindCacheKey11){mindResult11=layoutMind11(mindData,{mode:layoutMode,focus:mindFocus11,overview:layoutMode==='network'});mindCacheKey11=key;mindLayoutData34=mindData;}
  mindPositions=mindResult11.positions;if(!mindData.concepts.some(c=>c.id===mindSelected))mindSelected=mindResult11.root||null;mw.replaceChildren();
  if(!mindResult11.root){T(mw,30,150,'개념 데이터 없음','');$('mindLayoutInfo11').textContent='표시할 개념 없음';$('mindVisible11').textContent='전체 0개 개념 · 0개 관계';$('mindClusterSelect11').replaceChildren(new Option('분야 선택·확대',''));mindTransform();return;}
  let defs=S('defs',{},mw),marker=S('marker',{id:'mindArrow11',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto-start-reverse'},defs);S('path',{d:'M0 0 L10 5 L0 10 Z',fill:'#7a8ea6'},marker);
  if(layoutMode!=='network'){let radii=new Map();for(let p of mindPositions.values())if(p.hop>0)radii.set(p.hop,Math.max(radii.get(p.hop)||0,p.radius));for(let [hop,radius] of radii){S('circle',{cx:0,cy:0,r:radius,fill:'none',stroke:'#dae2ec','stroke-dasharray':'5 12','pointer-events':'none'},mw);T(mw,14,-radius+20,hop+'차 연결','',{'font-size':13,fill:'#738198'});}}
  let clusterPicker=$('mindClusterSelect11');clusterPicker.replaceChildren(new Option('분야 선택·확대',''));for(let [index,cluster] of mindResult11.clusters.entries()){clusterPicker.append(new Option(cluster.name,cluster.root));let anchor=layoutMode==='network'?cluster:mindPositions.get(cluster.root);S('line',{'data-cluster-line':index,x1:anchor.x,y1:anchor.y,x2:anchor.x,y2:anchor.y-150,stroke:'#bbc8d8','stroke-width':1,'vector-effect':'non-scaling-stroke','pointer-events':'none'},mw);let g=S('g',{class:'mind-cluster11','data-index':index,'data-x':anchor.x,'data-y':anchor.y-150,tabindex:0,role:'button','aria-label':cluster.name+' 분야 확대',transform:`translate(${anchor.x} ${anchor.y-150})`},mw);S('rect',{x:-56,y:-16,width:112,height:32,rx:12,fill:'#f0f4f8',stroke:'#b8c8d9'},g);T(g,0,4,cluster.name.length>10?cluster.name.slice(0,9)+'…':cluster.name,'',{'text-anchor':'middle','font-size':11,'font-weight':800,fill:'#37516e'});const open=()=>{mindFocus11=cluster.root;mindLayoutMode11='focus';$('mindLayoutMode11').value='focus';drawMind();showMind(cluster.root);mindFlight(cluster.root);};g.addEventListener('click',open);g.addEventListener('keydown',e=>{if(e.key==='Enter')open();});}
  const edge=(r,implicit=false)=>{let a=mindPositions.get(r.from),b=mindPositions.get(r.to);if(!a||!b)return;let style=mindEdgeStyle11(r),size=mindSize11(mindResult11.graph.by.get(r.to)),dx=b.x-a.x,dy=b.y-a.y,t=Math.min(.45,Math.min(size.w/2/Math.max(.01,Math.abs(dx)),size.h/2/Math.max(.01,Math.abs(dy)))),end={x:b.x-dx*t,y:b.y-dy*t},d=`M${a.x} ${a.y} L${end.x} ${end.y}`,g=S('g',{class:'mind-edge','data-relation-id':r.id||'','data-from':r.from,'data-to':r.to,tabindex:0,role:'button','aria-label':r.type+' · 관계 강도 '+mindWeight11(r)},mw);S('path',{d,fill:'none',stroke:'transparent','stroke-width':20},g);S('path',{d,class:'mind-edge-line35',fill:'none',stroke:r.id===mindRelation?'#e65a08':style.color,'stroke-width':style.width+(r.id===mindRelation?2:0),'stroke-dasharray':style.dash,...(style.arrow?{'marker-end':'url(#mindArrow11)'}:{})},g);let title=S('title',{},g);title.textContent=r.type+' · 강도 '+mindWeight11(r)+(implicit?' · parent_ids':'');const open=()=>{if(!moved){if(implicit){selectMind(r.to);}else showMindRelation(r);}};g.addEventListener('click',open);g.addEventListener('keydown',e=>{if(e.key==='Enter')open();});};
  for(let r of mindData.relations)edge(r);for(let c of mindData.concepts)for(let parent of c.parent_ids||[])if(!mindData.relations.some(r=>(r.from===parent&&r.to===c.id)||(r.to===parent&&r.from===c.id)))edge({from:parent,to:c.id,type:'상위 → 하위',strength:5},true);
  for(let c of mindData.concepts){let p=mindPositions.get(c.id),size=mindSize11(c),on=c.id===mindSelected,g=S('g',{class:'mind-node','data-id':c.id,transform:`translate(${p.x} ${p.y})`,tabindex:0,role:'button','aria-label':c.title+' · 중요도 '+(c.importance??3)+' · '+(p.hop===null?'연결되지 않은 묶음':p.hop+'차 연결')},mw);S('rect',{x:-size.w/2,y:-size.h/2,width:size.w,height:size.h,rx:16,fill:on?'#142033':c.id===mindResult11.root?'#fff1e5':'#fff',stroke:c.id===mindResult11.root||on?'#e65a08':'#afbdce','stroke-width':on?3:1.5},g);T(g,0,-size.h/2+18,mindCluster11(c),'mind-sub11',{'font-size':10,'font-weight':700,'text-anchor':'middle',fill:on?'#ffb581':'#64748b'});let maxChars=Math.max(8,Math.floor((size.w-20)/size.font)),chars=Array.from(c.title),parts=[];while(chars.length&&parts.length<2)parts.push(chars.splice(0,maxChars).join(''));if(chars.length)parts[1]=parts[1].slice(0,-1)+'…';parts.forEach((part,i)=>T(g,0,parts.length===1?15:4+i*(size.font+2),part,'',{'font-size':size.font,'font-weight':900,'text-anchor':'middle',fill:on?'#fff':'#142033'}));let title=S('title',{},g);title.textContent=c.title;g.addEventListener('click',()=>{if(!moved)selectMind(c.id);});g.addEventListener('keydown',e=>{if(e.key==='Enter')selectMind(c.id);});}
  let root=mindResult11.graph.by.get(mindResult11.root),authorFallback=layoutMode==='author'&&!mindData.concepts.some(c=>c.layout_origin!=='network_fallback'&&(c.is_core||c.centrality));$('mindLayoutInfo11').textContent=(layoutMode==='focus'?'집중 탐색':layoutMode==='network'?'네트워크 · 분야별 중심':authorFallback?'집필 의도 정보 없음 → 네트워크 대체':'집필 의도 중심')+' · '+root.title;mindTransform();
};
const selectMindLegacy11=selectMind;
selectMind=function(id){if(mindSource33!=='all'&&!mindData.concepts.some(c=>c.id===id)&&mindFullData33?.concepts.some(c=>c.id===id)){mindSource33='all';mindRelation=null;}if(mindLayoutMode11==='focus')mindFocus11=id;selectMindLegacy11(id);};
const showMindLegacy11=showMind;
showMind=function(id){showMindLegacy11(id);let c=mindData.concepts.find(c=>c.id===id);if(!c||!mindResult11)return;let body=$('mindBody'),box=html('div',undefined,'mind-facts11'),score=mindResult11.network.get(id),p=mindPositions.get(id),button=html('button','이 개념 중심으로 재배치','mind-action');box.append(html('h3','개념의 위치와 평가'),html('p','중요도 '+(c.importance??3)+'/5 · '+(c.layout_origin==='network_fallback'?'논지 중심성 미평가 (호환 중립값 3; 네트워크 점수와 별개)':'논지 중심성 '+(c.centrality??'미평가')+'/5')),html('p','네트워크 점수 '+score.score.toFixed(3)+' · 가중 연결 '+score.degree+' · '+(p.hop===null?'중심과 연결되지 않음':p.hop+'차 연결')+' · 분야 '+mindCluster11(c)),html('p','상위 개념: '+((c.parent_ids||[]).map(pid=>mindResult11.graph.by.get(pid)?.title||pid).join(', ')||'지정 없음')));button.onclick=()=>{mindLayoutMode11='focus';mindFocus11=id;$('mindLayoutMode11').value='focus';mindSelected=id;drawMind();showMind(id);mindFlight(id);};box.append(button);if(c.layout_profiles?.length)box.append(html('small','출처별 배치 평가 '+c.layout_profiles.length+'건을 JSON에 보존함. 개별 파일을 선택하면 해당 파일의 평가를 사용.'));body.prepend(box);};
async function migrateMindShelf11(){
  if(!shelfReady08||!shelf.mind.length)return;
  let next=structuredClone(shelf),changed=false;next.mind_layout_originals_v1??=[];
  for(let entry of next.mind){let upgraded=upgradeMind11(entry.patch);if(stable(upgraded)!==stable(entry.patch)){if(!next.mind_layout_originals_v1.some(old=>old.id===entry.id&&stable(old.patch)===stable(entry.patch)))next.mind_layout_originals_v1.push({id:entry.id,name:entry.name,patch:structuredClone(entry.patch)});entry.patch=upgraded;changed=true;}}
  if(!changed)return;
  try{checkShelf07(next);await applyShelf07(next);mindMigrationNotice11='기존 마인드맵에 배치 정보를 추가했어. 원본 JSON은 전체 백업의 mind_layout_originals_v1에 보존됨.';}
  catch(error){mindMigrationNotice11='배치 정보 저장 실패: 원본 유지. '+error.message;console.warn(mindMigrationNotice11);}
}
function setupMindLayout11(){
  let style=html('style');style.textContent='.mind-toolbar{flex-wrap:wrap;max-width:calc(100% - 24px);gap:5px}.mind-toolbar select{max-width:170px}.mind-layout-caption11{position:absolute;left:14px;top:84px;max-width:calc(100% - 28px);font-size:11px;color:#526680;background:#fffffff0;border-radius:9px;padding:7px 10px;pointer-events:none}.mind-layout-caption11 span{display:block}.mind-cluster11{cursor:pointer}.mind-compact11 .mind-sub11{display:none}.mind-facts11{background:#f3f6fa;border-radius:12px;padding:12px;margin-bottom:15px}.mind-facts11 p{font-size:12px}.mind-map .legend{max-width:calc(100% - 24px);font-size:10px}@media(max-width:700px){.mind-layout-caption11{top:110px;font-size:10px}.mind-toolbar{left:8px;top:8px}.mind-toolbar button{padding:7px}.mind-toolbar select{font-size:11px;max-width:148px}.mind-map .legend{bottom:92px}}';document.head.append(style);
  let select=html('select');select.id='mindLayoutMode11';select.setAttribute('aria-label','마인드맵 배치 기준');select.append(new Option('자동 · 집필 의도','auto'),new Option('A · 집필 의도','author'),new Option('B · 네트워크·분야','network'),new Option('C · 선택 개념 집중','focus'));select.onchange=()=>{mindLayoutMode11=select.value;if(select.value==='focus')mindFocus11=mindSelected;drawMind();showMind(mindSelected);mindFit();};document.querySelector('.mind-toolbar').prepend(select);
  let clusterPicker=html('select');clusterPicker.id='mindClusterSelect11';clusterPicker.setAttribute('aria-label','지식 분야 선택');clusterPicker.append(new Option('분야 선택·확대',''));clusterPicker.onchange=()=>{if(!clusterPicker.value)return;mindLayoutMode11='focus';mindFocus11=clusterPicker.value;mindSelected=clusterPicker.value;select.value='focus';drawMind();showMind(mindSelected);mindFlight(mindSelected);};select.after(clusterPicker);
  let sourcePicker=html('select');sourcePicker.id='mindSourceFilter33';sourcePicker.setAttribute('aria-label','마인드맵 출처·챕터 선택');sourcePicker.append(new Option('모든 출처','all'));sourcePicker.onchange=()=>{focusMindSource34(sourcePicker.value);};clusterPicker.after(sourcePicker);
  $('sourceFilter').onchange=focusHistorySource34;
  let caption=html('div',undefined,'mind-layout-caption11');for(let id of ['mindLayoutInfo11','mindVisible11']){let span=html('span');span.id=id;caption.append(span);}document.querySelector('.mind-map').append(caption);document.querySelector('.mind-map .legend').textContent='크기=중요도 · 거리=연결 단계/강도 · 군집=분야 · 점선=포함/구성 · 파선=대조 · 화살표=관계 방향';
  let toolbar=document.querySelector('.mind-toolbar');new ResizeObserver(()=>{caption.style.top=(toolbar.offsetTop+toolbar.offsetHeight+8)+'px';}).observe(toolbar);
}
setupMindLayout11();
