// Geometry uses only the reader/perspective-projected graph, never future versions.
const FictionLayout43=(()=>{
  const W=236,H=94,TAU=Math.PI*2;
  const hash=s=>{let h=2166136261;for(let c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return (h>>>0)/4294967296;};
  const overlap=(a,b,gap=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.y-b.y)<(a.h+b.h)/2+gap;
  const box=p=>({...p,w:W,h:H});
  function spatial(){let cells=new Map();const keys=b=>{let out=[];for(let x=Math.floor((b.x-b.w/2-35)/270);x<=Math.floor((b.x+b.w/2+35)/270);x++)for(let y=Math.floor((b.y-b.h/2-35)/160);y<=Math.floor((b.y+b.h/2+35)/160);y++)out.push(x+','+y);return out;};return {add(b){for(let k of keys(b)){if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);}},near(b){return [...new Set(keys(b).flatMap(k=>cells.get(k)||[]))];}};}
  function weight(e){
    // Independent cited occurrences approximate repetition; duplicate citations add no weight.
    let citations=new Set((e.version.evidence||[]).map(x=>x.chapter+'|'+x.locator)).size;
    let clarity={presented:1,claimed:.85,inferred:.7,interpreted:.7,disputed:.65,refuted:.65,uncertain:.5}[e.version.status]||.7;
    return clarity*(1+Math.log2(1+Math.min(12,citations))*.45);
  }
  function layout(nodes,edges,preferred,spacing=1.5){
    nodes=[...nodes].sort((a,b)=>a.id.localeCompare(b.id));let by=new Map(nodes.map(n=>[n.id,n])),adj=new Map(nodes.map(n=>[n.id,new Map()])),scores=new Map(nodes.map(n=>[n.id,0]));
    edges=edges.filter(e=>by.has(e.from)&&by.has(e.to)&&e.from!==e.to).sort((a,b)=>a.id.localeCompare(b.id));
    for(let e of edges){let w=weight(e);for(let [a,b] of [[e.from,e.to],[e.to,e.from]])adj.get(a).set(b,(adj.get(a).get(b)||0)+w);}
    for(let n of nodes){let near=adj.get(n.id);scores.set(n.id,[...near.values()].reduce((a,b)=>a+b,0)+near.size*.8);}
    let people=nodes.filter(n=>n.type==='person'),explicit=people.filter(n=>/(?:주인공(?!의|과|을|에게)|주요 화자|중심인물|중심 인물)/.test(n.version.description||''));
    let pool=explicit.length?explicit:people.length?people:nodes;
    let root=by.has(preferred)?preferred:[...pool].sort((a,b)=>scores.get(b.id)-scores.get(a.id)||a.id.localeCompare(b.id))[0]?.id;
    if(!root)return {root:null,positions:new Map(),scores,adj};
    let distances=new Map(nodes.map(n=>[n.id,Infinity])),parents=new Map(),pending=new Set(nodes.map(n=>n.id));distances.set(root,0);
    while(pending.size){let current=null,min=Infinity;for(let id of pending)if(distances.get(id)<min){min=distances.get(id);current=id;}if(current===null)break;pending.delete(current);for(let [id,w] of adj.get(current)){let d=min+1/Math.sqrt(w);if(d<distances.get(id)){distances.set(id,d);parents.set(id,current);}}}
    let positions=new Map([[root,{x:0,y:0}]]),placed=[box({x:0,y:0})],occupied=spatial(),angles=new Map([[root,0]]),maxScore=Math.max(1,...scores.values());occupied.add(placed[0]);
    let ordered=nodes.filter(n=>n.id!==root).sort((a,b)=>distances.get(a.id)-distances.get(b.id)||scores.get(b.id)-scores.get(a.id)||a.id.localeCompare(b.id));
    let disconnected=0;
    for(let [index,n] of ordered.entries()){
      let distance=distances.get(n.id),connected=Number.isFinite(distance),parent=parents.get(n.id),direct=adj.get(root).get(n.id)||0;
      let radius=connected?Math.max(290,300+Math.max(0,distance-.55)*205-38*Math.log2(1+direct)):480+Math.sqrt(disconnected++)*85;
      // Golden-angle dispersion prevents similar IDs from clustering on one side.
      // Shared-neighbor attraction still pulls a narrative branch together.
      let angle=parent&&parent!==root?(angles.get(parent)||0)+(hash(n.id+'branch')-.5)*1.5:hash(root)*TAU+index*2.39996323+(hash(n.id)-.5)*.6;
      let best=null,bestScore=Infinity;
      for(let ring=0;ring<40;ring++){
        let r=radius+ring*87;
        for(let j=0;j<48;j++){
          let theta=angle+(j===0?0:(j%2?1:-1)*Math.ceil(j/2)*TAU/48),p={x:Math.cos(theta)*r,y:Math.sin(theta)*r*.86};
          if(occupied.near(box(p)).some(b=>overlap(box(p),b,32)))continue;
          let score=(r-radius)**2*.7+((theta-angle)*(parent===root?180:90))**2;
          for(let [id,w] of adj.get(n.id)){let q=positions.get(id);if(q&&id!==root)score+=Math.hypot(p.x-q.x,p.y-q.y)*Math.min(5,w)*(parent===root?25:70);}
          score-=scores.get(n.id)/maxScore*20;
          if(score<bestScore){best=p;bestScore=score;angles.set(n.id,theta);}
        }
        if(best&&ring>=2)break;
      }
      if(!best)best={x:0,y:Math.max(...placed.map(p=>p.y+H))+H+60};
      positions.set(n.id,best);placed.push(box(best));occupied.add(box(best));
    }
    for(let p of positions.values()){p.x*=spacing;p.y*=spacing;}
    return {root,positions,scores,adj};
  }
  function wrap(text,max=190){let lines=[],line='',width=0;for(let c of Array.from(text)){let w=/[\u0000-\u00ff]/.test(c)?7:12.5;if(width+w>max&&line){lines.push(line);line='';width=0;}line+=c;width+=w;}if(line||!lines.length)lines.push(line);return {lines,w:Math.max(...lines.map(s=>Array.from(s).reduce((v,c)=>v+(/[\u0000-\u00ff]/.test(c)?7:12.5),0)))+20,h:lines.length*17+10};}
  function port(p,q,offset=0){let dx=q.x-p.x,dy=q.y-p.y,t=1/Math.max(Math.abs(dx)/(W/2+5),Math.abs(dy)/(H/2+5),.001);let a={x:p.x+dx*t,y:p.y+dy*t};if(Math.abs(a.x-p.x)>W/2)a.y=p.y+Math.max(-32,Math.min(32,a.y-p.y+offset));else a.x=p.x+Math.max(-92,Math.min(92,a.x-p.x+offset));return a;}
  function curve(a,b,c){return t=>({x:(1-t)**2*a.x+2*(1-t)*t*c.x+t*t*b.x,y:(1-t)**2*a.y+2*(1-t)*t*c.y+t*t*b.y});}
  function routes(nodes,edges,positions){
    let obstacles=nodes.map(n=>({...box(positions.get(n.id)),id:n.id})),labels=[],obstacleIndex=spatial(),labelIndex=spatial(),result=new Map(),pairs=new Map();for(let o of obstacles)obstacleIndex.add(o);
    edges=[...edges].filter(e=>positions.has(e.from)&&positions.has(e.to)).sort((a,b)=>a.id.localeCompare(b.id));
    for(let e of edges){let key=[e.from,e.to].sort().join('|');if(!pairs.has(key))pairs.set(key,[]);pairs.get(key).push(e);}
    for(let e of edges){
      let pair=pairs.get([e.from,e.to].sort().join('|')),lane=pair.indexOf(e)-(pair.length-1)/2,pa=positions.get(e.from),pb=positions.get(e.to),forward=e.from<e.to?1:-1;
      let a=port(pa,pb,lane*13*forward),b=port(pb,pa,lane*13*forward),dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy)),normal={x:-dy/len*forward,y:dx/len*forward},bend=lane*100;
      let best,score=Infinity;
      for(let k=0;k<21;k++){
        let offset=bend+(k===0?0:(k%2?1:-1)*Math.ceil(k/2)*85),c={x:(a.x+b.x)/2+normal.x*offset,y:(a.y+b.y)/2+normal.y*offset},at=curve(a,b,c),hits=0;
        for(let j=1;j<30;j++){let p={...at(j/30),w:2,h:2};for(let o of obstacleIndex.near(p))if(o.id!==e.from&&o.id!==e.to&&overlap(p,o,9))hits++;}
        let cost=hits*1e7+Math.abs(offset-bend);if(cost<score){score=cost;best={a,b,c,at};}if(!hits)break;
      }
      // Each box has its own reserved rectangle; place it along its curve first.
      let size=wrap(e.version.label),chosen=null,anchor=null;
      outer:for(let shift of [0,28,-28,55,-55,90,-90,140,-140,210,-210])for(let t of [.5,.35,.65,.22,.78]){
        let p=best.at(t),candidate={x:p.x+normal.x*shift,y:p.y+normal.y*shift,w:size.w,h:size.h};
        if(!obstacleIndex.near(candidate).some(o=>overlap(candidate,o,15))&&!labelIndex.near(candidate).some(o=>overlap(candidate,o,12))){chosen=candidate;anchor=p;break outer;}
      }
      if(!chosen){let x=Math.max(...obstacles.map(o=>o.x+W/2),0)+size.w/2+65,y=best.at(.5).y;chosen={x,y,w:size.w,h:size.h};while(labels.some(o=>overlap(chosen,o,14)))chosen.y+=size.h+20;anchor=best.at(.5);}
      labels.push(chosen);labelIndex.add(chosen);result.set(e.id,{d:`M${a.x} ${a.y} Q${best.c.x} ${best.c.y} ${b.x} ${b.y}`,label:{...chosen,lines:size.lines},anchor,leader:Math.hypot(chosen.x-anchor.x,chosen.y-anchor.y)>24});
    }
    return result;
  }
  function orderItems(items,data,view,sort='appearance'){
    const orders=new Map(data.chapters.map(c=>[c.id,c.order])),original=new Map(data.entities.map((e,i)=>[e.id,{e,i}])),first=new Map();
    for(let item of items){let entry=original.get(item.id);first.set(item.id,Math.min(...(entry?.e.versions||[item.version]).map(v=>orders.get(v.known_from.reader)??Infinity).filter(n=>n<=view.cutoff)));}
    const scores=new Map(view.entities.map(e=>[e.id,0])),neighbors=new Map(view.entities.map(e=>[e.id,new Set()]));
    for(let e of view.relations){if(!scores.has(e.from)||!scores.has(e.to))continue;let w=weight(e);for(let [a,b] of [[e.from,e.to],[e.to,e.from]]){scores.set(a,scores.get(a)+w);neighbors.get(a).add(b);}}
    for(let [id,near] of neighbors)scores.set(id,scores.get(id)+near.size*.8);
    return [...items].sort((a,b)=>(sort==='importance'?(scores.get(b.id)||0)-(scores.get(a.id)||0):0)||first.get(a.id)-first.get(b.id)||(original.get(a.id)?.i??0)-(original.get(b.id)?.i??0));
  }
  return {layout,routes,overlap,weight,wrap,orderItems};
})();
if(typeof module!=='undefined')module.exports=FictionLayout43;
